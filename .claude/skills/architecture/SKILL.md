---
name: architecture
description: Poste 2 — produit l'architecture d'une app (modules, contrats, schéma de données) et les ADR, en réutilisant le Golden Template. Utiliser après /write-spec, ou quand une décision technique, un nouveau module, une dépendance ou un changement de modèle de données est en jeu.
argument-hint: "<slug-app> | <décision à trancher>"
---

# /architecture — Poste 2 : conception de la gamme

Entrée : PRD `VALIDÉ` + stories `PRÊTE` de `apps/<slug>/product/`, `packages/`, `docs/architecture.md`.
Sortie : section `## <slug>` de `docs/architecture.md` + `docs/adr/NNNN-<titre>.md` si une décision est prise.

## Étapes
1. Lister ce que chaque story réutilise dans `packages/`. Tout ce qui existe est réutilisé tel quel.
2. Pour le reste, définir des modules verticaux `src/features/<domaine>/` (ui, routes, service, repo).
3. Contrats : routes Hono (méthode, chemin) + schéma Zod d'entrée et de sortie.
4. Modèle de données : tables Drizzle (colonnes, index, clés étrangères, `org_id` pour l'isolation multi-tenant).
5. Écrire un ADR seulement pour une décision difficile à défaire (dépendance, stockage, fournisseur, sécurité).

## Gabarit ADR (≤ 25 lignes)
```
# ADR-NNNN — <titre>
Statut: PROPOSÉ | ACCEPTÉ | REMPLACÉ par ADR-XXXX     Date: AAAA-MM-JJ
## Contexte    ## Décision    ## Alternatives écartées (coût €, effort, risque)    ## Conséquences
```

## Interdits
Service payant ou non commercial, microservices, GraphQL, Redis, Kubernetes, nouveau package pour une seule app, abstraction « pour plus tard ».

## Quality Gate (bloquante)
- [ ] Chaque story a ses modules, contrats et tables identifiés
- [ ] Toute table métier porte `org_id` + index ; aucune donnée d'un tenant accessible par un autre
- [ ] Coût mensuel ajouté estimé (0 € attendu) ; ADR rédigé si dépendance ou fournisseur nouveau
