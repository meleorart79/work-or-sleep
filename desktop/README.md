# Prépa Maths L1 — Application bureau Windows 📦

Ce dossier contient tout le nécessaire pour transformer l'application web en un
**exécutable Windows autonome** avec un **installeur professionnel** (Start Menu +
raccourci Bureau + icône), sans aucune configuration manuelle pour l'utilisateur final.

> ⚠️ **Important** : la compilation d'un `.exe` Windows et de l'installeur Inno Setup
> **doit se faire sur une machine Windows** (PyInstaller et Inno Setup ne tournent pas
> sous Linux). Le projet a été développé dans un environnement cloud Linux ; ce kit
> vous permet de produire l'installeur en **une seule commande** sur votre PC.

---

## Ce que contient l'application packagée
- **Le serveur FastAPI** (backend) figé en exécutable via PyInstaller.
- **Le front React** compilé, servi par le backend sur la même origine (`http://127.0.0.1:8899`).
- **MongoDB embarqué** (`mongod.exe`) démarré automatiquement, données stockées dans
  `%LOCALAPPDATA%\PrepaMathsL1\data` — **aucune installation de base de données requise**.
- **Une fenêtre native** (pywebview) : l'app s'ouvre comme un vrai logiciel, pas dans un navigateur.
- **Les clés API** (LLM, YouTube) intégrées via `app_config.env` → fonctionne dès l'installation.

---

## Prérequis (sur la machine Windows de build, une seule fois)
1. **Python 3.11+** — https://www.python.org/ (cochez « Add Python to PATH »).
2. **Node.js LTS + Yarn** — https://nodejs.org/ puis `npm i -g yarn`.
3. **Inno Setup 6** — https://jrsoftware.org/isinfo.php (pour l'installeur).
4. **MongoDB Community Server (ZIP)** — https://www.mongodb.com/try/download/community
   - Décompressez, puis copiez `mongod.exe` **et les `.dll`** du dossier `bin\`
     dans `desktop\vendor\mongodb\`.

## Construction — une commande
Depuis la racine du dépôt, dans une invite de commandes :

```bat
desktop\build_windows.bat
```

Le script :
1. compile le front React (origine relative),
2. le copie dans `backend\webbuild`,
3. crée un environnement Python et installe les dépendances,
4. vérifie MongoDB embarqué,
5. lance **PyInstaller** → `dist\PrepaMathsL1\`,
6. lance **Inno Setup** → `desktop\installer_output\PrepaMathsL1-Setup.exe`.

## Résultat
- **`desktop\installer_output\PrepaMathsL1-Setup.exe`** : l'installeur à distribuer.
  - Installation par utilisateur (aucun droit admin requis).
  - Entrée dans le menu Démarrer + raccourci Bureau avec l'icône π.
  - Au lancement : MongoDB démarre, le serveur démarre, la fenêtre s'ouvre — **rien à configurer**.

---

## Détails techniques
| Élément | Valeur |
|---|---|
| Port backend local | `127.0.0.1:8899` |
| Port MongoDB local | `127.0.0.1:27017` |
| Données utilisateur | `%LOCALAPPDATA%\PrepaMathsL1\data` |
| Journaux | `%LOCALAPPDATA%\PrepaMathsL1\logs` |
| Config (clés) | `desktop\app_config.env` (embarqué) |

### Fichiers du kit
- `launcher.py` — orchestre MongoDB + FastAPI + fenêtre pywebview.
- `prepa_maths.spec` — recette PyInstaller (embarque backend, front, mongod, icône).
- `installer.iss` — script Inno Setup (raccourcis, icône, désinstalleur).
- `build_windows.bat` — build tout-en-un.
- `app_config.env` — clés API et nom de base.
- `assets/icon.ico` — icône de l'application.
- `vendor/mongodb/` — **à remplir** avec `mongod.exe` (non inclus, ~non redistribuable ici).

### Personnalisation
- **Version / éditeur** : voir les `#define` en haut de `installer.iss`.
- **Icône** : remplacez `assets/icon.ico`.
- **Clés API** : éditez `app_config.env` avant le build.

### Dépannage
- *« mongod.exe introuvable »* → copiez-le dans `desktop\vendor\mongodb\` (voir Prérequis).
- *L'antivirus bloque l'exe* → normal pour un binaire PyInstaller non signé ; signez-le
  (certificat code-signing) pour une distribution large.
- *Page blanche au lancement* → vérifiez que `backend\webbuild\index.html` existe
  (étape 2 du build) et consultez `%LOCALAPPDATA%\PrepaMathsL1\logs`.
