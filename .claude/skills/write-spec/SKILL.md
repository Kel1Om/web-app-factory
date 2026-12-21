---
name: write-spec
description: Poste 1 — découpe un PRD validé en user stories testables (Given/When/Then) avec Definition of Done. Utiliser après /validate-idea, ou quand l'utilisateur demande des stories, un backlog ou des critères d'acceptation.
argument-hint: "<slug-app>"
---

# /write-spec — Poste 1 : user stories

Entrée : `apps/$ARGUMENTS/product/PRD.md` avec `Statut: VALIDÉ`. Sinon : s'arrêter et le dire.
Sortie : `apps/$ARGUMENTS/product/stories/US-xxx-<slug>.md`. Aucun code.

## Règles
- Backlog Lean : 15 stories maximum à la fois, ordonnées par valeur pour atteindre le 1er paiement.
- Chaque story est INVEST et tient en ≤ 1 jour ; sinon la découper.
- Les 3 flux critiques du PRD sont couverts en premier et marqués `Flux: flow-N`.
- Ce que le Golden Template fournit déjà (auth, billing, emails, SEO, légal) n'est pas une story : écrire seulement la configuration nécessaire.

## Gabarit story
```
# US-001 — <titre>
Statut: PRÊTE | EN COURS | FAITE        Flux: flow-1 | aucun        Taille: S | M
En tant que <persona>, je veux <action>, afin de <bénéfice mesurable>.
## Critères d'acceptation
- [ ] AC1 — Given <contexte> When <action> Then <résultat observable>
## Hors périmètre
## Événement analytics   (nom + propriétés, ou « aucun »)
## Notes techniques      (packages/ réutilisés, données touchées)
## Journal               (rempli par /checkpoint)
```

## Quality Gate (bloquante)
- [ ] Chaque AC est vérifiable par un test automatisé (pas de « rapide », « simple », « intuitif »)
- [ ] Chaque flux critique a au moins une story
- [ ] ≤ 15 stories, toutes de taille S ou M
