# Feuille de route J1 → J30 : bâtir l'usine et lancer l'app pilote (infrastructure à 0 €)

Rythme : 10–15 h/semaine ⇒ « J » = une session de 2 à 3 h. Une ligne = une session Claude Code **dans le Dev Container**, terminée par `/checkpoint` puis `/clear`.
👤 = étape que vous faites vous-même (compte, vérification d'identité, saisie de secret, approbation) : l'agent ne la fait pas.
Aucune carte bancaire n'est demandée par les services utilisés (ADR-0001).

## Semaine 1 — Socle sécurisé de l'usine (J1–J7)

| J | Fichiers créés / modifiés | Commande | Vérification |
|---|---|---|---|
| 1 | 👤 Docker Desktop, VS Code + Dev Containers, gh. `git init -b main`, `git update-index --chmod=+x .githooks/pre-commit`, 1ᵉʳ commit du kit. 👤 Ouvrir dans le Dev Container, `/login`, `gh auth login`, dépôt public `web-app-factory` | `Initialise le monorepo selon AGENTS.md : package.json racine (scripts lint/typecheck/test/build via turbo), pnpm-workspace.yaml, turbo.json, biome.json, packages/config. Rien d'autre.` | Les 5 vérifications de `docs/runbooks/agent-sandbox.md` ; `node --test .claude/hooks/hooks.test.cjs` 5/5 ; `pnpm lint && pnpm typecheck` verts |
| 2 | `infra/docker-compose.yml` (postgres:18 pour les tests), `packages/core` (env Zod, logger JSON sans secrets, Result), `.env.example` | `/plan-story` puis `/tdd` : « packages/core : env validé par Zod, échec au démarrage si une variable manque ; le logger masque les champs sensibles » | `pnpm test` vert ; un champ `password`/`token` loggé apparaît masqué |
| 3 | `.github/workflows/ci.yml`, `security.yml` (Gitleaks, Semgrep CE OWASP, Trivy fs, OSV-Scanner), `tooling/scripts/check-gates.mjs`, `.github/pull_request_template.md` | `Écris ci.yml (lint, typecheck, test avec Postgres en service, build, turbo --affected) et security.yml avec ces 4 scanners en mode bloquant, puis check-gates.mjs selon docs/lean/quality-gates.md, avec ses tests.` 👤 Valider les fenêtres de modification de `.github/` ; activer la protection de `main` et les alertes Dependabot | PR de test verte en < 10 min ; un faux secret dans une PR → Gitleaks rouge ; une injection SQL volontaire → Semgrep rouge |
| 4 | `packages/security` (en-têtes CSP/HSTS, CORS strict, rate limit), `packages/db` (schéma socle, migrations, rôles staging/prod) | `/backend` : « middleware Hono de sécurité + schéma socle users/orgs/memberships/subscriptions/audit_log » puis `security-auditor` | Test : chaque réponse porte CSP, HSTS, `X-Content-Type-Options` ; 101ᵉ requête/min → 429 ; requête d'une autre org → 404 |
| 5 | `packages/auth` (Better Auth, OAuth GitHub + Google, organisations). 👤 Créer les applications OAuth (dev) | `/backend` puis `/frontend` : « connexion OAuth, création d'organisation, déconnexion » | Intégration Postgres verte ; cookie de session `HttpOnly`, `Secure`, `SameSite=Lax` |
| 6 | `packages/ui` (shadcn/ui + tokens de la palette), `apps/_skeleton` (landing pré-rendue, connexion, tableau de bord SPA) | `/frontend` : « apps/_skeleton : landing pré-rendue + espace connecté SPA avec packages/ui » | `pnpm --filter _skeleton dev` (wrangler dev) : parcours complet à la main ; E2E `flow-1-signin.spec.ts` vert ; aucun hex en dur |
| 7 | `packages/billing` (BillingProvider, adaptateur Polar sandbox, webhooks signés et idempotents). 👤 Compte Polar + démarrer la vérification vendeur (plusieurs jours possibles) | `/backend` : « checkout + webhook abonnement idempotent + can(org, feature) » puis `security-auditor` | Webhook non signé → 401 ; rejoué 2 fois → 1 seule ligne ; audit sans Critique/Haute |

## Semaine 2 — Template complet et chaîne de livraison à 0 € (J8–J14)

| J | Fichiers créés / modifiés | Commande | Vérification |
|---|---|---|---|
| 8 | `packages/analytics` (table events + Cloudflare Web Analytics), `packages/seo`, `packages/legal`, `packages/observability` (`@sentry/cloudflare`, `/api/health`), `packages/jobs` (Cron Triggers + outbox) | `/backend` puis `/frontend` : « brancher analytics, SEO, légal, observabilité et cron outbox sur _skeleton » | `/api/health` 200 ; `sitemap.xml` servi ; événement `signin` en base ; erreur volontaire visible dans Sentry |
| 9 | 👤 Comptes Cloudflare et Neon (sans carte) ; projet Neon avec branches `staging` et `production`, rôles distincts. `apps/_skeleton/wrangler.jsonc` (environnements staging/production, noms de secrets seulement) | `Écris wrangler.jsonc avec environnements séparés et le job CI qui fait wrangler versions upload --tag <sha>.` | `/package _skeleton` : version taguée par SHA visible ; bundle < 80 % de la limite Free |
| 10 | `.github/workflows/deploy.yml` (staging → smoke → validation humaine → production, rollback auto), `.github/workflows/secrets.yml` (pousse les secrets GitHub vers wrangler). 👤 Saisir les secrets dans GitHub (staging et production séparés) | `/deploy staging` après écriture des workflows | Staging servi sur `*.workers.dev` en HTTPS ; smoke tests verts |
| 11 | Production + `backup-check.yml` (dump hebdomadaire chiffré en artefact, restauration dans un Postgres jetable) | `/deploy production` 👤 approuver | Rollback chronométré < 5 min ; restauration verte ; en-têtes vérifiés par un scanner externe gratuit (ex. securityheaders) |
| 12 | `tooling/scripts/new-app.mjs`, `tooling/scripts/finops-report.mjs` (avec tests) | `/tdd` sur chacun des deux scripts | `/new-app demo` : app déployable en < 30 min de configuration ; `demo` supprimée ensuite |
| 13 | 👤 Moniteur de disponibilité (UptimeRobot si usage commercial autorisé, sinon workflow planifié) ; alertes Sentry. `docs/runbooks/{deploy,rollback,restore-db,rotate-secrets}.md` | « rédige les 4 runbooks à partir des workflows réels » puis `/docs-sync` | 1ʳᵉ PR Dependabot ouverte ; Worker staging désactivé volontairement → alerte reçue |
| 14 | Rétro, skills ajustés si besoin | `/pr-review` sur la semaine ; « liste ce qui a ralenti la ligne et propose au plus 3 changements de skills ou hooks » | **Usine validée** : _skeleton en prod, connexion → org → paiement sandbox → événement `subscribed` ; CI < 10 min ; 0 € facturé |

## Semaine 3 — App pilote : valider puis construire (J15–J21)

| J | Fichiers créés / modifiés | Commande | Vérification |
|---|---|---|---|
| 15 | `apps/<pilote>/product/PRD.md` | `/validate-idea <votre idée en une phrase>` | PRD VALIDÉ, grille ≥ 10/18, kill criteria datés (S6 = J15 + 42 j). NO-GO → nouvelle idée, pas de code |
| 16 | Stories, section `docs/architecture.md`, `apps/<pilote>/` | `/write-spec <pilote>` → `/architecture <pilote>` → `/new-app <pilote>` → `/package` → `/deploy production` (landing + tarifs) | Landing en ligne sur `*.workers.dev` avec prix ; 👤 20 prospects contactés via le canal du PRD |
| 17–18 | Flux critique 1 | Pour chaque story : `/plan-story` → `/backend` → `/frontend` → `/qa` → `/pr-review` → fusion | E2E `flow-1` vert ; story FAITE ; lead time ≤ 3 j |
| 19–20 | Flux critique 2 | Même chaîne | E2E `flow-2` vert ; `/deploy staging` vert |
| 21 | Flux critique 3 + rétro | Même chaîne ; `/checkpoint` | E2E `flow-3` vert ; WIP jamais > 2 |

## Semaine 4 — Lancement et boucle de retour (J22–J30)

| J | Fichiers créés / modifiés | Commande | Vérification |
|---|---|---|---|
| 22 | Plans et prix réels. 👤 Vérification Polar terminée ; clés live dans les secrets `production` | `/backend` : « bascule des plans en mode live, derrière une variable d'environnement » | Paiement réel de 1 € remboursé de bout en bout ; webhook reçu une seule fois |
| 23 | Pages légales finales, export et suppression des données (RGPD). 👤 Relecture juridique | `/frontend` + `/qa` sur la story RGPD | Export JSON téléchargeable ; suppression testée en E2E |
| 24 | Rapport d'audit | `security-auditor` sur toute l'app pilote + `/package` | 0 Critique/Haute ; 4 scanners verts |
| 25 | `docs/runbooks/releases.md` | `/deploy production` 👤 approuver | **Lancement** : flux 1–3 verts en prod ; événements analytics reçus |
| 26–29 | Correctifs tirés par les retours | `/postmortem` pour chaque bug ; `/tdd` ; `/deploy` quotidien | Chaque bug a son test de régression ; taux d'échec ≤ 15 % |
| 30 | `docs/finops/AAAA-MM.md`, rétro de l'usine | `/finops` ; « compare les métriques de docs/lean/quality-gates.md aux cibles et propose au plus 3 améliorations » | Infrastructure 0 € ; quotas < 80 % ; lecture intermédiaire des kill criteria |

## Premier revenu → première dépense (règle)
Le premier paiement finance un domaine (~10 €/an) : domaine personnalisé, puis emails transactionnels (Resend Free) et magic link. Décision tracée par ADR.

## Définition de « terminé » à J30
- [ ] Usine : `/new-app` produit une app déployable en < 30 min ; CI < 10 min ; sauvegarde restaurée chaque semaine ; 0 € d'infrastructure
- [ ] Agent isolé (Dev Container) et vérifications de `agent-sandbox.md` passées
- [ ] App pilote en production, payante, flux 1–3 couverts en E2E
- [ ] Premier rapport FinOps et métriques DORA relevées
- [ ] Au moins une boucle Poste 7 → Poste 3 complète (bug → test → correctif → règle)
