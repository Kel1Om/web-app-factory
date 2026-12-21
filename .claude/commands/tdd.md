---
description: Exécute un cycle TDD strict RED → GREEN → REFACTOR → commit sur un critère d'acceptation.
argument-hint: "<story US-xxx> <AC à traiter>"
---
Traite UN critère d'acceptation : $ARGUMENTS

1. RED : écris le test, exécute-le (`pnpm test -- <fichier>`), montre l'échec et sa raison. Un test qui passe déjà n'est pas RED : arrête-toi et signale-le.
2. GREEN : écris le code minimal pour le faire passer. Exécute, montre le succès.
3. REFACTOR : supprime la duplication sans changer le comportement ; tests toujours verts.
4. Vérifie `pnpm lint && pnpm typecheck`, puis `git add` des fichiers concernés et `git commit -m "<type>(<scope>): <AC>"`.

Rapport en 3 lignes : test ajouté, fichier de production modifié, SHA du commit.
