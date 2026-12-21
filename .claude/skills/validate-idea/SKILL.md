---
name: validate-idea
description: Poste 1 — transforme une idée brute en PRD.md orienté revenu avec kill criteria à 6 semaines et décision GO/NO-GO. Utiliser quand l'utilisateur propose une idée d'application, un nouveau produit ou demande si une idée vaut le coup.
argument-hint: "<idée en une phrase>"
---

# /validate-idea — Poste 1 : réception de commande

Entrée : idée brute `$ARGUMENTS` (persona, problème payant, hypothèse de prix si connus).
Sortie : `apps/<slug>/product/PRD.md` au statut `VALIDÉ` ou `REJETÉ`. Aucun code.

## Étapes
1. S'il manque persona, problème payant ou prix : poser au plus 5 questions en une fois, avec une valeur par défaut proposée pour chacune.
2. Choisir `<slug>` en kebab-case court. Créer uniquement `apps/<slug>/product/PRD.md` depuis le gabarit ci-dessous.
3. Noter la grille (0–3 par critère). GO si total ≥ 10 sur 18 et aucun 0.
4. Écrire `Statut: VALIDÉ` ou `Statut: REJETÉ` + raison en une ligne. Ne jamais passer au Poste 2 sans accord explicite de l'utilisateur.

## Gabarit PRD.md
```
# PRD — <Nom>
Statut: BROUILLON | VALIDÉ | REJETÉ        Date: AAAA-MM-JJ
## Problème payant      (qui perd quoi aujourd'hui, en € ou en heures)
## Persona              (rôle, taille d'entreprise, où le trouver)
## Alternatives actuelles et leur prix
## Proposition de valeur (une phrase)
## Monétisation         (plans, prix/mois, essai, MoR)
## 3 flux critiques     (flow-1, flow-2, flow-3 : déclencheur → résultat)
## Hors périmètre v1
## Métriques            (activation = <action clé>, conversion cible, churn cible)
## Kill criteria S6     (ex. < 3 clients payants ET < 20 activés → arrêt ou pivot)
## Canal d'acquisition des 20 premiers utilisateurs
## Grille               marché | douleur | capacité à payer | accès au canal | faisabilité solo | réutilisation template
```

## Quality Gate (bloquante)
- [ ] Problème chiffré, prix fixé, 3 flux critiques nommés, kill criteria datés
- [ ] Grille ≥ 10 sur 18, aucun critère à 0
- [ ] Accord explicite de l'utilisateur pour passer à /write-spec
