# US-001 — packages/core : environnement validé, logger sans secrets, Result

Statut: TERMINÉE
Source : feuille de route J2 (socle de l'usine, pas d'app pilote)

En tant que mainteneur, je veux qu'une app refuse de démarrer avec une configuration incomplète et que ses logs ne contiennent jamais de secret, afin d'éviter les pannes silencieuses et les fuites.

## Critères d'acceptation
- AC1 — Given un schéma Zod et des variables complètes, When `parseEnv` est appelé, Then il renvoie les valeurs typées (et converties, ex. nombre).
- AC2 — Given une variable obligatoire absente ou invalide, When `parseEnv` est appelé, Then il lève une erreur qui nomme chaque variable fautive et n'affiche aucune valeur.
- AC3 — Given un champ `password`, `token`, `secret`, `authorization`, `cookie` ou `apiKey` (à toute profondeur, casse ignorée), When il est loggé, Then sa valeur apparaît `[REDACTED]` dans une ligne JSON (`level`, `msg`, `time`).
- AC4 — Given `infra/docker-compose.yml`, When il est lancé, Then un Postgres 18 jetable écoute sur `127.0.0.1:5432` sans mot de passe versionné.

## Hors périmètre
Logger vers un service externe (Sentry : J17), niveaux de log configurables, `Result` au-delà de `ok`/`err`.
