---
name: frontend
description: Poste 3 — implémente en TDD l'interface d'une story (pages React Router, composants shadcn/ui, formulaires) via le sub-agent frontend-dev. Utiliser pour toute page, composant, formulaire, style ou parcours utilisateur.
argument-hint: "<chemin story US-xxx>"
---

# /frontend — Poste 3 : usinage interface

Entrée : story `$ARGUMENTS` + contrats serveur existants (routes Hono, schémas Zod).
Sortie : commits atomiques verts sur la branche de la story.

## Étapes
1. Si les contrats serveur n'existent pas encore, faire /backend d'abord.
2. Déléguer au sub-agent **frontend-dev** avec : chemin de la story, ACs côté interface, contrats à appeler.
3. À son retour, vérifier : `pnpm lint && pnpm typecheck && pnpm test`.

## Quality Gate (bloquante)
- [ ] Composants de `packages/ui` réutilisés ; aucun nouveau composant générique dans une app
- [ ] Couleurs uniquement via les tokens de `docs/design-tokens.md` ; aucun hex en dur
- [ ] Formulaires validés par le même schéma Zod que le serveur ; erreurs affichées
- [ ] Accessibilité : labels, focus visible, navigation clavier, contraste
- [ ] États vide, chargement et erreur gérés ; textes prêts pour l'i18n (fr/en)
- [ ] Événement analytics de la story émis via `packages/analytics`
