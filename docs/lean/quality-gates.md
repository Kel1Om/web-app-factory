# Matrice des 7 postes et Quality Gates

Règle : un poste ne tire du travail que si le poste suivant a de la capacité (WIP global ≤ 2 stories).
Une gate rouge arrête la ligne : on corrige le défaut à son poste d'origine, jamais plus loin.
Légende des contrôles : **H** = hook Claude Code (local), **CI** = GitHub Actions (bloquant via protection de branche), **S** = Quality Gate du skill (vérifiée par Claude), **G** = environnement GitHub (approbation humaine).

| Poste | Entrée | Sortie | Contrôles bloquants | Temps de cycle cible | WIP | Critère de passage |
|---|---|---|---|---|---|---|
| **1. Exigences** `/validate-idea` `/write-spec` | Idée brute, persona, hypothèse de prix | `PRD.md` VALIDÉ, ≤ 15 stories PRÊTE, kill criteria S6 | **S** grille ≥ 10/18 sans 0 ; **S** chaque AC testable ; **CI** `check-gates` : code dans `apps/<x>/src` refusé sans PRD VALIDÉ | Idée → PRD ≤ 2 j ; PRD → stories ≤ 1 j | 1 idée | Accord explicite de l'opérateur |
| **2. Architecture** `/architecture` `/new-app` | PRD VALIDÉ + stories + Golden Template | `docs/architecture.md`, contrats Zod, schéma Drizzle, ADR | **S** `org_id` + index sur toute table métier ; **CI** `drizzle-kit check` ; **CI** `check-gates` : dépendance ajoutée → ADR ou justification dans la PR | ≤ ½ j par app, ADR ≤ 1 h | 1 | Chaque story a modules, contrats et tables identifiés |
| **3. Usinage** `/plan-story` `/tdd` `/backend` `/frontend` | Story PRÊTE + architecture | Commits atomiques verts sur `us-xxx-slug` | **H** guard-bash, format-lint (Biome), typecheck-gate ; **S** test avant code (ordre des commits) ; **CI** lint + typecheck + unitaires | Story S ≤ 1 j, M ≤ 2 j | ≤ 2 stories | `pnpm lint && pnpm typecheck && pnpm test` verts |
| **4. Contrôle qualité** `/qa` `/pr-review` | Branche de story commitée | PR verte, matrice AC → test | **CI** intégration (Postgres en service) ; **CI** Playwright des flux critiques ; **S** 100 % des AC tracés ; **S** 0 test instable ; **CI** PR < 600 lignes (avertissement) | CI ≤ 10 min ; revue < 24 h | ≤ 2 PR ouvertes | Tous les checks requis verts + `/pr-review` PRÊTE |
| **5. Assemblage** `/package` | Commit `main` vert | Version de Worker taguée `<sha>` + rapport de scan | **H** pre-commit Gitleaks ; **CI** Gitleaks (0 secret), Semgrep CE OWASP (0 bloquant), Trivy et OSV-Scanner (0 CRITIQUE) ; **CI** test des en-têtes de sécurité ; **S** bundle < 80 % de la limite Free | Build + scans ≤ 5 min (dans la CI) | — | Image publiée et scans verts |
| **6. Expédition** `/deploy` | Image validée + secrets des GitHub Environments | Version en ligne en staging puis production | **CI** smoke tests (`/api/health`, en-têtes CSP/HSTS, 1 flux E2E) avec rollback automatique ; **G** validation humaine obligatoire avant production ; secrets staging/prod séparés | Staging → prod ≤ 30 min ; rollback < 5 min | 1 déploiement à la fois | Smoke tests verts en production |
| **7. Après-vente** `/postmortem` `/finops` | Trafic, logs, Sentry, uptime, analytics, factures | Alertes, post-mortems, tests de régression, rapport FinOps | **S** test de régression rouge avant correctif ; **CI** `check-gates` : issue `incident` fermée seulement si une PR liée ajoute un test ; **S** action préventive commitée | Prise en charge S1 < 15 min ; MTTR ≤ 1 h ; post-mortem ≤ 48 h | — | Action préventive en place (boucle vers le Poste 3) |

## Métriques de flux (relevées par /finops chaque mois)

| Métrique | Source | Cible | Alerte |
|---|---|---|---|
| Lead time story (PRÊTE → en production) | dates de la story + `gh pr list` | ≤ 3 j | > 7 j |
| Durée de la CI | `gh run list --json` | ≤ 10 min | > 12 min |
| Fréquence de déploiement | runs `deploy.yml` production | ≥ 1 par jour ouvré actif | < 1 par semaine |
| Taux d'échec des changements | rollbacks / déploiements | ≤ 15 % | > 25 % |
| MTTR | post-mortems | ≤ 1 h | > 4 h |
| WIP | statuts EN COURS (hook session-context) | ≤ 2 | > 2 |
| Stories bloquées > 2 j | journal des stories | 0 | ≥ 1 |

## Protection de branche `main` (à configurer après connexion GitHub, Phase 4)
- Checks requis (noms des jobs) : `verify` (lint, typecheck, test, build, check-gates — e2e ajouté avec Playwright), `gitleaks`, `semgrep`, `trivy`, `osv-scanner`. Aucun `paths-ignore` sur ces workflows (sinon une PR docs seule resterait en attente).
- PR obligatoire, historique linéaire (squash), push forcé et suppression interdits.
- Production : dépôt public → environnement GitHub `production` avec approbation requise ; dépôt privé (offre gratuite, sans environnements protégés) → workflow manuel déclenché par le seul propriétaire.
- `check-gates` = `node tooling/scripts/check-gates.mjs [--base origin/main]`, même commande en local et en CI : G1 story avant code, G2 WIP ≤ 2, G3 migrations immuables, G4 aucun fichier de secrets suivi, G5 dépendances justifiées dans la PR (bloquant en PR), G6 taille de PR (avertissement). La règle « issue incident fermée seulement avec un test » reste un contrôle manuel du Poste 7.
