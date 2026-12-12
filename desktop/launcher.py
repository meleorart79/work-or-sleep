"""
Prépa Maths L1 — Lanceur bureau (Windows).

Ce script :
  1. démarre une instance MongoDB embarquée (mongod.exe fourni),
  2. démarre le serveur FastAPI (qui sert aussi le front React),
  3. ouvre l'application dans une fenêtre native (pywebview),
  4. arrête proprement MongoDB à la fermeture.

Fonctionne aussi bien depuis les sources (dev) qu'une fois figé par PyInstaller.
"""
import os
import sys
import time
import socket
import threading
import subprocess
from pathlib import Path


def resource_base() -> Path:
    """Racine des ressources embarquées (bundle PyInstaller ou repo en dev)."""
    if getattr(sys, "frozen", False):
        return Path(sys._MEIPASS)  # type: ignore[attr-defined]
    return Path(__file__).resolve().parents[1]


BASE = resource_base()

# --- Dossiers utilisateur (données persistantes) ---
APPDATA = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "WorkOrSleep"
DATA_DIR = APPDATA / "data"
LOG_DIR = APPDATA / "logs"
for d in (DATA_DIR, LOG_DIR):
    d.mkdir(parents=True, exist_ok=True)

# --- Configuration (clés & DB). Modifiable dans desktop/app_config.env ---
def load_config():
    cfg = BASE / "app_config.env"
    if cfg.is_file():
        for line in cfg.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


load_config()
os.environ.setdefault("MONGO_URL", "mongodb://127.0.0.1:27017")
os.environ.setdefault("DB_NAME", "work_or_sleep")
os.environ.setdefault("CORS_ORIGINS", "http://127.0.0.1:8899")
# Le backend servira le build React depuis ce dossier (embarqué au même niveau).
os.environ.setdefault("WEBBUILD_DIR", str(BASE / "webbuild"))

HOST = "127.0.0.1"
API_PORT = 8899
MONGO_PORT = 27017


def wait_for_port(host, port, timeout=40):
    start = time.time()
    while time.time() - start < timeout:
        try:
            with socket.create_connection((host, port), timeout=1):
                return True
        except OSError:
            time.sleep(0.4)
    return False


def start_mongo():
    mongod = BASE / "mongodb" / "mongod.exe"
    if not mongod.is_file():
        print(f"[launcher] mongod.exe introuvable : {mongod}", file=sys.stderr)
        return None
    logf = open(LOG_DIR / "mongod.log", "ab")
    creationflags = 0x08000000 if os.name == "nt" else 0  # CREATE_NO_WINDOW
    proc = subprocess.Popen(
        [str(mongod), "--dbpath", str(DATA_DIR), "--port", str(MONGO_PORT),
         "--bind_ip", "127.0.0.1"],
        stdout=logf, stderr=logf, creationflags=creationflags,
    )
    wait_for_port(HOST, MONGO_PORT, timeout=40)
    return proc


def start_backend():
    sys.path.insert(0, str(BASE / "backend"))
    import uvicorn
    from server import app  # noqa: E402

    def run():
        uvicorn.run(app, host=HOST, port=API_PORT, log_level="warning")

    threading.Thread(target=run, daemon=True).start()
    wait_for_port(HOST, API_PORT, timeout=40)


def main():
    mongo_proc = start_mongo()
    start_backend()
    import webview  # pywebview

    window = webview.create_window(
        "Prépa Maths L1",
        f"http://{HOST}:{API_PORT}",
        width=1320, height=880, min_size=(1024, 680),
        background_color="#0B0F19",
    )
    try:
        webview.start()
    finally:
        if mongo_proc:
            mongo_proc.terminate()


if __name__ == "__main__":
    main()
