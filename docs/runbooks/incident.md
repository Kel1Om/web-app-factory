# Runbook — incident de production (Poste 7)

## Sévérités
| Niveau | Définition | Prise en charge | Objectif de rétablissement |
|---|---|---|---|
| **S1** | App indisponible, paiement cassé, fuite ou perte de données | < 15 min | ≤ 1 h |
| **S2** | Flux critique dégradé pour une partie des utilisateurs | < 4 h | ≤ 24 h |
| **S3** | Bug gênant avec contournement | prochaine journée de travail | prochaine story |

Signaux : alerte de disponibilité (UptimeRobot ou workflow planifié), alerte Sentry (nouveau type d'erreur ou pic), webhook du MoR en échec, signalement client.

## Déroulé
1. **Qualifier** (5 min) : sévérité, app, SHA en production (`gh run list --workflow deploy.yml --limit 1`). Ouvrir une issue avec le label `incident` et `S1`/`S2`/`S3`.
2. **Rétablir avant de comprendre** : si l'incident suit un déploiement, `/deploy rollback <sha précédent>` (< 5 min). Panne Cloudflare ou Neon : vérifier leur page de statut, afficher la page de maintenance statique, puis `docs/runbooks/restore-db.md` si des données sont atteintes.
3. **Communiquer** (S1/S2) : message sur la page de statut ; message aux clients touchés si des données ou des paiements sont concernés.
4. **Corriger** : `/postmortem <issue>` → test de régression rouge → correctif minimal → PR → `/package` → `/deploy`.
5. **Clore** : post-mortem dans `docs/postmortems/` sous 48 h ; l'issue n'est fermée qu'avec la PR du test de régression liée.

## Cas particuliers
- **Secret exposé** : révoquer et régénérer le secret chez le fournisseur EN PREMIER, mettre à jour le secret via le workflow de secrets (jamais en local), redéployer, puis purger l'historique si nécessaire. `docs/runbooks/rotate-secrets.md`.
- **Données personnelles exposées** : évaluer l'obligation de notification à l'autorité de protection des données (72 h sous RGPD) et documenter la décision.
- **Paiement** : ne jamais rejouer un webhook à la main ; utiliser le rejeu du MoR (idempotence garantie par `billing_events`).

## Après chaque incident
Indicateurs à reporter dans le post-mortem : durée d'impact, MTTR, utilisateurs touchés, coût estimé (€, heures). Ils alimentent les métriques DORA de `/finops`.
