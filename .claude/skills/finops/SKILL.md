---
name: finops
description: Pilier 4 — revue FinOps mensuelle : coûts cloud et IA rapportés au MRR et aux stories livrées, alertes sur seuils, 3 actions d'économie maximum. Utiliser en début de mois, ou quand l'utilisateur parle de budget, coûts, factures, tokens ou rentabilité.
argument-hint: "[AAAA-MM]"
disable-model-invocation: true
---

# /finops — contrôle budgétaire mensuel

Entrée : mois `$ARGUMENTS` (par défaut le mois écoulé). Sortie : `docs/finops/AAAA-MM.md` (≤ 40 lignes).

## Étapes
1. `node tooling/scripts/finops-report.mjs <AAAA-MM>` s'il existe (Phase 4). Sinon demander en une fois : consommation des quotas gratuits (tableaux de bord Cloudflare et Neon), domaines, Claude (abonnement ou API), autres services, et MRR du tableau de bord du MoR.
2. Stories livrées : `gh pr list --state merged --search "merged:<AAAA-MM-01>..<AAAA-MM-fin>" --json number --jq length`.
3. Calculer les ratios et comparer aux seuils ci-dessous et au mois précédent.
4. Proposer au plus 3 actions, chacune avec l'économie estimée en €/mois.

## Gabarit
```
# FinOps — AAAA-MM
| Poste | €/mois | Δ M-1 |    (cloud, domaines, IA, services, frais MoR)
| Ratio | Valeur | Cible | Statut |
## Actions (≤ 3, € économisés)
```

## Seuils
| Ratio | Cible | Alerte |
|---|---|---|
| Cloud / MRR (dès M3) | ≤ 10 % | > 25 % |
| IA / MRR (dès M4) | ≤ 30 % | > 60 % |
| IA par story livrée | ≤ 5 $ | > 15 $ |
| Coût total / utilisateur actif | ≤ 0,30 € | > 1 € |
| Infrastructure (ADR-0001) | 0 € | > 0 € sans ADR |
| Quotas des offres gratuites (requêtes, CPU, stockage Neon) | ≤ 60 % | > 80 % |

## Quality Gate
- [ ] Chaque chiffre a sa source (facture, tableau de bord, commande)
- [ ] Toute alerte a une action datée ou une justification écrite
