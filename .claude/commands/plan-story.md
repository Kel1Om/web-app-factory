---
description: Planifie une story (fichiers touchés, tests à écrire, risques) sans écrire de code.
argument-hint: "<chemin story US-xxx>"
---
Lis la story $ARGUMENTS, sa section dans docs/architecture.md et le code qu'elle touche.
Plus de 5 fichiers à explorer : délègue la lecture au sub-agent Explore.

Produis un plan de 30 lignes maximum :
1. Fichiers à créer ou modifier (chemin + une ligne de raison), en réutilisant packages/ d'abord.
2. Tests à écrire, dans l'ordre TDD, un par critère d'acceptation (étage : unit / intégration / E2E).
3. Migration de base de données : oui/non, tables touchées.
4. Risques (sécurité, données, multi-tenant) et ce qui reste hors périmètre.
5. Sub-agents à utiliser (backend-dev, frontend-dev, qa-engineer, security-auditor).

N'écris aucun code. Termine par : « GO pour /tdd ? »
