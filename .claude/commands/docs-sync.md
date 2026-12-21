---
description: Met à jour la documentation vivante touchée par le diff courant (architecture, ADR, runbooks, .env.example).
allowed-tools: Bash(git diff:*), Read, Edit, Grep, Glob
---
Diff à documenter : !`git diff main...HEAD --stat`

Pour chaque changement, mets à jour seulement la section concernée :
- Contrat, module ou table → docs/architecture.md (section de l'app)
- Décision difficile à défaire → nouvel ADR docs/adr/NNNN-*.md
- Déploiement, secret, sauvegarde → docs/runbooks/
- Nouvelle variable d'environnement → .env.example (nom + commentaire, jamais de valeur réelle)

Délègue l'écriture au sub-agent doc-writer (Haiku) en lui passant la liste ci-dessus ; vérifie son rapport.
