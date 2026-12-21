---
description: Sauvegarde l'état de la session (story, décisions, reste à faire) pour pouvoir faire /clear sans rien perdre.
---
1. Dans la section `## Journal` de la story active, ajoute au plus 8 lignes datées : fait, décidé, reste à faire, prochain AC.
2. Mets à jour le statut de la story (PRÊTE / EN COURS / FAITE).
3. Remplace la section `## État courant` de AGENTS.md (3 à 5 lignes, sans historique).
4. Travail non commité : propose un commit `wip(<scope>): checkpoint` ; ne pousse rien.
5. Termine par : « Checkpoint fait. Tu peux lancer /clear. »
