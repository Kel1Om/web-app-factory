---
name: new-app
description: Crée une nouvelle application dans apps/ à partir de apps/_skeleton, déjà branchée sur le Golden Template (auth, billing, DB, emails, SEO, analytics, légal). Remplace /init, qui est une commande intégrée de Claude Code.
argument-hint: "<slug-app>"
disable-model-invocation: true
---

# /new-app — démarrer une app depuis le Golden Template

Entrée : `apps/$ARGUMENTS/product/PRD.md` au statut `VALIDÉ`. Sinon : s'arrêter et proposer /validate-idea.
Sortie : `apps/$ARGUMENTS/` complète, qui build et passe les tests.

## Étapes
1. `node tooling/scripts/new-app.mjs $ARGUMENTS` (copie `apps/_skeleton`, renomme, conserve `product/`). Script absent : s'arrêter et le signaler (il est créé en Phase 4).
2. Reporter nom, prix et plans du PRD dans la config de l'app (`src/config.ts`) ; rien d'autre.
3. `pnpm install && pnpm --filter $ARGUMENTS build && pnpm --filter $ARGUMENTS test`.
4. Ajouter l'app à `docs/architecture.md` (section vide) et mettre à jour `## État courant` de AGENTS.md.

## Quality Gate (bloquante)
- [ ] Build et tests verts sans modifier `packages/`
- [ ] Connexion OAuth → organisation → paiement test (sandbox) → événement `subscribed`, en local
- [ ] Aucun secret dans le diff ; `.env.example` complété
