# PRD — Prépa Maths L1

## Problème / Vision
Web app (Brilliant × Khan Academy × Duolingo × Notion) aidant un étudiant du système européen à préparer son entrée en Licence 1 de mathématiques (Sorbonne) sur un mois intensif. Emphase sur la compréhension profonde plutôt que la mémorisation. Français uniquement, thème sombre orienté concentration.

## Architecture
- **Backend** FastAPI + MongoDB (`/app/backend/server.py`, `curriculum.py`). Profil local unique (`PROFILE_ID="default"`, pas d'auth).
- **Frontend** React + Tailwind + Shadcn + Recharts + Framer Motion. Pages : Dashboard, Parcours, NotionPage, ErrorNotebook, Exam.
- **IA** Claude Sonnet 4.6 via `EMERGENT_LLM_KEY` (emergentintegrations) : chargé de TD (analyse de preuves), génération de contenu, examen blanc + correction.

## Personas
Étudiant motivé, autonome, préparant la L1 en 4 semaines intensives.

## Core requirements (statique)
- Parcours guidé en 4 semaines (S1 fondations, S2 analyse, S3 algèbre linéaire, S4 consolidation).
- Chaque notion : intro, définition, exemples, contre-exemples, visualisation interactive, pièges, exercices guidés, exercices autonomes, démonstration, quiz, résumé, révision espacée.
- Maîtrise par compétence 0-100 % évolutive ; révision espacée automatique (1/3/7/14 j selon maîtrise).
- Carnet d'erreurs (confusions, exercices à refaire, commentaires IA).
- Chargé de TD IA : détecte hypothèses implicites, raisonnements circulaires, erreurs logiques ; indices progressifs.
- Dashboard : progression globale, compétences par domaine, séries, temps travaillé, objectifs hebdo, notions fragiles, prochaines révisions.
- Graphiques interactifs (fonctions, suites, transformations linéaires 2×2, Venn, tables de vérité).
- Examen blanc 2h généré + rapport détaillé (points maîtrisés, lacunes, recommandations).

## Implémenté (juin 2026)
- ✅ Toutes les fonctionnalités de base. Contenu réel rédigé pour 7 notions phares ; les autres générées par IA à la demande (2 appels Claude parallèles ~40s, cache Mongo).
- ✅ **Semaine 4 refondue — Coach de séances adaptatives** : plus de « journées type ». Le bouton « ▶ Continuer ma préparation » (dashboard + parcours) demande le temps disponible (30/45/60/90/120+/perso) et `POST /api/session/build` génère automatiquement la meilleure séance (blocs erreurs → notion → exercices → démo+IA → quiz → résumé → révision, + mini-examen si 2h+) à partir de la progression, notions non commencées, maîtrise, révisions dues et carnet d'erreurs. Page `/seance` en stepper. L'utilisateur ne choisit jamais manuellement.
- ✅ Dashboard enrichi : temps disponible aujourd'hui, temps réellement étudié, temps restant recommandé cette semaine, % objectif hebdo (temps).
- ✅ Tests : backend 17/17, frontend 100 %.

## Backlog / Prochaines actions
- P1 : Minuteur / countdown par bloc dans la page séance.
- P1 : Rappels & notifications réels sur les événements du calendrier (l'architecture `reminders` est prête).
- P2 : Statistiques de productivité (Pomodoro), synchronisation calendriers externes, recommandations musicales.
- P2 : Objectif hebdo proportionnel à la semaine ; export PDF du rapport d'examen.

## Ajouts (juil. 2026) — Calendrier, Musique, Pomodoro
- ✅ **Calendrier** (`/calendrier`) : vues mois/semaine/jour, CRUD d'événements (titre, description, date, heures début/fin, catégorie+couleur), champ `reminders` extensible. Backend `/api/events` (GET/POST/PUT/DELETE).
- ✅ **Lecteur YouTube Music** (`/musique`) : recherche réelle (clé YouTube Data v3 côté serveur, `/api/music/search`, morceaux + playlists), lecture via YouTube IFrame API dans un `PlayerProvider` global. Barre persistante en bas (pochette, titre, artiste, progression, play/pause/suivant/précédent, volume) qui reste active pendant la navigation.
- ✅ **Pomodoro** (`/pomodoro`) : travail/pauses courtes/longues personnalisables, Démarrer/Pause/Reprendre/Réinitialiser/Passer, compteur de cycles, notification sonore, `PomodoroProvider` global → le minuteur continue lors des changements d'écran ; pastille de contrôle dans l'en-tête. Réglages persistés (`/api/pomodoro/settings`), cycles comptabilisés dans le temps d'étude.
- ✅ Tests : backend 25/25, frontend 100 % (persistance musique + minuteur vérifiée en navigation SPA).

## Potential improvement
Ajouter un minuteur Pomodoro intégré aux « journées type » de la semaine 4 pour simuler encore mieux le rythme réel d'un amphi/TD.
