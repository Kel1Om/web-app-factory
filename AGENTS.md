# web-app-factory — mémoire racine (portable : Claude Code, Codex, Cursor, Copilot…)
<!-- < 100 lignes. Statique en haut (cache de prompt), dynamique en bas. Jamais de logs ici. -->

## Identité
Usine logicielle Lean : monorepo open-core qui produit des Micro-SaaS B2B rentables.
Mainteneur solo. Ordre de priorité : sécurité > revenu > simplicité > maintenabilité > élégance.
Infrastructure à 0 €/mois (ADR-0001). Répondre en français ; code, fichiers et commits en anglais.

## Stack (docs/adr/0001-stack-zero-euro.md)
- TypeScript strict, Node 24 LTS, pnpm workspaces + Turborepo, Vite
- Cloudflare Workers (Free) : API Hono + front React Router (SPA, pages marketing pré-rendues)
- Neon Postgres (Free) + Drizzle (driver HTTP), Better Auth (OAuth GitHub/Google), Zod
- Tailwind + shadcn/ui, Cron Triggers + table outbox, Cloudflare Web Analytics + table events
- Biome, Vitest, Playwright · Paiement : BillingProvider (packages/billing), adaptateur Polar
- Sécurité CI : Gitleaks, Semgrep CE, Trivy, OSV-Scanner, Dependabot

## Carte du dépôt
- apps/<app>/product/   PRD.md, stories/US-xxx.md, metrics.md
- apps/<app>/src/features/<domaine>/   ui/ routes.ts service.ts repo.ts *.test.ts
- apps/<app>/wrangler.jsonc   environnements staging et production séparés
- apps/<app>/e2e/       flux critiques Playwright (flow-1..3)
- packages/             Golden Template : core db auth billing jobs ui seo analytics observability security legal config
- docs/                 adr/, lean/, runbooks/, postmortems/, finops/, design-tokens.md

## Commandes
- pnpm install · pnpm --filter <app> dev (wrangler dev en local)
- pnpm lint · pnpm typecheck · pnpm test            (Turborepo, cache)
- pnpm --filter <app> test:e2e · pnpm --filter <app> build
- pnpm --filter <app> db:generate · db:migrate
- docker compose -f infra/docker-compose.yml up -d  (Postgres local pour les tests)
- Déploiement et secrets : UNIQUEMENT via GitHub Actions. Jamais wrangler deploy/secret en local.

## Règles de production (non négociables)
1. Pas de code sans story au statut PRÊTE, issue d'un PRD au statut VALIDÉ.
2. TDD : test rouge → code minimal vert → refactor. Un commit atomique par cycle vert.
3. Trunk-based : branche courte us-xxx-slug, PR < 600 lignes, fusion < 24 h.
4. WIP ≤ 2 stories EN COURS. Finir avant de commencer.
5. Bug en prod = test de régression rouge AVANT le correctif.
6. Logique métier dans service.ts ou packages/ ; jamais dans un composant React ni une route.
7. Toute entrée externe validée par Zod : formulaires, webhooks, env, params d'URL.
8. Accès DB uniquement via Drizzle dans repo.ts, toujours filtré par org_id. Migration fusionnée = immuable.
9. Webhooks signés et idempotents (table billing_events). Montants en centimes (entiers).
10. Aucun service payant ni non commercial sans ADR. Toute dépendance justifiée dans la PR.
11. Secrets : jamais lus, écrits ni affichés par l'agent. Seul .env.example est versionné.
12. Toute réponse HTTP passe par le middleware security de packages/security (CSP, CORS, rate limit).

## Économie de tokens
- Une story = une session. /checkpoint puis /clear entre deux stories.
- Lecture large du code → sub-agent Explore. UI, backend, tests → sub-agents dédiés.
- Lire les fichiers par plage. Résumer un log au lieu de le recoller.
- Réponse finale : résultat, ce qui n'est pas vérifié, risque. Rien d'autre.

## Definition of Done
- [ ] Chaque critère d'acceptation couvert par un test (E2E si flux critique)
- [ ] pnpm lint && pnpm typecheck && pnpm test verts en local et en CI (scans sécurité compris)
- [ ] Aucun TODO sans issue ; docs/ à jour si contrat, modèle de données ou ADR change
- [ ] Événement analytics ajouté si la story touche un flux business

## Skills et commandes (.claude/)
- Postes : /validate-idea → /write-spec → /architecture → /backend · /frontend → /qa → /package → /deploy → /postmortem
- Pilier 4 : /finops (revue mensuelle)
- Outils : /new-app, /plan-story, /tdd, /build-fix, /pr-review, /checkpoint, /docs-sync, /ponytail
- Sub-agents : frontend-dev, backend-dev, qa-engineer (sonnet) · security-auditor (opus, lecture seule) · doc-writer (haiku)
- Modèles et coûts IA : docs/adr/0007-modeles-et-couts-ia.md · Feuille de route : docs/lean/roadmap-j1-j30.md
- Interface : couleurs uniquement via les tokens de docs/design-tokens.md (palette 1D356D · 52366F · 86396E · C23E73)
- Sécurité de l'agent : docs/runbooks/agent-sandbox.md (Dev Container obligatoire)

## État courant (dynamique — mis à jour par /checkpoint)
- App pilote : à définir (Phase 4, J15)
- Story active : aucune · Dernière terminée : US-001 packages/core (0bb74db) · Feuille de route : J3 (CI)
- Dernière décision : ADR-0001 stack à 0 €/mois sur Cloudflare Workers + Neon
