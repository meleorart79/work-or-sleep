from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from datetime import datetime, timezone, timedelta
import asyncio

from litellm import acompletion, RateLimitError

from curriculum import CURRICULUM, CONTENT, all_notions, find_notion

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
GEMINI_APIKEY_PREPAAPP = os.environ.get("GEMINI_API_KEY", "")

app = FastAPI()
api_router = APIRouter(prefix="/api")

PROFILE_ID = "default"  # profil local unique

# ----------------------------- Modèles -----------------------------
class ProofRequest(BaseModel):
    notion_id: str
    statement: str
    proof: str
    hints_used: int = 0

class QuizSubmit(BaseModel):
    notion_id: str
    correct: int
    total: int

class SectionProgress(BaseModel):
    notion_id: str
    section: str

class StudyPing(BaseModel):
    seconds: int = 60

class ErrorEntry(BaseModel):
    notion_id: str
    kind: str  # "confusion" | "exercice" | "ia"
    text: str
    source: str = "manuel"

class ExamAnswer(BaseModel):
    question_id: str
    answer: str

class ExamSubmit(BaseModel):
    exam_id: str
    answers: Dict[str, str]

# ----------------------------- Utilitaires -----------------------------
def now_iso():
    return datetime.now(timezone.utc).isoformat()

async def get_profile():
    prof = await db.profiles.find_one({"_id": PROFILE_ID})
    if not prof:
        prof = {
            "_id": PROFILE_ID,
            "created_at": now_iso(),
            "mastery": {},          # notion_id -> 0..100
            "sections_done": {},    # notion_id -> [sections]
            "streak": 0,
            "last_study_day": None,
            "study_seconds": 0,
            "study_log": {},        # date -> seconds
            "reviews": {},          # notion_id -> next_review_iso
            "quiz_history": [],
        }
        await db.profiles.insert_one(prof)
    return prof

MODEL_NAME="gemini/gemini-2.5-flash",
async def ask_llm(system_message: str, prompt: str):
    for attempt in range(3):
        try:
            response = await acompletion(
                model=MODEL_NAME,
                api_key=GEMINI_APIKEY_PREPAAPP,
                messages=[
                    {
                        "role": "system",
                        "content": system_message,
                    },
                    {
                        "role": "user",
                        "content": prompt,
                    },
                ],
            )

            return response.choices[0].message.content

        except RateLimitError:
            await asyncio.sleep(2 ** attempt)

    raise Exception("Gemini quota exceeded")

    return response.choices[0].message.content

def review_interval(mastery):
    """Révision espacée : plus la maîtrise est faible, plus la révision revient tôt."""
    if mastery < 40:
        return 1
    if mastery < 70:
        return 3
    if mastery < 90:
        return 7
    return 14

# ----------------------------- Curriculum -----------------------------
@api_router.get("/")
async def root():
    return {"message": "Prépa Maths L1 API"}

@api_router.get("/curriculum")
async def get_curriculum():
    prof = await get_profile()
    weeks = []
    for w in CURRICULUM:
        notions = []
        for n in w["notions"]:
            notions.append({
                **n,
                "mastery": round(prof["mastery"].get(n["id"], 0)),
                "has_content": n["id"] in CONTENT,
                "completed_sections": prof["sections_done"].get(n["id"], []),
            })
        weeks.append({**w, "notions": notions})
    return {"weeks": weeks}

@api_router.get("/notion/{notion_id}")
async def get_notion(notion_id: str):
    meta = find_notion(notion_id)
    if not meta:
        raise HTTPException(404, "Notion introuvable")
    prof = await get_profile()
    content = CONTENT.get(notion_id)
    generated = False
    if content is None:
        cached = await db.generated_content.find_one({"_id": notion_id})
        if cached:
            content = cached["content"]
            generated = True
    return {
        "meta": meta,
        "content": content,
        "generated": generated,
        "needs_generation": content is None,
        "mastery": round(prof["mastery"].get(notion_id, 0)),
        "completed_sections": prof["sections_done"].get(notion_id, []),
    }

def _notion_prompt_a(meta):
    schema = {
        "intro": "string (introduction intuitive, 2-4 phrases)",
        "definition": "string (définition rigoureuse)",
        "examples": ["3 exemples string"],
        "counterexamples": ["3 contre-exemples string"],
        "visualization": {"type": "function|sequence|linear-transform|sets|truth-table|none", "title": "string", "default": "expression optionnelle"},
        "pitfalls": ["3 pièges fréquents string"],
        "summary": "string (résumé synthétique)",
    }
    return (
        f"Notion : « {meta['title']} » (domaine : {meta['domain']}, semaine {meta['week']} de préparation L1).\n"
        f"Rédige la PARTIE COURS en respectant EXACTEMENT ce schéma JSON :\n{json.dumps(schema, ensure_ascii=False)}\n"
        "Donne 3 exemples, 3 contre-exemples, 3 pièges. Choisis un type de visualisation pertinent (ou 'none'). "
        "Rigueur de niveau L1."
    )

def _notion_prompt_b(meta):
    schema = {
        "guided_exercises": [{"question": "string", "steps": ["étapes"], "solution": "string"}],
        "autonomous_exercises": [{"question": "string", "answer": "string"}],
        "proof": {"statement": "énoncé à démontrer", "hint": "indice méthodologique sans donner la solution"},
        "quiz": [{"question": "string", "options": ["4 options"], "correct": 0, "explanation": "string"}],
    }
    return (
        f"Notion : « {meta['title']} » (domaine : {meta['domain']}, semaine {meta['week']} de préparation L1).\n"
        f"Rédige la PARTIE EXERCICES en respectant EXACTEMENT ce schéma JSON :\n{json.dumps(schema, ensure_ascii=False)}\n"
        "Donne 1 exercice guidé (avec étapes), 2 exercices autonomes, 1 démonstration à rédiger, 3 questions de quiz. "
        "Rigueur de niveau L1."
    )

_NOTION_SYS = (
    "Tu es un professeur agrégé de mathématiques préparant un étudiant à la Licence 1 (Sorbonne). "
    "Tu rédiges un cours rigoureux, intuitif et motivant, EN FRANÇAIS. "
    "Tu réponds UNIQUEMENT par un objet JSON valide, sans texte autour, sans balises markdown."
)

def _parse_json(text):
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```")[1].replace("json", "", 1).strip()
    return json.loads(text)

async def _gen_part(session_id, prompt):
    resp = await ask_llm(_NOTION_SYS, prompt)
    return _parse_json(resp)

async def _generate_content(notion_id, meta):
    
    part_a, part_b = await asyncio.gather(
        _gen_part(f"gen-{notion_id}-a", _notion_prompt_a(meta)),
        _gen_part(f"gen-{notion_id}-b", _notion_prompt_b(meta)),
    )
    return {**part_a, **part_b}

@api_router.post("/notion/{notion_id}/generate")
async def generate_notion(notion_id: str):
    meta = find_notion(notion_id)
    if not meta:
        raise HTTPException(404, "Notion introuvable")
    if notion_id in CONTENT:
        return {"content": CONTENT[notion_id], "generated": False}
    cached = await db.generated_content.find_one({"_id": notion_id})
    if cached:
        return {"content": cached["content"], "generated": True}
    try:
        content = await _generate_content(notion_id, meta)
    except Exception as e:
        logging.exception("Génération échouée")
        raise HTTPException(500, f"Génération du contenu impossible : {e}")
    await db.generated_content.insert_one({"_id": notion_id, "content": content, "created_at": now_iso()})
    return {"content": content, "generated": True}

# ----------------------------- Chargé de TD IA -----------------------------
@api_router.post("/proof/analyze")
async def analyze_proof(req: ProofRequest):
    system = (
        "Tu es un chargé de TD exigeant mais bienveillant en Licence 1 de mathématiques à la Sorbonne. "
        "Tu analyses la démonstration d'un étudiant. Ton rôle : détecter les hypothèses implicites, "
        "les raisonnements circulaires, les erreurs logiques et les sauts non justifiés. "
        "Tu ne donnes JAMAIS la solution complète directement : tu proposes des indices progressifs. "
        "Tu réponds UNIQUEMENT par un JSON valide (sans markdown) au format :\n"
        '{"score": 0..100, "verdict": "string court", "strengths": ["points positifs"], '
        '"issues": [{"type": "hypothèse implicite|raisonnement circulaire|erreur logique|saut de raisonnement|rigueur", "description": "string"}], '
        '"hints": ["indice 1 (léger)", "indice 2 (plus précis)", "indice 3 (proche de la clé)"], '
        '"next_step": "la prochaine chose à faire, sans révéler toute la solution"}'
    )
    prompt = (
        f"Énoncé à démontrer :\n{req.statement}\n\n"
        f"Démonstration proposée par l'étudiant :\n{req.proof}\n\n"
        "Analyse cette démonstration. Sois précis sur la logique. Donne 3 indices de plus en plus précis "
        "mais ne rédige pas la preuve complète à sa place."
    )
    try:
        text = await ask_llm(system, prompt)
        text = text.strip()
        if text.startswith("```"):
            text = text.split("```")[1].replace("json", "", 1).strip()
        analysis = json.loads(text)
    except Exception as e:
        logging.exception("Analyse de preuve échouée")
        raise HTTPException(500, f"Analyse impossible : {e}")

    # Enregistrer dans le carnet d'erreurs si problèmes détectés
    if analysis.get("issues"):
        summary = "; ".join(i.get("description", "") for i in analysis["issues"][:2])
        await db.errors.insert_one({
            "notion_id": req.notion_id,
            "kind": "ia",
            "text": f"Démonstration : {analysis.get('verdict','')} — {summary}",
            "source": "chargé de TD IA",
            "resolved": False,
            "created_at": now_iso(),
        })
    await db.proof_history.insert_one({
        "notion_id": req.notion_id, "statement": req.statement, "proof": req.proof,
        "score": analysis.get("score", 0), "created_at": now_iso(),
    })
    return analysis

# ----------------------------- Progression / Maîtrise -----------------------------
@api_router.post("/quiz/submit")
async def submit_quiz(req: QuizSubmit):
    prof = await get_profile()
    ratio = req.correct / req.total if req.total else 0
    current = prof["mastery"].get(req.notion_id, 0)
    # moyenne glissante pondérée
    new_mastery = round(current * 0.5 + ratio * 100 * 0.5) if current else round(ratio * 100)
    prof["mastery"][req.notion_id] = new_mastery
    interval = review_interval(new_mastery)
    next_review = (datetime.now(timezone.utc) + timedelta(days=interval)).isoformat()
    prof["reviews"][req.notion_id] = next_review
    prof.setdefault("quiz_history", []).append({
        "notion_id": req.notion_id, "ratio": ratio, "date": now_iso()
    })
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {
        "mastery": prof["mastery"], "reviews": prof["reviews"], "quiz_history": prof["quiz_history"]
    }})
    return {"mastery": new_mastery, "next_review_days": interval, "next_review": next_review}

@api_router.post("/section/complete")
async def complete_section(req: SectionProgress):
    prof = await get_profile()
    done = set(prof["sections_done"].get(req.notion_id, []))
    done.add(req.section)
    prof["sections_done"][req.notion_id] = list(done)
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {"sections_done": prof["sections_done"]}})
    return {"completed_sections": list(done)}

@api_router.post("/study/ping")
async def study_ping(req: StudyPing):
    prof = await get_profile()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    log = prof.get("study_log", {})
    log[today] = log.get(today, 0) + req.seconds
    total = prof.get("study_seconds", 0) + req.seconds
    # streak
    streak = prof.get("streak", 0)
    last = prof.get("last_study_day")
    if last != today:
        yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
        streak = streak + 1 if last == yesterday else 1
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {
        "study_log": log, "study_seconds": total, "streak": streak, "last_study_day": today
    }})
    return {"streak": streak, "study_seconds": total}

# ----------------------------- Carnet d'erreurs -----------------------------
@api_router.get("/errors")
async def list_errors():
    docs = await db.errors.find().sort("created_at", -1).to_list(500)
    for d in docs:
        d["id"] = str(d.pop("_id"))
    return docs

@api_router.post("/errors")
async def add_error(req: ErrorEntry):
    doc = {**req.model_dump(), "resolved": False, "created_at": now_iso()}
    res = await db.errors.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc

@api_router.post("/errors/{error_id}/toggle")
async def toggle_error(error_id: str):
    from bson import ObjectId
    doc = await db.errors.find_one({"_id": ObjectId(error_id)})
    if not doc:
        raise HTTPException(404, "Entrée introuvable")
    new_val = not doc.get("resolved", False)
    await db.errors.update_one({"_id": ObjectId(error_id)}, {"$set": {"resolved": new_val}})
    return {"resolved": new_val}

@api_router.delete("/errors/{error_id}")
async def delete_error(error_id: str):
    from bson import ObjectId
    await db.errors.delete_one({"_id": ObjectId(error_id)})
    return {"ok": True}

# ----------------------------- Tableau de bord -----------------------------
@api_router.get("/dashboard")
async def dashboard():
    prof = await get_profile()
    notions = all_notions()
    total = len(notions)
    mastery = prof["mastery"]
    avg = round(sum(mastery.get(n["id"], 0) for n in notions) / total) if total else 0

    # compétences par domaine
    domains = {}
    for n in notions:
        d = n["domain"]
        domains.setdefault(d, []).append(mastery.get(n["id"], 0))
    by_domain = [{"domain": d, "mastery": round(sum(v)/len(v))} for d, v in domains.items()]

    # progression par semaine
    by_week = []
    for w in CURRICULUM:
        vals = [mastery.get(n["id"], 0) for n in w["notions"]]
        by_week.append({"week": w["week"], "title": w["title"], "mastery": round(sum(vals)/len(vals)) if vals else 0})

    # notions fragiles (maîtrise > 0 mais faible, ou travaillées)
    started = [n for n in notions if n["id"] in mastery]
    fragile = sorted(started, key=lambda n: mastery.get(n["id"], 0))[:5]
    fragile = [{"id": n["id"], "title": n["title"], "domain": n["domain"], "mastery": round(mastery.get(n["id"], 0))} for n in fragile]

    # prochaines révisions
    reviews = []
    for nid, when in prof.get("reviews", {}).items():
        meta = find_notion(nid)
        if meta:
            due = datetime.fromisoformat(when)
            reviews.append({
                "id": nid, "title": meta["title"], "mastery": round(mastery.get(nid, 0)),
                "due": when, "overdue": due <= datetime.now(timezone.utc)
            })
    reviews.sort(key=lambda r: r["due"])

    # temps travaillé (7 derniers jours)
    log = prof.get("study_log", {})
    days = []
    for i in range(6, -1, -1):
        d = (datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d")
        days.append({"day": d[5:], "minutes": round(log.get(d, 0) / 60)})

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    studied_today = round(log.get(today, 0) / 60)
    available_today = prof.get("available_today") if prof.get("available_date") == today else None
    week_minutes = sum(round(log.get((datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d"), 0) / 60) for i in range(7))
    weekly_recommended = 420  # ~1h/jour recommandé
    weekly_remaining = max(0, weekly_recommended - week_minutes)
    weekly_time_percent = min(100, round(week_minutes / weekly_recommended * 100)) if weekly_recommended else 0

    completed = sum(1 for n in notions if len(prof["sections_done"].get(n["id"], [])) >= 8)
    weekly_goal = 5
    week_done = sum(1 for n in notions if n["week"] == _current_week(prof) and mastery.get(n["id"], 0) >= 60)

    return {
        "global_progress": avg,
        "by_domain": by_domain,
        "by_week": by_week,
        "streak": prof.get("streak", 0),
        "study_minutes_total": round(prof.get("study_seconds", 0) / 60),
        "study_days": days,
        "fragile": fragile,
        "reviews": reviews[:6],
        "reviews_due": sum(1 for r in reviews if r["overdue"]),
        "notions_completed": completed,
        "notions_total": total,
        "weekly_goal": weekly_goal,
        "weekly_done": week_done,
        "current_week": _current_week(prof),
        "studied_today": studied_today,
        "available_today": available_today,
        "weekly_recommended": weekly_recommended,
        "weekly_remaining": weekly_remaining,
        "weekly_time_percent": weekly_time_percent,
        "week_minutes": week_minutes,
    }

def _current_week(prof):
    created = datetime.fromisoformat(prof["created_at"])
    days = (datetime.now(timezone.utc) - created).days
    return min(4, days // 7 + 1)

# ----------------------------- Séances adaptatives (coach) -----------------------------
class SessionBuild(BaseModel):
    minutes: int

SESSION_TEMPLATES = {
    30: [("errors", 5), ("learn", 15), ("quiz", 5), ("summary", 5)],
    45: [("errors", 5), ("learn", 15), ("exercises", 15), ("quiz", 5), ("summary", 5)],
    60: [("errors", 5), ("learn", 20), ("exercises", 20), ("proof", 10), ("quiz", 5)],
    90: [("learn", 25), ("guided", 15), ("autonomous", 15), ("proof", 15), ("quiz", 10), ("review", 10)],
    120: [("learn", 25), ("guided", 15), ("autonomous", 15), ("proof", 15), ("quiz", 10), ("review", 10), ("mini_exam", 25)],
}

BLOCK_META = {
    "errors": {"label": "Rappel des erreurs fréquentes", "icon": "NotebookPen", "route": "/carnet"},
    "learn": {"label": "Nouvelle notion", "icon": "BookOpen", "section": "definition"},
    "exercises": {"label": "Exercices", "icon": "PencilRuler", "section": "guided_exercises"},
    "guided": {"label": "Exercices guidés", "icon": "PencilRuler", "section": "guided_exercises"},
    "autonomous": {"label": "Exercices autonomes", "icon": "PenLine", "section": "autonomous_exercises"},
    "proof": {"label": "Démonstration + correction IA", "icon": "ScrollText", "section": "proof"},
    "quiz": {"label": "Quiz de validation", "icon": "CheckSquare", "section": "quiz"},
    "summary": {"label": "Résumé + planification de la révision", "icon": "FileText", "section": "summary"},
    "review": {"label": "Révision espacée prioritaire", "icon": "Repeat", "section": "quiz"},
    "mini_exam": {"label": "Mini-TD / extrait d'examen blanc", "icon": "GraduationCap", "route": "/examen"},
}

def _pick_template(minutes):
    chosen = 30
    for k in sorted(SESSION_TEMPLATES):
        if minutes >= k:
            chosen = k
    return chosen

@api_router.post("/session/build")
async def build_session(req: SessionBuild):
    minutes = max(10, min(300, req.minutes))
    prof = await get_profile()
    mastery = prof["mastery"]
    notions = all_notions()

    not_started = [n for n in notions if n["id"] not in mastery]
    started = sorted([n for n in notions if n["id"] in mastery], key=lambda n: mastery.get(n["id"], 0))
    # notion principale : la prochaine non commencée, sinon la plus fragile
    main = not_started[0] if not_started else (started[0] if started else notions[0])

    # révision prioritaire : notion due, sinon la plus fragile différente de main
    now = datetime.now(timezone.utc)
    due = []
    for nid, when in prof.get("reviews", {}).items():
        if nid == main["id"]:
            continue
        m = find_notion(nid)
        if m and datetime.fromisoformat(when) <= now:
            due.append((mastery.get(nid, 0), m))
    due.sort(key=lambda x: x[0])
    review = due[0][1] if due else next((n for n in started if n["id"] != main["id"]), main)

    errors_count = await db.errors.count_documents({"resolved": False})

    template = list(SESSION_TEMPLATES[_pick_template(minutes)])
    # durée personnalisée plus longue : ajouter un extrait d'examen blanc
    base_total = sum(m for _, m in template)
    if minutes - base_total >= 20 and not any(t == "mini_exam" for t, _ in template):
        template.append(("mini_exam", minutes - base_total))

    blocks = []
    for i, (t, mn) in enumerate(template):
        # si pas d'erreurs enregistrées, remplacer le rappel d'erreurs par une révision
        if t == "errors" and errors_count == 0:
            t = "review"
        meta = BLOCK_META[t]
        block = {"id": f"b{i}", "type": t, "label": meta["label"], "icon": meta["icon"], "minutes": mn}
        if t in ("errors",):
            block["route"] = meta["route"]
            block["detail"] = f"{errors_count} point(s) à retravailler dans ton carnet d'erreurs."
        elif t == "mini_exam":
            block["route"] = meta["route"]
            block["detail"] = "Confronte-toi à quelques questions d'examen blanc pour consolider."
        else:
            target = review if t == "review" else main
            block["notion_id"] = target["id"]
            block["notion_title"] = target["title"]
            block["domain"] = target["domain"]
            block["route"] = f"/notion/{target['id']}"
            if meta.get("section"):
                block["section"] = meta["section"]
            if t == "review":
                block["detail"] = f"Révision de « {target['title']} » (maîtrise {round(mastery.get(target['id'],0))}%)."
            elif t == "learn":
                block["detail"] = f"Découvre « {target['title']} » : intuition, définition, exemples."
            else:
                block["detail"] = f"Sur la notion « {target['title']} »."
        blocks.append(block)

    total = sum(b["minutes"] for b in blocks)

    # enregistrer le temps disponible du jour
    today = now.strftime("%Y-%m-%d")
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {"available_today": minutes, "available_date": today}})

    return {
        "minutes": minutes,
        "total_planned": total,
        "main_notion": main["title"],
        "blocks": blocks,
        "created_at": now_iso(),
    }


# ----------------------------- Examen blanc -----------------------------
@api_router.post("/exam/generate")
async def generate_exam():
    system = (
        "Tu es un examinateur de Licence 1 de mathématiques (Sorbonne). Tu conçois un examen blanc de 2 heures "
        "couvrant logique, ensembles, fonctions, analyse (suites, limites, dérivation) et algèbre linéaire. "
        "Réponds UNIQUEMENT par un JSON valide (sans markdown) au format :\n"
        '{"title": "string", "duration_minutes": 120, "questions": [{"id": "q1", "domain": "string", '
        '"points": 4, "type": "qcm|redaction", "question": "string", "options": ["si qcm"], "correct": 0, '
        '"expected": "éléments de correction attendus"}]}'
    )
    prompt = (
        "Génère 8 questions variées et progressives (4 QCM, 4 questions de rédaction/démonstration), "
        "réparties sur les domaines étudiés en L1, notées sur 20 au total. En français."
    )
    try:
        text = await ask_llm(system, prompt)
        text = text.strip()
        if text.startswith("```"):
            text = text.split("```")[1].replace("json", "", 1).strip()
        exam = json.loads(text)
    except Exception as e:
        logging.exception("Génération examen échouée")
        raise HTTPException(500, f"Génération de l'examen impossible : {e}")
    res = await db.exams.insert_one({"exam": exam, "created_at": now_iso()})
    exam["exam_id"] = str(res.inserted_id)
    return exam

@api_router.post("/exam/submit")
async def submit_exam(req: ExamSubmit):
    from bson import ObjectId
    doc = await db.exams.find_one({"_id": ObjectId(req.exam_id)})
    if not doc:
        raise HTTPException(404, "Examen introuvable")
    exam = doc["exam"]
    system = (
        "Tu es un correcteur de Licence 1 de mathématiques. Tu corriges un examen blanc avec bienveillance et rigueur. "
        "Réponds UNIQUEMENT par un JSON valide (sans markdown) :\n"
        '{"score": 0..20, "by_domain": [{"domain": "string", "mastered": true/false, "comment": "string"}], '
        '"mastered_points": ["points maîtrisés"], "gaps": ["lacunes restantes"], '
        '"recommendations": ["recommandations ciblées avant la rentrée"], "verdict": "bilan global motivant"}'
    )
    qa = []
    for q in exam["questions"]:
        ans = req.answers.get(q["id"], "(sans réponse)")
        qa.append(f"[{q['domain']} /{q.get('points',0)}pts] {q['question']}\nRéponse étudiant : {ans}\nAttendu : {q.get('expected','')}")
    prompt = "Corrige cet examen et produis un rapport détaillé :\n\n" + "\n\n".join(qa)
    try:
        text = await ask_llm(system, prompt)
        text = text.strip()
        if text.startswith("```"):
            text = text.split("```")[1].replace("json", "", 1).strip()
        report = json.loads(text)
    except Exception as e:
        logging.exception("Correction examen échouée")
        raise HTTPException(500, f"Correction impossible : {e}")
    await db.exam_reports.insert_one({"exam_id": req.exam_id, "report": report, "created_at": now_iso()})
    return report

# ----------------------------- Calendrier -----------------------------
class EventModel(BaseModel):
    title: str
    description: str = ""
    date: str                    # YYYY-MM-DD
    start: str = "09:00"         # HH:MM
    end: str = "10:00"           # HH:MM
    category: str = "etude"      # etude | revision | examen | pause | perso
    color: str = "#3B82F6"
    reminders: List[dict] = []   # extensible : [{"type":"notification","offset_min":10}]

def _event_out(doc):
    doc["id"] = str(doc.pop("_id"))
    return doc

@api_router.get("/events")
async def list_events(start: Optional[str] = None, end: Optional[str] = None):
    query = {}
    if start and end:
        query["date"] = {"$gte": start, "$lte": end}
    docs = await db.events.find(query).sort("date", 1).to_list(1000)
    return [_event_out(d) for d in docs]

@api_router.post("/events")
async def create_event(req: EventModel):
    doc = {**req.model_dump(), "created_at": now_iso()}
    res = await db.events.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc

@api_router.put("/events/{event_id}")
async def update_event(event_id: str, req: EventModel):
    from bson import ObjectId
    r = await db.events.update_one({"_id": ObjectId(event_id)}, {"$set": req.model_dump()})
    if r.matched_count == 0:
        raise HTTPException(404, "Événement introuvable")
    doc = await db.events.find_one({"_id": ObjectId(event_id)})
    return _event_out(doc)

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str):
    from bson import ObjectId
    await db.events.delete_one({"_id": ObjectId(event_id)})
    return {"ok": True}

# ----------------------------- YouTube Music -----------------------------
YOUTUBE_API_KEY = os.environ.get("YOUTUBE_API_KEY")

@api_router.get("/music/search")
async def music_search(q: str, kind: str = "video", max_results: int = 15):
    if not YOUTUBE_API_KEY:
        raise HTTPException(500, "Clé YouTube manquante")
    if not q.strip():
        return {"results": []}
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError
    try:
        youtube = build("youtube", "v3", developerKey=YOUTUBE_API_KEY, cache_discovery=False)
        search_type = "playlist" if kind == "playlist" else "video"
        params = {"part": "snippet", "q": q, "type": search_type, "maxResults": min(max_results, 25)}
        req = youtube.search().list(**params)
        resp = req.execute()
    except HttpError as e:
        if "quotaExceeded" in str(e):
            raise HTTPException(429, "Quota YouTube dépassé")
        raise HTTPException(400, f"Erreur YouTube : {e}")

    results = []
    for item in resp.get("items", []):
        sn = item["snippet"]
        idpart = item["id"]
        thumbs = sn.get("thumbnails", {})
        thumb = (thumbs.get("high") or thumbs.get("medium") or thumbs.get("default") or {}).get("url", "")
        results.append({
            "kind": idpart.get("kind", "").split("#")[-1],
            "videoId": idpart.get("videoId"),
            "playlistId": idpart.get("playlistId"),
            "title": sn.get("title"),
            "artist": sn.get("channelTitle"),
            "thumbnail": thumb,
        })
    return {"results": results}

# ----------------------------- Pomodoro -----------------------------
class PomodoroSettings(BaseModel):
    work: int = 25
    short_break: int = 5
    long_break: int = 20
    cycles_before_long: int = 4
    sound: bool = True

DEFAULT_POMODORO = PomodoroSettings().model_dump()

@api_router.get("/pomodoro/settings")
async def get_pomodoro():
    prof = await get_profile()
    return {"settings": prof.get("pomodoro_settings", DEFAULT_POMODORO),
            "completed_cycles": prof.get("pomodoro_cycles", 0)}

@api_router.put("/pomodoro/settings")
async def set_pomodoro(req: PomodoroSettings):
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {"pomodoro_settings": req.model_dump()}})
    return {"settings": req.model_dump()}

@api_router.post("/pomodoro/complete")
async def complete_pomodoro(req: StudyPing):
    """Marque une session de travail terminée : incrémente les cycles et compte le temps d'étude."""
    prof = await get_profile()
    cycles = prof.get("pomodoro_cycles", 0) + 1
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {"pomodoro_cycles": cycles}})
    await study_ping(req)  # réutilise la logique de temps travaillé + streak
    return {"completed_cycles": cycles}

# ----------------------------- Réinitialisation -----------------------------
@api_router.post("/profile/reset")
async def reset_profile():
    """Repart de zéro : temps, maîtrise, sections, révisions, cycles et carnet d'erreurs."""
    now = now_iso()
    await db.profiles.update_one({"_id": PROFILE_ID}, {"$set": {
        "created_at": now, "mastery": {}, "sections_done": {}, "streak": 0,
        "last_study_day": None, "study_seconds": 0, "study_log": {}, "reviews": {},
        "quiz_history": [], "pomodoro_cycles": 0, "available_today": None, "available_date": None,
    }})
    await db.errors.delete_many({})
    return {"ok": True}

# ----------------------------- Récapitulatif hebdomadaire -----------------------------
@api_router.get("/recap")
async def weekly_recap():
    prof = await get_profile()
    mastery = prof["mastery"]
    notions = all_notions()
    log = prof.get("study_log", {})
    now = datetime.now(timezone.utc)

    per_day, week_minutes = [], 0
    for i in range(6, -1, -1):
        d = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        m = round(log.get(d, 0) / 60)
        week_minutes += m
        per_day.append({"day": d[5:], "minutes": m})

    started = [n for n in notions if n["id"] in mastery]
    mastered = [n for n in started if mastery.get(n["id"], 0) >= 60]
    avg = round(sum(mastery.get(n["id"], 0) for n in notions) / len(notions)) if notions else 0
    fragile = sorted(started, key=lambda n: mastery.get(n["id"], 0))[:3]
    fragile = [{"id": n["id"], "title": n["title"], "mastery": round(mastery.get(n["id"], 0))} for n in fragile]

    today = now.strftime("%Y-%m-%d")
    end = (now + timedelta(days=7)).strftime("%Y-%m-%d")
    upcoming = await db.events.find({"date": {"$gte": today, "$lte": end}}).sort("date", 1).to_list(50)
    upcoming = [{"title": e["title"], "date": e["date"], "start": e["start"], "color": e.get("color", "#3B82F6")} for e in upcoming]

    reviews_due = sum(1 for w in prof.get("reviews", {}).values() if datetime.fromisoformat(w) <= now)
    weekly_recommended = 420

    return {
        "period": {"from": per_day[0]["day"], "to": per_day[-1]["day"]},
        "study_minutes": week_minutes,
        "weekly_recommended": weekly_recommended,
        "weekly_percent": min(100, round(week_minutes / weekly_recommended * 100)) if weekly_recommended else 0,
        "per_day": per_day,
        "pomodoro_cycles": prof.get("pomodoro_cycles", 0),
        "notions_started": len(started),
        "notions_mastered": len(mastered),
        "avg_mastery": avg,
        "streak": prof.get("streak", 0),
        "fragile": fragile,
        "upcoming_events": upcoming,
        "reviews_due": reviews_due,
    }

app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Mode bureau (packaging Windows) : sert le build React sur la même origine ---
# No-op dans le cloud : le dossier "webbuild" n'existe que dans l'application packagée.
WEB_DIR = Path(os.environ.get("WEBBUILD_DIR", str(ROOT_DIR / "webbuild")))
if WEB_DIR.is_dir():
    from fastapi.staticfiles import StaticFiles
    from fastapi.responses import FileResponse

    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str):
        candidate = WEB_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(WEB_DIR / "index.html"))

    app.mount("/static", StaticFiles(directory=str(WEB_DIR / "static")), name="static")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
