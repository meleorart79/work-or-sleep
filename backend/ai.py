"""Couche IA unique : configuration, appels LLM, JSON validé, erreurs typées."""
import asyncio
import json
import logging
import os
import re
from typing import Any, Dict, List, Literal, Optional, Type

import httpx
import litellm
import base64, hashlib
from cryptography.fernet import Fernet, InvalidToken
from pydantic import BaseModel, Field, ValidationError, field_validator

litellm.drop_params = True  # ignore les paramètres non supportés par un fournisseur
logger = logging.getLogger(__name__)

PROVIDERS = {"ollama": "ollama_chat", "gemini": "gemini", "anthropic": "anthropic", "openai": "openai"}
ENV_KEYS = {"gemini": "GEMINI_API_KEY", "anthropic": "ANTHROPIC_API_KEY", "openai": "OPENAI_API_KEY"}

_db = None
_sem = None


def init(db):
    global _db
    _db = db


def _semaphore():
    global _sem
    if _sem is None:
        _sem = asyncio.Semaphore(int(os.environ.get("AI_MAX_CONCURRENCY", "1")))
    return _sem


def _defaults() -> Dict[str, Any]:
    e = os.environ.get  # lu à l'appel : .env est chargé après les imports dans server.py
    return {
        "provider": e("AI_PROVIDER", "ollama"),
        "model": e("AI_MODEL", "qwen3.5:9b"),  # placeholder : à régler dans Réglages
        "ollama_url": e("AI_OLLAMA_URL", "http://127.0.0.1:11434"),
        "cloud_api_base": "",
        "temperature": float(e("AI_TEMPERATURE", "0.3")),
        "timeout_s": int(e("AI_TIMEOUT_S", "300")),
        "num_ctx": int(e("AI_NUM_CTX", "8192")),
        "task_models": {},
        "api_keys": {},
    }


# ----------------------------- Erreurs -----------------------------
class AIError(Exception):
    def __init__(self, code: str, message: str, status: int = 502, hint: str = ""):
        super().__init__(message)
        self.code, self.message, self.status, self.hint = code, message, status, hint

    def to_detail(self) -> Dict[str, str]:
        return {"code": self.code, "message": self.message, "hint": self.hint}

def _fernet():
    s = os.environ.get("APP_SECRET", "")
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(s.encode()).digest())) if s else None

def _enc(v: str) -> str:
    f = _fernet()
    if f is None:
        raise AIError("ai_secret_missing", "APP_SECRET manquant : impossible d'enregistrer une clé.", 400,
                      "Définis APP_SECRET dans .env puis redémarre.")
    return "enc:" + f.encrypt(v.encode()).decode()

def _dec(v):
    if not v or not v.startswith("enc:"):
        return v                      # legacy plaintext, still readable
    f = _fernet()
    if f is None:
        return None
    try:
        return f.decrypt(v[4:].encode()).decode()
    except InvalidToken:
        return None

async def encrypt_legacy_keys() -> None:
    if _db is None or _fernet() is None:
        return
    keys = ((await _db.settings.find_one({"_id": "ai"})) or {}).get("api_keys") or {}
    changed = {p: _enc(v) for p, v in keys.items() if v and not v.startswith("enc:")}
    if changed:
        await _db.settings.update_one({"_id": "ai"}, {"$set": {f"api_keys.{p}": v for p, v in changed.items()}})

def _map_error(e: Exception, cfg: Dict[str, Any], model: str) -> AIError:
    msg = str(e).lower()
    prov = cfg["provider"]
    if isinstance(e, litellm.AuthenticationError):
        return AIError("ai_auth", "Clé API refusée par le fournisseur.", 502, "Vérifie la clé dans Réglages.")
    if isinstance(e, litellm.RateLimitError):
        return AIError("ai_rate_limited", "Limite de requêtes atteinte.", 429, "Réessaie dans un instant.")
    if isinstance(e, litellm.Timeout):  # avant APIConnectionError (sous-classe)
        return AIError("ai_timeout", "Le modèle a mis trop de temps à répondre.", 504,
                       "Augmente le délai dans Réglages ou choisis un modèle plus petit.")
    if isinstance(e, litellm.NotFoundError) or (prov == "ollama" and "not found" in msg):
        hint = f"Exécute : ollama pull {model.split('/', 1)[-1]}" if prov == "ollama" else "Vérifie le nom du modèle."
        return AIError("ai_model_missing", "Modèle introuvable.", 503, hint)
    if isinstance(e, (litellm.APIConnectionError, litellm.ServiceUnavailableError)):
        if prov == "ollama":
            return AIError("ai_unavailable", f"Ollama injoignable ({cfg['ollama_url']}).", 503,
                           "Lance Ollama puis réessaie.")
        return AIError("ai_unavailable", "Fournisseur IA injoignable.", 503, "Vérifie ta connexion.")
    return AIError("ai_error", "Erreur du fournisseur IA.", 502, "Détails dans les journaux du serveur.")


# ----------------------------- Configuration -----------------------------
class AISettingsIn(BaseModel):
    provider: Literal["ollama", "gemini", "anthropic", "openai"]
    model: str = Field(min_length=1)
    ollama_url: str
    cloud_api_base: str = ""
    temperature: float = Field(0.3, ge=0, le=2)
    timeout_s: int = Field(300, ge=10, le=1800)
    num_ctx: int = Field(8192, ge=2048, le=131072)
    task_models: Dict[str, str] = {}
    api_key: Optional[str] = None      # vide/None = inchangée
    clear_api_key: bool = False

    @field_validator("ollama_url", "cloud_api_base")
    @classmethod
    def _url(cls, v):
        v = v.strip().rstrip("/")
        if v and not v.startswith(("http://", "https://")):
            raise ValueError("URL http(s) attendue")
        return v


async def load_config() -> Dict[str, Any]:
    cfg = _defaults()
    if _db is not None:
        doc = await _db.settings.find_one({"_id": "ai"}) or {}
        doc.pop("_id", None)
        cfg.update({k: v for k, v in doc.items() if v is not None})
        cfg["api_keys"] = {p: _dec(v) for p, v in (cfg.get("api_keys") or {}).items()}
    return cfg

async def save_config(s: AISettingsIn) -> None:
    old = (await _db.settings.find_one({"_id": "ai"})) or {}
    keys = dict(old.get("api_keys") or {})
    if s.clear_api_key:
        keys.pop(s.provider, None)
    elif s.api_key:
        keys[s.provider] = _enc(s.api_key)
    doc = s.model_dump(exclude={"api_key", "clear_api_key"})
    doc["api_keys"] = keys
    await _db.settings.update_one({"_id": "ai"}, {"$set": doc}, upsert=True)

async def public_config() -> Dict[str, Any]:
    cfg = await load_config()
    keys = cfg.pop("api_keys", None) or {}
    cfg["api_keys_set"] = {p: bool(keys.get(p) or os.environ.get(ENV_KEYS[p])) for p in ENV_KEYS}
    return cfg


# ----------------------------- Appels -----------------------------
def _kwargs(cfg: Dict[str, Any], task: str, json_mode: bool) -> Dict[str, Any]:
    provider = cfg["provider"]
    model = (cfg.get("task_models") or {}).get(task) or cfg["model"]
    kw: Dict[str, Any] = {
        "model": f"{PROVIDERS[provider]}/{model}",
        "temperature": cfg["temperature"],
        "timeout": cfg["timeout_s"],
    }
    if provider == "ollama":
        kw["api_base"] = cfg["ollama_url"]
        kw["num_ctx"] = cfg["num_ctx"]
    else:
        key = (cfg.get("api_keys") or {}).get(provider)
        if key:
            kw["api_key"] = key  # sinon litellm lit GEMINI_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY
        if cfg.get("cloud_api_base"):
            kw["api_base"] = cfg["cloud_api_base"]
    if json_mode and provider != "anthropic":
        kw["response_format"] = {"type": "json_object"}
    return kw


async def complete(system: str, prompt: str, *, task: str = "default", json_mode: bool = False) -> str:
    cfg = await load_config()
    kw = _kwargs(cfg, task, json_mode)
    kw["messages"] = [{"role": "system", "content": system}, {"role": "user", "content": prompt}]
    retries = int(os.environ.get("AI_MAX_RETRIES", "2"))
    for attempt in range(retries + 1):
        try:
            async with _semaphore():
                resp = await litellm.acompletion(**kw)
            content = resp.choices[0].message.content or ""
            if not content.strip():
                raise AIError("ai_bad_output", "Réponse vide du modèle.", 502)
            return content
        except AIError:
            raise
        except Exception as e:
            err = _map_error(e, cfg, kw["model"])
            if err.code == "ai_rate_limited" and attempt < retries:
                await asyncio.sleep(2 ** attempt)
                continue
            logger.warning("Appel IA échoué (%s) : %s", err.code, e)
            raise err from e


# ----------------------------- JSON validé -----------------------------
_THINK = re.compile(r"<think>.*?</think>", re.S)
_BAD_ESC = re.compile(r'\\(?!["\\/bfnrtu])')


def extract_json(text: str):
    text = _THINK.sub("", text).strip()
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    if m:
        text = m.group(1).strip()
    starts = [i for i in (text.find("{"), text.find("[")) if i != -1]
    if not starts:
        raise ValueError("aucun JSON trouvé")
    text = text[min(starts):]
    dec = json.JSONDecoder()
    try:
        return dec.raw_decode(text)[0]
    except json.JSONDecodeError:
        return dec.raw_decode(_BAD_ESC.sub(r"\\\\", text))[0]  # backslashes parasites (\le, \mathbb…)


async def complete_json(system: str, prompt: str, model_cls: Type[BaseModel], *, task: str = "default") -> Dict[str, Any]:
    p, last = prompt, ""
    for _ in range(2):  # 1 essai + 1 réparation
        raw = await complete(system, p, task=task, json_mode=True)
        try:
            return model_cls.model_validate(extract_json(raw)).model_dump(exclude_none=True)
        except (ValueError, ValidationError) as e:
            last = str(e)[:300]
            logger.warning("Sortie IA invalide (%s) : %s", model_cls.__name__, last)
            p = (prompt + "\n\nTa réponse précédente était invalide (" + last +
                 "). Réponds UNIQUEMENT par un objet JSON valide respectant exactement le schéma demandé.")
    raise AIError("ai_bad_output", "Le modèle n'a pas produit une réponse exploitable.", 502,
                  "Réessaie ou choisis un modèle plus capable dans Réglages.")


# ----------------------------- Statut -----------------------------
async def ollama_models(url: str) -> List[str]:
    async with httpx.AsyncClient(timeout=5) as c:
        r = await c.get(f"{url}/api/tags")
        r.raise_for_status()
        return [m["name"] for m in r.json().get("models", [])]


async def status() -> Dict[str, Any]:
    cfg = await load_config()
    out: Dict[str, Any] = {"provider": cfg["provider"], "model": cfg["model"], "ok": False}
    if cfg["provider"] == "ollama":
        try:
            models = await ollama_models(cfg["ollama_url"])
        except Exception:
            out["error"] = "ai_unavailable"
            return out
        want = cfg["model"] if ":" in cfg["model"] else cfg["model"] + ":latest"
        out.update(models=models, model_installed=want in models, ok=want in models)
    else:
        keys = cfg.get("api_keys") or {}
        out["ok"] = bool(keys.get(cfg["provider"]) or os.environ.get(ENV_KEYS[cfg["provider"]]))
    return out