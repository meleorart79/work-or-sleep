"""Backend API tests for Prépa Maths L1.
Covers curriculum, notion content, quiz/mastery, sections, dashboard, error notebook,
and the AI-powered endpoints (proof analysis, notion generation, exam gen+submit).
"""
import os
import time
import pytest
import requests
import concurrent.futures

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

# Generous timeout for AI calls (Claude Sonnet 4.6 can take 30-60s)
AI_TIMEOUT = 180
STD_TIMEOUT = 30


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

@pytest.fixture(scope="module", autouse=True)
def require_test_db(client):
    db = client.get(f"{API}/", timeout=STD_TIMEOUT).json().get("db", "")
    if not db.endswith("_test"):
        pytest.exit(f"Refus : la base '{db}' n'est pas une base de test (DB_NAME doit finir par _test).")


# ============================================================
# Basic / Curriculum
# ============================================================
class TestBasic:
    def test_root(self, client):
        r = client.get(f"{API}/", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert "message" in r.json()

    def test_curriculum(self, client):
        r = client.get(f"{API}/curriculum", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        data = r.json()
        assert "weeks" in data
        weeks = data["weeks"]
        assert len(weeks) == 4
        # each week has notions with mastery + has_content flags
        # week 4 is adaptive (empty notions); weeks 1-3 must be non-empty
        for w in weeks:
            assert "week" in w and "notions" in w
            assert isinstance(w["notions"], list)
            if w.get("adaptive"):
                assert len(w["notions"]) == 0
                continue
            assert len(w["notions"]) > 0
            for n in w["notions"]:
                assert set(["id", "title", "domain", "mastery", "has_content", "completed_sections"]).issubset(n.keys())
                assert isinstance(n["mastery"], int)


# ============================================================
# Notions (static & needs-generation)
# ============================================================
class TestNotions:
    def test_static_notion_logique(self, client):
        r = client.get(f"{API}/notion/logique-propositions", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        data = r.json()
        assert data["needs_generation"] is False
        assert data["content"] is not None
        c = data["content"]
        for key in ["intro", "definition", "examples", "counterexamples",
                    "visualization", "pitfalls", "guided_exercises",
                    "autonomous_exercises", "proof", "quiz", "summary"]:
            assert key in c, f"missing section {key}"
        assert len(c["quiz"]) >= 3
        assert len(c["examples"]) >= 3

    def test_needs_generation_flag(self, client):
        r = client.get(f"{API}/notion/raisonnements", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        data = r.json()
        # raisonnements is NOT in the static CONTENT dict, so should need generation
        # (unless previously cached)
        assert "needs_generation" in data
        assert "meta" in data and data["meta"]["id"] == "raisonnements"

    def test_notion_not_found(self, client):
        r = client.get(f"{API}/notion/does-not-exist", timeout=STD_TIMEOUT)
        assert r.status_code == 404


# ============================================================
# Section completion + Quiz mastery + Dashboard
# ============================================================
class TestProgress:
    def test_section_complete(self, client):
        r = client.post(f"{API}/section/complete",
                        json={"notion_id": "logique-propositions", "section": "intro"},
                        timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert "intro" in r.json()["completed_sections"]

    def test_quiz_submit_updates_mastery(self, client):
        r = client.post(f"{API}/quiz/submit",
                        json={"notion_id": "logique-propositions", "correct": 3, "total": 3},
                        timeout=STD_TIMEOUT)
        assert r.status_code == 200
        data = r.json()
        assert "mastery" in data and 0 <= data["mastery"] <= 100
        assert "next_review" in data
        assert "next_review_days" in data
        # 100% -> mastery should end high enough to be reflected
        assert data["mastery"] >= 50

    def test_study_ping(self, client):
        r = client.post(f"{API}/study/ping", json={"seconds": 120}, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        assert "streak" in d and "study_seconds" in d
        assert d["study_seconds"] >= 120

    def test_dashboard(self, client):
        # ensure some progress exists by submitting a quiz first
        client.post(f"{API}/quiz/submit",
                    json={"notion_id": "ensembles", "correct": 2, "total": 3},
                    timeout=STD_TIMEOUT)
        r = client.get(f"{API}/dashboard", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        for key in ["global_progress", "by_domain", "by_week", "streak",
                    "study_minutes_total", "study_days", "fragile", "reviews",
                    "reviews_due", "notions_completed", "notions_total",
                    "weekly_goal", "weekly_done", "current_week"]:
            assert key in d, f"dashboard missing {key}"
        assert isinstance(d["by_domain"], list) and len(d["by_domain"]) > 0
        assert isinstance(d["by_week"], list) and len(d["by_week"]) == 4
        assert isinstance(d["study_days"], list) and len(d["study_days"]) == 7


# ============================================================
# Error notebook CRUD
# ============================================================
class TestErrorNotebook:
    def test_add_list_toggle_delete(self, client):
        payload = {"notion_id": "logique-propositions", "kind": "confusion",
                   "text": "TEST_ je confonds implication et équivalence", "source": "manuel"}
        r = client.post(f"{API}/errors", json=payload, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        doc = r.json()
        assert "id" in doc
        assert doc["text"] == payload["text"]
        assert doc["resolved"] is False
        assert "_id" not in doc  # never leak ObjectId
        eid = doc["id"]

        # list
        r = client.get(f"{API}/errors", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        items = r.json()
        assert any(i["id"] == eid for i in items)
        # make sure list does not include _id
        for i in items:
            assert "_id" not in i

        # toggle
        r = client.post(f"{API}/errors/{eid}/toggle", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert r.json()["resolved"] is True

        r = client.post(f"{API}/errors/{eid}/toggle", timeout=STD_TIMEOUT)
        assert r.json()["resolved"] is False

        # delete
        r = client.delete(f"{API}/errors/{eid}", timeout=STD_TIMEOUT)
        assert r.status_code == 200

        # confirm gone
        r = client.get(f"{API}/errors", timeout=STD_TIMEOUT)
        assert all(i["id"] != eid for i in r.json())


# ============================================================
# Adaptive session builder (NEW - week 4)
# ============================================================
class TestSessionBuild:
    def _types(self, blocks):
        return [b["type"] for b in blocks]

    def test_build_45_min(self, client):
        r = client.post(f"{API}/session/build", json={"minutes": 45}, timeout=STD_TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["minutes"] == 45
        assert "main_notion" in d and isinstance(d["main_notion"], str) and len(d["main_notion"]) > 0
        assert "blocks" in d and isinstance(d["blocks"], list) and len(d["blocks"]) >= 4
        types = self._types(d["blocks"])
        # 45min template: errors (or review if no errors) + learn + exercises + quiz + summary
        assert "learn" in types
        assert "exercises" in types
        assert "quiz" in types
        assert "summary" in types
        # first block must be errors or review substitute
        assert types[0] in ("errors", "review")
        # total_planned ~ 45
        assert 40 <= d["total_planned"] <= 55
        # every non-carnet/exam block has notion_id + route + section
        for b in d["blocks"]:
            if b["type"] not in ("errors", "mini_exam"):
                assert "notion_id" in b and b["notion_id"]
                assert b["route"].startswith("/notion/")

    def test_build_90_min(self, client):
        r = client.post(f"{API}/session/build", json={"minutes": 90}, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        types = self._types(d["blocks"])
        for expected in ["learn", "guided", "autonomous", "proof", "quiz", "review"]:
            assert expected in types, f"missing {expected} in 90-min template: {types}"

    def test_build_150_min_custom_appends_mini_exam(self, client):
        r = client.post(f"{API}/session/build", json={"minutes": 150}, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        types = self._types(d["blocks"])
        assert "mini_exam" in types, f"expected mini_exam block for 150min: {types}"
        # mini_exam block should route to /examen
        me = next(b for b in d["blocks"] if b["type"] == "mini_exam")
        assert me["route"] == "/examen"

    def test_build_sets_available_today_on_dashboard(self, client):
        r = client.post(f"{API}/session/build", json={"minutes": 60}, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        r2 = client.get(f"{API}/dashboard", timeout=STD_TIMEOUT)
        assert r2.status_code == 200
        d = r2.json()
        for k in ["available_today", "studied_today", "weekly_recommended",
                  "weekly_remaining", "weekly_time_percent"]:
            assert k in d, f"dashboard missing {k}"
        assert d["available_today"] == 60
        assert d["notions_total"] == 15  # week-4 notions removed
        assert 0 <= d["weekly_time_percent"] <= 100


# ============================================================
# AI: proof analysis (CORE feature — must return real Claude output)
# ============================================================
class TestAIProof:
    @pytest.mark.skipif(os.environ.get("RUN_AI_TESTS") != "1", reason="nécessite un modèle IA réel")
    def test_analyze_flawed_proof(self, client):
        # a deliberately flawed proof: circular reasoning attempt
        payload = {
            "notion_id": "logique-propositions",
            "statement": "Montrer que si n est un entier pair alors n^2 est pair.",
            "proof": "Supposons que n soit pair. Alors n^2 est pair car le carré d'un nombre pair est pair. Donc n^2 est pair.",
            "hints_used": 0,
        }
        r = client.post(f"{API}/proof/analyze", json=payload, timeout=AI_TIMEOUT)
        assert r.status_code == 200, f"proof/analyze failed: {r.status_code} {r.text[:400]}"
        data = r.json()
        # validate shape: score, verdict, strengths, issues, hints, next_step
        assert "score" in data and isinstance(data["score"], int) and 0 <= data["score"] <= 100
        assert "verdict" in data and isinstance(data["verdict"], str) and len(data["verdict"]) > 0
        assert "hints" in data and isinstance(data["hints"], list) and len(data["hints"]) >= 1
        assert "issues" in data and isinstance(data["issues"], list)
        # AI should detect the circular reasoning
        combined = (data["verdict"] + " " + " ".join(str(i) for i in data["issues"])).lower()
        # accept any French keyword indicating problem detection
        assert any(k in combined for k in ["circul", "hypoth", "erreur", "saut", "rigueur", "manque"]), \
            f"AI didn't flag any obvious issue: {combined[:400]}"


# ============================================================
# AI: notion generation on-demand
# ============================================================
class TestAINotionGeneration:
    @pytest.mark.skipif(os.environ.get("RUN_AI_TESTS") != "1", reason="nécessite un modèle IA réel")
    def test_generate_notion_raisonnements(self, client):
        r = client.post(f"{API}/notion/raisonnements/generate", timeout=AI_TIMEOUT)
        assert r.status_code == 200, f"generate failed: {r.status_code} {r.text[:400]}"
        data = r.json()
        assert "content" in data
        c = data["content"]
        # required sections in the generated JSON
        for key in ["intro", "definition", "examples", "counterexamples",
                    "pitfalls", "quiz", "summary"]:
            assert key in c, f"generated content missing {key}"
        assert len(c["quiz"]) >= 2

        # verify cached: 2nd call should return quickly and same content
        r2 = client.post(f"{API}/notion/raisonnements/generate", timeout=STD_TIMEOUT)
        assert r2.status_code == 200
        # subsequent GET should now show generated content
        r3 = client.get(f"{API}/notion/raisonnements", timeout=STD_TIMEOUT)
        assert r3.status_code == 200
        got = r3.json()
        assert got["content"] is not None
        assert got["needs_generation"] is False


# ============================================================
# Calendar events CRUD
# ============================================================
class TestEvents:
    def test_event_crud_and_range_filter(self, client):
        payload = {
            "title": "TEST_ Séance analyse",
            "description": "Réviser les suites",
            "date": "2026-01-15",
            "start": "09:00", "end": "10:30",
            "category": "revision", "color": "#10B981",
            "reminders": [],
        }
        r = client.post(f"{API}/events", json=payload, timeout=STD_TIMEOUT)
        assert r.status_code == 200, r.text
        doc = r.json()
        assert "id" in doc and "_id" not in doc
        assert doc["title"] == payload["title"]
        assert doc["category"] == "revision"
        eid = doc["id"]

        # GET list
        r = client.get(f"{API}/events", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        items = r.json()
        assert any(i["id"] == eid for i in items)
        for i in items:
            assert "_id" not in i

        # Range filter
        r = client.get(f"{API}/events?start=2026-01-01&end=2026-01-31", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert any(i["id"] == eid for i in r.json())

        r = client.get(f"{API}/events?start=2027-01-01&end=2027-01-31", timeout=STD_TIMEOUT)
        assert all(i["id"] != eid for i in r.json())

        # UPDATE
        upd = {**payload, "title": "TEST_ Séance analyse (modifiée)", "category": "examen", "color": "#EF4444"}
        r = client.put(f"{API}/events/{eid}", json=upd, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert r.json()["title"].endswith("(modifiée)")

        # GET to verify persistence
        r = client.get(f"{API}/events", timeout=STD_TIMEOUT)
        got = next(i for i in r.json() if i["id"] == eid)
        assert got["title"].endswith("(modifiée)")
        assert got["category"] == "examen"

        # DELETE
        r = client.delete(f"{API}/events/{eid}", timeout=STD_TIMEOUT)
        assert r.status_code == 200

        r = client.get(f"{API}/events", timeout=STD_TIMEOUT)
        assert all(i["id"] != eid for i in r.json())

    def test_update_missing_event_returns_404(self, client):
        payload = {"title": "x", "date": "2026-01-15"}
        r = client.put(f"{API}/events/507f1f77bcf86cd799439011", json=payload, timeout=STD_TIMEOUT)
        assert r.status_code == 404

# ============================================================
# Pomodoro settings + completion
# ============================================================
class TestPomodoro:
    def test_get_default_settings(self, client):
        r = client.get(f"{API}/pomodoro/settings", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        assert "settings" in d and "completed_cycles" in d
        s = d["settings"]
        for k in ["work", "short_break", "long_break", "cycles_before_long", "sound"]:
            assert k in s

    def test_update_and_persist_settings(self, client):
        new_settings = {"work": 30, "short_break": 6, "long_break": 25, "cycles_before_long": 3, "sound": False}
        r = client.put(f"{API}/pomodoro/settings", json=new_settings, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert r.json()["settings"] == new_settings

        # GET to verify persistence
        r = client.get(f"{API}/pomodoro/settings", timeout=STD_TIMEOUT)
        assert r.json()["settings"] == new_settings

        # Reset to default so we don't leave test data messing with UI defaults
        r = client.put(f"{API}/pomodoro/settings",
                       json={"work": 25, "short_break": 5, "long_break": 20, "cycles_before_long": 4, "sound": True},
                       timeout=STD_TIMEOUT)
        assert r.status_code == 200

    def test_complete_increments_cycles(self, client):
        # Read current cycle count
        r = client.get(f"{API}/pomodoro/settings", timeout=STD_TIMEOUT)
        before = r.json()["completed_cycles"]

        r = client.post(f"{API}/pomodoro/complete", json={"seconds": 1500}, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        assert "completed_cycles" in d
        assert d["completed_cycles"] == before + 1

        # verify GET returns the same
        r = client.get(f"{API}/pomodoro/settings", timeout=STD_TIMEOUT)
        assert r.json()["completed_cycles"] == before + 1


# ============================================================
# Weekly recap (NEW iter 4)
# ============================================================
class TestRecap:
    def test_recap_shape(self, client):
        r = client.get(f"{API}/recap", timeout=STD_TIMEOUT)
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ["period", "study_minutes", "pomodoro_cycles", "notions_started",
                  "notions_mastered", "avg_mastery", "streak", "fragile",
                  "upcoming_events", "reviews_due", "weekly_percent"]:
            assert k in d, f"recap missing {k}"
        assert "from" in d["period"] and "to" in d["period"]
        assert isinstance(d["fragile"], list)
        assert isinstance(d["upcoming_events"], list)
        assert 0 <= d["weekly_percent"] <= 100


# ============================================================
# Event reminders persistence (NEW iter 4)
# ============================================================
class TestEventReminders:
    def test_reminders_persist(self, client):
        payload = {
            "title": "TEST_ Rappel notification",
            "date": "2026-02-20", "start": "14:00", "end": "15:00",
            "category": "revision", "color": "#10B981",
            "reminders": [{"type": "notification", "offset_min": 10}],
        }
        r = client.post(f"{API}/events", json=payload, timeout=STD_TIMEOUT)
        assert r.status_code == 200
        doc = r.json()
        eid = doc["id"]
        assert doc.get("reminders") == [{"type": "notification", "offset_min": 10}]

        r = client.get(f"{API}/events", timeout=STD_TIMEOUT)
        got = next(i for i in r.json() if i["id"] == eid)
        assert got["reminders"] == [{"type": "notification", "offset_min": 10}]

        # cleanup
        client.delete(f"{API}/events/{eid}", timeout=STD_TIMEOUT)


# ============================================================
# Profile reset (NEW iter 4) -- MUST run last since it wipes everything
# ============================================================
@pytest.mark.destructive
class TestZReset:
    def test_reset_zeroes_progress(self, client):
        # Ensure we have some progress first
        client.post(f"{API}/quiz/submit",
                    json={"notion_id": "logique-propositions", "correct": 3, "total": 3},
                    timeout=STD_TIMEOUT)
        client.post(f"{API}/study/ping", json={"seconds": 300}, timeout=STD_TIMEOUT)
        client.post(f"{API}/errors",
                    json={"notion_id": "logique-propositions", "kind": "confusion",
                          "text": "TEST_ before reset", "source": "manuel"},
                    timeout=STD_TIMEOUT)

        r = client.post(f"{API}/profile/reset", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        assert r.json().get("ok") is True

        r = client.get(f"{API}/dashboard", timeout=STD_TIMEOUT)
        assert r.status_code == 200
        d = r.json()
        assert d["global_progress"] == 0
        assert d["study_minutes_total"] == 0
        assert d["streak"] == 0
        assert d["notions_completed"] == 0

        r = client.get(f"{API}/errors", timeout=STD_TIMEOUT)
        assert r.json() == []


# ============================================================
# AI: exam generation + correction (very expensive, single test)
# ============================================================
class TestAIExam:
    @pytest.mark.skipif(os.environ.get("RUN_AI_TESTS") != "1", reason="nécessite un modèle IA réel")
    def test_generate_and_submit_exam(self, client):
        # generate
        r = client.post(f"{API}/exam/generate", timeout=AI_TIMEOUT)
        assert r.status_code == 200, f"exam/generate failed: {r.status_code} {r.text[:400]}"
        exam = r.json()
        assert "exam_id" in exam
        assert "questions" in exam and len(exam["questions"]) >= 3
        # Build minimal answers dict
        answers = {}
        for q in exam["questions"]:
            if q.get("type") == "qcm" and q.get("options"):
                answers[q["id"]] = "0"
            else:
                answers[q["id"]] = "Je ne suis pas sûr, je laisse en blanc."

        # submit
        r = client.post(f"{API}/exam/submit",
                        json={"exam_id": exam["exam_id"], "answers": answers},
                        timeout=AI_TIMEOUT)
        assert r.status_code == 200, f"exam/submit failed: {r.status_code} {r.text[:400]}"
        report = r.json()
        for key in ["score", "mastered_points", "gaps", "recommendations", "verdict"]:
            assert key in report, f"exam report missing {key}"
        assert isinstance(report["score"], (int, float)) and 0 <= report["score"] <= 20
        assert isinstance(report["recommendations"], list)


class TestGuards:
    def test_foreign_origin_rejected(self, client):
        r = client.post(f"{API}/section/complete", json={"notion_id": "ensembles", "section": "intro"},
                        headers={"Origin": "http://evil.example"}, timeout=STD_TIMEOUT)
        assert r.status_code == 403

    def test_bad_host_rejected(self, client):
        assert client.get(f"{API}/", headers={"Host": "evil.example"}, timeout=STD_TIMEOUT).status_code == 403

    def test_unknown_api_route_is_404(self, client):
        assert client.get(f"{API}/nope", timeout=STD_TIMEOUT).status_code == 404

    def test_path_traversal_not_served(self, client):
        r = client.get(f"{BASE_URL}/%2e%2e/%2e%2e/%2e%2e/etc/passwd", timeout=STD_TIMEOUT)
        assert "root:" not in r.text

class TestIntegrity:
    def test_concurrent_sections(self, client):
        names = [f"TEST_s{i}" for i in range(20)]
        with concurrent.futures.ThreadPoolExecutor(20) as ex:
            list(ex.map(lambda s: client.post(f"{API}/section/complete",
                json={"notion_id": "logique-propositions", "section": s}, timeout=STD_TIMEOUT), names))
        got = client.get(f"{API}/notion/logique-propositions", timeout=STD_TIMEOUT).json()["completed_sections"]
        assert all(n in got for n in names)

    def test_bad_oid_404(self, client):
        assert client.delete(f"{API}/events/not-an-id", timeout=STD_TIMEOUT).status_code == 404
        assert client.post(f"{API}/errors/not-an-id/toggle", timeout=STD_TIMEOUT).status_code == 404
        assert client.put(f"{API}/events/not-an-id", json={"title": "x", "date": "2026-01-15"},
                          timeout=STD_TIMEOUT).status_code == 404

    def test_validation(self, client):
        assert client.post(f"{API}/quiz/submit", json={"notion_id": "ensembles", "correct": 4, "total": 3},
                           timeout=STD_TIMEOUT).status_code == 422
        assert client.post(f"{API}/study/ping", json={"seconds": -5}, timeout=STD_TIMEOUT).status_code == 422
        assert client.post(f"{API}/events", json={"title": "x", "date": "2026-13-45"},
                           timeout=STD_TIMEOUT).status_code == 422
        assert client.post(f"{API}/events", json={"title": "x", "date": "2026-01-15", "start": "10:00", "end": "09:00"},
                           timeout=STD_TIMEOUT).status_code == 422

class TestSessionPersistence:
    def test_open_does_not_complete_and_state_persists(self, client):
        s = client.post(f"{API}/session/build", json={"minutes": 45}, timeout=STD_TIMEOUT).json()
        sid, bid = s["id"], s["blocks"][0]["id"]
        url = f"{API}/session/{sid}/block/{bid}"
        assert client.post(url, json={"status": "in_progress"}, timeout=STD_TIMEOUT).json()["blocks"][0]["status"] == "in_progress"
        assert client.post(url, json={"status": "done"}, timeout=STD_TIMEOUT).json()["blocks"][0]["status"] == "done"
        client.post(url, json={"status": "in_progress"}, timeout=STD_TIMEOUT)      # re-opening must not undo
        assert client.get(f"{API}/session/{sid}", timeout=STD_TIMEOUT).json()["blocks"][0]["status"] == "done"

    def test_ten_minutes_is_not_thirty(self, client):
        d = client.post(f"{API}/session/build", json={"minutes": 10}, timeout=STD_TIMEOUT).json()
        assert d["total_planned"] <= 10