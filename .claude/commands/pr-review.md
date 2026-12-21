---
description: Revue de la branche courante contre la Definition of Done et les règles de AGENTS.md, avant ouverture ou fusion de la PR.
allowed-tools: Bash(git diff:*), Bash(git log:*), Read, Grep, Glob
---
Fichiers modifiés : !`git diff main...HEAD --stat`
Commits : !`git log main..HEAD --oneline`

Relis le diff (`git diff main...HEAD`) et vérifie :
1. Les 12 règles de production de AGENTS.md et la Definition of Done.
2. Chaque critère d'acceptation de la story a un test ; l'ordre des commits montre le test avant le code.
3. Taille : PR > 600 lignes → proposer un découpage.
4. Code mort, duplication, abstraction non demandée, dépendance ajoutée sans justification.
5. Auth, billing, webhooks, permissions ou données personnelles touchés → lance le sub-agent security-auditor.

Rapport : tableau Bloquant / À corriger / Suggestion | fichier:ligne | problème. Puis verdict : PRÊTE ou NON PRÊTE.
