---
name: backend
description: Poste 3 — implémente en TDD la partie serveur d'une story (service, repo Drizzle, migration, routes Hono, webhooks) via le sub-agent backend-dev. Utiliser pour toute logique métier, accès base de données, API ou intégration de paiement/email.
argument-hint: "<chemin story US-xxx>"
---

# /backend — Poste 3 : usinage serveur

Entrée : story `$ARGUMENTS` au statut `PRÊTE` ou `EN COURS` + section architecture de l'app.
Sortie : commits atomiques verts sur la branche `us-xxx-slug`.

## Étapes
1. Vérifier WIP ≤ 2 (stories `EN COURS`). Passer la story à `EN COURS`. Créer la branche si absente.
2. Déléguer au sub-agent **backend-dev** avec : chemin de la story, ACs côté serveur, modules et tables prévus.
3. À son retour, vérifier toi-même : `pnpm lint && pnpm typecheck && pnpm test`. Ne jamais croire un rapport sans ce contrôle.
4. Argent, authentification, webhooks ou permissions touchés → lancer aussi **security-auditor** sur le diff.

## Quality Gate (bloquante)
- [ ] Chaque AC serveur a un test écrit AVANT le code (visible dans l'ordre des commits)
- [ ] Tests d'intégration sur Postgres réel (docker compose), pas de mock du repo
- [ ] Migration générée par drizzle-kit generate, réversible ou documentée
- [ ] Lint, typecheck, tests verts ; aucun `any`, `@ts-ignore` ou test désactivé
