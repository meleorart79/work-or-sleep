# -*- mode: python ; coding: utf-8 -*-
# PyInstaller spec pour Prépa Maths L1 (application bureau Windows)
# Lancer depuis la racine du dépôt :  pyinstaller desktop/prepa_maths.spec
import os
from PyInstaller.utils.hooks import collect_all, collect_submodules

SPEC_DIR = os.path.dirname(os.path.abspath(SPEC))
ROOT = os.path.abspath(os.path.join(SPEC_DIR, ".."))

datas = [
    (os.path.join(ROOT, "backend", "server.py"), "backend"),
    (os.path.join(ROOT, "backend", "curriculum.py"), "backend"),
    (os.path.join(ROOT, "backend", "ai.py"), "backend"),
    (os.path.join(ROOT, "backend", "ai_schemas.py"), "backend"),
    (os.path.join(ROOT, "backend", "webbuild"), "webbuild"),
    (os.path.join(SPEC_DIR, "app_config.env"), "."),
    (os.path.join(SPEC_DIR, "vendor", "mongodb"), "mongodb"),
    (os.path.join(SPEC_DIR, "assets", "icon.ico"), "assets"),
]
binaries = []
hiddenimports = []

# Paquets dont il faut embarquer code + données
for pkg in ["emergentintegrations", "googleapiclient", "google", "google_auth_httplib2",
            "motor", "pymongo", "litellm", "tiktoken", "certifi", "fastapi", "starlette",
            "uvicorn", "webview"]:
    try:
        d, b, h = collect_all(pkg)
        datas += d; binaries += b; hiddenimports += h
    except Exception:
        pass

hiddenimports += collect_submodules("uvicorn")
hiddenimports += ["dotenv", "email_validator", "anyio", "sniffio", "httpx", "httpcore"]

block_cipher = None

a = Analysis(
    [os.path.join(SPEC_DIR, "launcher.py")],
    pathex=[ROOT, os.path.join(ROOT, "backend")],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    runtime_hooks=[],
    excludes=["tkinter"],
    cipher=block_cipher,
    noarchive=False,
)
pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz, a.scripts, [],
    exclude_binaries=True,
    name="WorkOrSleep",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,  # application fenêtrée (pas de console)
    icon=os.path.join(SPEC_DIR, "assets", "icon.ico"),
)
coll = COLLECT(
    exe, a.binaries, a.zipfiles, a.datas,
    strip=False, upx=True, upx_exclude=[],
    name="WorkOrSleep",
)
