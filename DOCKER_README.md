# Prépa Maths L1 — Exécution avec Docker Desktop 🐳

Faites tourner l'application **immédiatement** sur Windows (ou macOS/Linux) avec
**Docker Desktop uniquement** — aucun besoin d'installer Python, Node.js ou MongoDB.

Tout est conteneurisé :
- **`app`** : le backend FastAPI qui **sert aussi l'interface React compilée** (une seule origine, un seul port).
- **`mongo`** : la base de données MongoDB, avec **volume persistant** (vos données survivent aux redémarrages).

---

## 1. Installer Docker Desktop sur Windows
1. Téléchargez : https://www.docker.com/products/docker-desktop/
2. Lancez l'installeur (activez **WSL 2** si demandé — recommandé).
3. Redémarrez si nécessaire, ouvrez **Docker Desktop** et attendez le statut **« Running »**.

## 2. Récupérer le projet
- Clonez le dépôt **ou** téléchargez-le en ZIP puis décompressez-le.

## 3. Démarrer l'application
- **Windows** : double-cliquez sur **`run_windows.bat`**.
- **macOS / Linux** : `./run_linux.sh`

Au tout premier lancement, Docker **construit les images** (quelques minutes).
Ensuite le script attend que l'app soit prête puis **ouvre automatiquement**
`http://localhost:8080`.

> En ligne de commande, l'équivalent est simplement :
> ```bash
> docker compose up
> ```

## 4. Arrêter l'application
- **Windows** : double-cliquez sur **`stop.bat`**.
- **macOS / Linux** : `./stop.sh`
- En ligne de commande : `docker compose down` (vos données restent intactes).

## 5. Mettre à jour après avoir récupéré une nouvelle version
```bash
git pull                       # ou re-téléchargez le ZIP
docker compose up -d --build   # reconstruit et redémarre
```
(Ou double-cliquez de nouveau sur `run_windows.bat` : l'option `--build` est incluse.)
Vos données MongoDB sont conservées grâce au volume.

## 6. Désinstaller complètement
```bash
docker compose down -v --rmi all
```
- `-v` supprime le volume de données (**efface définitivement votre progression**).
- `--rmi all` supprime les images Docker de l'application.
Supprimez ensuite le dossier du projet. (Docker Desktop peut être désinstallé via
« Applications » de Windows si vous ne l'utilisez plus.)

---

## Configuration (variables d'environnement)
La configuration se fait via un fichier **`.env`** (créé automatiquement à partir de
**`.env.example`** au premier lancement).

| Variable | Rôle | Défaut |
|---|---|---|
| `APP_PORT` | Port d'accès sur votre PC | `8080` |
| `DB_NAME` | Nom de la base MongoDB | `prepa_maths_l1` |
| `EMERGENT_LLM_KEY` | Clé du professeur IA / chargé de TD | pré-remplie |
| `YOUTUBE_API_KEY` | Clé recherche musicale YouTube | pré-remplie |

Modifiez `.env` puis relancez `run_windows.bat` (ou `docker compose up -d --build`).

## Ports exposés
- **Un seul** : `APP_PORT` (par défaut `8080`) → l'application (API + interface).
- MongoDB **n'est pas exposé** à l'hôte : il n'est accessible que par le conteneur `app`
  via le réseau interne Docker (`appnet`).

## Persistance des données
- Les données MongoDB vivent dans le volume Docker **`mongo_data`**.
- Elles **survivent** à `docker compose down`, aux mises à jour et aux redémarrages.
- Elles ne sont supprimées que par `docker compose down -v`.

## Vérifications de santé (healthchecks)
- **mongo** : `mongosh ... ping` toutes les 10 s.
- **app** : `curl http://localhost:8001/api/` toutes les 15 s.
- Le service `app` ne démarre qu'une fois **mongo sain** (`depends_on: service_healthy`).

## Optimisations des images
- **Build multi-étapes** : (1) build React sous Node Alpine, (2) dépendances Python
  compilées dans un venv isolé, (3) image finale **`python:3.11-slim`** ne contenant que
  le venv + le code + le front compilé (pas de compilateurs, pas de Node).
- **Cache des dépendances** : les manifestes (`package.json`/`yarn.lock`,
  `requirements.txt`) sont copiés avant le code pour réutiliser le cache Docker.
- **`.dockerignore`** exclut `node_modules`, `build`, tests, kit bureau, `.git`, etc.

---

## Dépannage
| Problème | Solution |
|---|---|
| « Docker Desktop n'est pas démarré » | Ouvrez Docker Desktop, attendez « Running », relancez. |
| Le port 8080 est déjà utilisé | Changez `APP_PORT` dans `.env` (ex. `8090`) et relancez. |
| Page blanche au tout début | Le build/démarrage n'est pas fini : patientez, puis rafraîchissez. |
| Voir les journaux | `docker compose logs -f app`  /  `docker compose logs -f mongo` |
| Reconstruire à neuf | `docker compose build --no-cache` puis `docker compose up -d` |

## Note technique
Toute l'application fonctionne dans Docker : **aucune partie ne nécessite** Python,
Node.js ou MongoDB installés sur l'hôte. Les notifications système (rappels Windows)
restent gérées côté navigateur (API Web Notifications) : autorisez-les via la cloche 🔔
dans l'application — c'est le comportement standard d'une app web, indépendant de Docker.
