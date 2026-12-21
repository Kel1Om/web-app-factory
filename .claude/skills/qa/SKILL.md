---
name: qa
description: Poste 4 — contrôle qualité d'une branche : trace chaque critère d'acceptation vers un test, complète la pyramide (unitaire, intégration, E2E Playwright des flux critiques) via le sub-agent qa-engineer. Utiliser avant une PR, après un bug, ou quand l'utilisateur demande des tests.
argument-hint: "<chemin story US-xxx> | regression <description du bug>"
---

# /qa — Poste 4 : contrôle qualité

Entrée : branche de story commitée, ou description d'un bug (`regression ...`).
Sortie : matrice AC → test, tests manquants ajoutés, suite verte.

## Étapes
1. Déléguer au sub-agent **qa-engineer** avec la story (ou le bug).
2. Mode `regression` : le test doit échouer sur le code actuel AVANT tout correctif. Le prouver par la sortie du test.
3. Vérifier toi-même : `pnpm lint && pnpm typecheck && pnpm test` puis `pnpm --filter <app> test:e2e` si un flux critique est touché.
4. Écrire la matrice dans la section `## Journal` de la story.

## Quality Gate (bloquante)
- [ ] 100 % des AC tracés vers au moins un test nommé
- [ ] Flux critique touché → son spec E2E `e2e/flow-N-*.spec.ts` est vert
- [ ] Aucun test instable : relancé 3 fois, 3 fois vert
- [ ] Bug corrigé → test de régression qui échouait avant le correctif
