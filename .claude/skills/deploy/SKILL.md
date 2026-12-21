---
name: deploy
description: Poste 6 — expédition : promeut une version de Worker validée par /package sur staging puis production via GitHub Actions, avec validation humaine obligatoire avant la production, smoke tests et rollback. Utiliser quand l'utilisateur veut déployer, livrer, mettre en prod ou revenir en arrière.
argument-hint: "staging | production | rollback <sha>"
disable-model-invocation: true
---

# /deploy — Poste 6 : expédition

Entrée : version `<app>:<sha>` validée par /package. Sortie : version servie + smoke tests verts, ou rollback effectué.
Jamais `wrangler deploy`, `versions deploy` ou `secret` en local : tout passe par `.github/workflows/deploy.yml` (bloqué par guard-bash).

## Étapes
1. Pas de rapport /package vert pour ce SHA dans la session : lancer /package d'abord.
2. `gh workflow run deploy.yml -f target=$ARGUMENTS -f ref=<sha>` (demande confirmation).
3. Production : le workflow attend l'approbation humaine (environnement GitHub `production` sur dépôt public ; sur dépôt privé, seul le propriétaire déclenche ce workflow manuel).
4. `gh run watch <id>` puis résumer : SHA servi, durée, résultat des smoke tests.
5. Smoke tests rouges : le workflow revient à la version précédente ; sinon `gh workflow run deploy.yml -f target=rollback -f ref=<sha précédent>`.
6. Production : ajouter une ligne dans `docs/runbooks/releases.md` (date, SHA, stories livrées).

## Quality Gate (bloquante)
- [ ] Staging vert avant production ; validation humaine tracée dans le run
- [ ] Secrets staging et production distincts (environnements wrangler, branches et rôles Neon séparés)
- [ ] `/api/health` 200, en-têtes CSP/HSTS présents, un flux critique E2E vert contre l'environnement cible
- [ ] Version précédente notée pour un rollback en < 5 min
