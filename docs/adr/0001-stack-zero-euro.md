# ADR-0001 — Stack à 0 €/mois, sécurisée par défaut
Statut: ACCEPTÉ (remplace la stack VPS + Kamal du cadrage Phase 1)     Date: 2026-12-21

## Contexte
Contrainte : infrastructure à **0 €/mois**, sans carte bancaire exposée, avec des offres gratuites qui **autorisent l'usage commercial**. Interdits : offres gratuites non commerciales (ex. Vercel Hobby) et mise en veille bloquante sans contournement documenté. Le code doit rester portable (autre hébergeur, autre CLI ou modèle IA).

## Décision
| Couche | Choix | Limites de l'offre gratuite (≈, à revérifier) | Contournement / sortie |
|---|---|---|---|
| Hébergement | **Cloudflare Workers (offre Free) + Static Assets** | ≈ 100 000 requêtes/jour, ≈ 10 ms de CPU par requête, taille du Worker ≈ 3 Mo | Pages servies en statique (gratuites, hors CPU) ; le Worker ne sert que l'API. Sortie : Workers Paid (≈ 5 $/mois) ou Docker sur VPS (Hono tourne sur Node) |
| Front | **React + React Router (mode SPA + pages marketing pré-rendues)**, Vite | — | SEO assuré par le pré-rendu des pages publiques |
| API | **Hono** sur le Worker | — | Portable Node, Bun, Deno |
| Base de données | **Neon Postgres (Free)** + Drizzle, driver HTTP serverless | ≈ 0,5 Go par projet ; mise en veille après ≈ 5 min d'inactivité | Réveil ≈ 0,5–1 s au premier appel, accepté et documenté ; pas de « keep-alive » (il consommerait le quota). Branche Neon séparée pour staging |
| Authentification | **Better Auth**, OAuth GitHub + Google uniquement au lancement | — | Pas de mot de passe : pas de hachage coûteux en CPU, pas de fuite de mot de passe possible. Magic link quand un domaine existe |
| Emails | **Aucun au lancement** ; reçus envoyés par le MoR | Resend Free exige un domaine vérifié | Domaine (~10 €/an) acheté **avec le premier revenu**, puis Resend Free (3 000 emails/mois) |
| Domaine | Sous-domaine `<app>.<compte>.workers.dev` | — | Domaine propre après le premier revenu |
| Paiements | **Polar (Merchant of Record)** | Aucun abonnement, commission par transaction | Interface `BillingProvider` : autre MoR sans réécriture |
| Tâches planifiées | **Cron Triggers** + table `outbox` dans Postgres | Quelques crons gratuits par compte | Pas de file d'attente dédiée |
| Analytics | **Cloudflare Web Analytics** (pages) + table `events` (métier) | — | Données métier chez nous, exportables |
| Erreurs / logs | **Workers Logs** + **Sentry Developer (Free)** (`@sentry/cloudflare`) | Quotas mensuels d'événements | Échantillonnage si quota atteint |
| Disponibilité | **UptimeRobot Free** si ses conditions autorisent l'usage commercial (à vérifier), sinon workflow GitHub Actions planifié | — | Le workflow planifié fonctionne sans compte tiers |
| CI / sécurité | **GitHub Actions** + Gitleaks, Semgrep CE, Trivy, OSV-Scanner, **Dependabot** | Illimité sur dépôt public ; 2 000 min/mois sur dépôt privé | CodeQL écarté : payant sur dépôt privé |
| Artefact | **Version de Worker taguée par SHA Git** (`wrangler versions upload --tag <sha>`) | — | Rollback vers la version précédente en une commande, depuis la CI |

Seul coût restant : l'abonnement Claude (budget IA, ADR-0007), hors infrastructure.

## Sécurité par défaut (Golden Template)
En-têtes CSP stricte, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'` ; CORS limité à l'origine de l'app ; requêtes uniquement via Drizzle (paramétrées) ; limitation de débit par IP et par utilisateur sur l'API (liaison Rate Limiting de Workers, disponibilité sur l'offre Free à vérifier au J4) ; secrets staging et production séparés (environnements wrangler + branches Neon + rôles distincts) ; mise en production uniquement après validation humaine.

## Alternatives écartées
Vercel Hobby (usage commercial interdit) ; VPS Hetzner (≈ 10 €/mois) ; Next.js sur Workers (taille de bundle et CPU risqués sur l'offre Free) ; Supabase Free (projet mis en pause après une semaine d'inactivité) ; Turso (SQLite : abandon de l'écosystème Postgres).

## Conséquences
Pas de serveur à patcher ni d'image Docker en production. Docker reste utilisé pour le Dev Container de Claude Code et le Postgres local des tests. Passage à une offre payante décidé par `/finops` quand un quota dépasse 80 % ET que le MRR le finance.
