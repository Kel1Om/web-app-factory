# Protocole de durabilité et de maintenance

Objectif : qu'une personne seule maintienne 3 apps pendant plusieurs années, sans abandon technique à 6 mois.
Budget temps de maintenance : **20 % de la capacité** (≈ 2 à 3 h par semaine à 10–15 h/semaine).

## 1. Rituels
| Cadence | Durée | Action | Sortie |
|---|---|---|---|
| Chaque session | 1 min | Lire la ligne du hook session-context (branche, WIP) | WIP ≤ 2 |
| Chaque fin de story | 2 min | `/checkpoint` puis `/clear` | Journal de story à jour |
| Hebdomadaire (lundi) | 30 min | Fusionner les PR Dependabot vertes ; trier les issues `bug`/`debt` ; vérifier le test de restauration (`backup-check.yml`) | 0 PR Dependabot > 7 j |
| Mensuelle (1er jour ouvré) | 1 h | `/finops` ; PR Dependabot majeures ; revue des alertes Sentry ignorées | `docs/finops/AAAA-MM.md` |
| Trimestrielle | ½ j | Revue de santé de l'usine (section 6) ; décision kill/continue par app | Lignes de décision dans le PRD de chaque app |

## 2. Dette technique
- Registre unique : issues GitHub avec le label `debt`, chacune avec **coût d'intérêt** (temps perdu par mois) et **coût de remboursement** (heures).
- Création : toute dette volontaire laisse un commentaire `shortcut: <limite>, <quand corriger>` dans le code ET une issue `debt`.
- Remboursement : d'abord les issues dont le coût d'intérêt dépasse le coût de remboursement en moins de 3 mois.
- Plafond : > 10 issues `debt` ouvertes → la story suivante est une story de dette.
- Interdit de « réécrire » : on rembourse par petites PR, chacune verte et déployable.

## 3. Dépendances et sécurité
- Dependabot (`.github/dependabot.yml`, gratuit aussi en dépôt privé) : une PR groupée par semaine pour les correctifs et mineures, fusionnée si la CI est verte ; majeures en PR séparées, revues à la main. Alertes de sécurité Dependabot activées.
- Délais de correction des vulnérabilités : CRITIQUE ≤ 48 h, HAUTE ≤ 7 j, MOYENNE à la revue mensuelle.
- Image du Dev Container et Node LTS : mise à jour mensuelle ; changement de LTS dans les 3 mois suivant sa sortie.
- Plateforme : aucun serveur à patcher (Cloudflare Workers, Neon) ; `compatibility_date` de wrangler.jsonc avancée chaque mois après CI verte.
- Sauvegardes : restauration à un instant donné de Neon + dump hebdomadaire chiffré conservé comme artefact GitHub Actions (90 jours), restauré par le même workflow dans un Postgres jetable. Un test rouge est traité comme un incident S2.

## 4. Évolution du Golden Template (`packages/`)
- Les apps consomment `packages/` en workspace : une amélioration profite à toutes les apps à la fusion.
- Une modification cassante de `packages/` met à jour **toutes** les apps dans la même PR (la CI teste toutes les apps touchées).
- Remontée : un code écrit dans une app ne monte dans `packages/` que lorsqu'une 2ᵉ app en a besoin, et toujours avec ses tests.
- Toute leçon d'un post-mortem qui concerne plus d'une app devient un test, une règle de lint, un hook ou un skill (voir `/postmortem`).
- `apps/_skeleton` est construit et testé à chaque CI : le template reste toujours démarrable.

## 5. Contrôle budgétaire continu (cloud + IA)
- Plafond : infrastructure à 0 €/mois (ADR-0001). Tout service payant exige un ADR et un MRR qui le finance.
- Aucune carte bancaire enregistrée chez les fournisseurs d'infrastructure : un quota dépassé limite le service au lieu de facturer. Quotas Cloudflare, Neon et Sentry relevés par /finops (alerte à 80 %).
- IA : dépense suivie chaque mois par `/finops`. Répartition des modèles et plafonds : ADR-0007.
- Ratio cible : IA ≤ 30 % du MRR une fois le produit lancé (seuils dans `/finops`).
- Suppression des fonctionnalités : une fonctionnalité utilisée par < 5 % des utilisateurs actifs pendant 60 jours est retirée (moins de code, de tests et de tokens à maintenir).

## 6. Revue de santé trimestrielle (checklist)
- [ ] CI ≤ 10 min, 0 test instable, `apps/_skeleton` vert
- [ ] 0 vulnérabilité CRITIQUE/HAUTE ouverte ; 0 PR Dependabot > 30 j
- [ ] Restauration de sauvegarde testée et chronométrée (< 1 h)
- [ ] `AGENTS.md` < 100 lignes et à jour ; skills sans instruction obsolète
- [ ] Docs vivantes alignées (`/docs-sync` sur les 3 derniers mois)
- [ ] Chaque app : kill criteria réévalués, décision écrite (continuer, pivoter, arrêter)
- [ ] Une app arrêtée est archivée : déploiement retiré, base exportée, code conservé, coûts à 0
