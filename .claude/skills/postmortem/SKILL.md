---
name: postmortem
description: Poste 7 — boucle d'amélioration : incident ou bug en production → post-mortem léger → test de régression → correctif → mise à jour des règles, hooks ou skills pour empêcher la récidive. Utiliser après un incident, une alerte Sentry, un bug signalé ou un goulot récurrent.
argument-hint: "<description de l'incident | ID Sentry | issue>"
---

# /postmortem — Poste 7 : service après-vente

Entrée : `$ARGUMENTS` (symptôme, alerte Sentry, issue). Sortie : `docs/postmortems/AAAA-MM-JJ-<slug>.md` + test de régression + action préventive appliquée.

## Étapes
1. Rétablir d'abord : si la prod est dégradée, proposer `/deploy rollback <sha>` avant toute analyse.
2. Rassembler les faits (Sentry MCP, logs, `git log`) sans recoller de longs logs : résumer.
3. 5 pourquoi jusqu'à une cause de processus, pas une personne.
4. `/qa regression <bug>` : test rouge prouvé, puis correctif minimal, puis vert.
5. Action préventive : la moins chère qui empêche la récidive, dans cet ordre — test, règle de lint, hook, règle AGENTS.md, skill.

## Gabarit (≤ 30 lignes)
```
# Post-mortem — <titre>     Date | Durée d'impact | Utilisateurs touchés | Sévérité S1–S3
## Chronologie   ## Cause racine (5 pourquoi)   ## Test de régression (fichier:nom)
## Correctif (SHA)   ## Action préventive (fichier modifié)   ## Coût estimé (€, heures)
```

## Quality Gate (bloquante)
- [ ] Test de régression rouge avant correctif, vert après
- [ ] Une action préventive réellement appliquée et commitée (pas une intention)
- [ ] MTTR et sévérité notés pour les métriques DORA
