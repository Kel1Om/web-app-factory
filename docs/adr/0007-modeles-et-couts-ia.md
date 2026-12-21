# ADR-0007 — Modèles Claude et coûts IA
Statut: PROPOSÉ (à accepter avant J1)     Date: 2026-12-21

## Contexte
Objectif : consommation de tokens basse ET résultats de haute qualité. Prix API de référence (par million de tokens, entrée / sortie) :
Opus 5.5 4 $ / 20 $ (lecture du cache 0,20 $) · Sonnet 5.5 2 $ / 10 $ · Haiku 5.5 0,10 $ / 0,50 $. Prix des abonnements à vérifier au moment de souscrire.

## Décision
| Usage | Modèle | Raison |
|---|---|---|
| Session principale (orchestration, specs, architecture, revue) | Opus 5.5, effort moyen ; effort élevé pour /architecture et le débogage difficile | Les décisions et la vérification font la qualité ; c'est là que l'intelligence paie |
| backend-dev, frontend-dev, qa-engineer | Sonnet 5.5 | Exécution TDD bien cadrée par la story : moitié du prix d'Opus |
| security-auditor | Opus 5.5 | Un défaut de sécurité manqué coûte plus cher que les tokens |
| doc-writer, exploration (sub-agent Explore intégré) | Haiku 5.5 | Lecture et rédaction simples, 40× moins cher qu'Opus |

Abonnement : Claude Pro au démarrage. Passage à Max quand la limite d'usage bloque ≥ 3 fois par semaine OU que le MRR dépasse 300 €/mois. Pas de clé API avant le besoin d'une automatisation en CI ; si clé API, plafond de dépense mensuel fixé dans la Console.

## Règles d'économie (déjà dans le kit)
- Une story = une session ; `/checkpoint` puis `/clear` ; `/compact` au-delà de la moitié du contexte.
- `AGENTS.md` < 100 lignes et stable (cache) ; skills chargés à la demande ; aucun MCP GitHub (CLI `gh`).
- Sorties des hooks tronquées à 40 lignes ; logs résumés, jamais recollés.
- Chaque rapport de sub-agent est vérifié par `pnpm lint && pnpm typecheck && pnpm test` : la qualité ne dépend pas du modèle moins cher.
- Usage noté dans le journal de story (`/usage` sur abonnement, `/cost` sur API), consolidé par `/finops`.

## Alternatives écartées
Tout Opus (qualité marginale, coût ×2 sur l'exécution) ; tout Sonnet (moins bon en architecture et en revue, plus de reprises) ; API seule dès J1 (coût variable non plafonné pendant l'apprentissage).

## Conséquences
Les modèles des sub-agents sont déjà fixés dans `.claude/agents/`. Le modèle et l'effort de la session principale se choisissent dans le sélecteur de l'app. Révision de cet ADR à J30 avec les chiffres de `/finops`.
