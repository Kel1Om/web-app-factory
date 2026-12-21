---
name: package
description: Poste 5 — assemblage : vérifie que la CI a construit le bundle Cloudflare Worker de l'app, l'a téléversé comme version taguée par le SHA Git, et que les scans DevSecOps (Gitleaks, Semgrep CE, Trivy, OSV-Scanner) sont propres. Utiliser avant /deploy, ou quand l'utilisateur parle de build, d'artefact ou de scan de vulnérabilités.
argument-hint: "<slug-app> [sha]"
---

# /package — Poste 5 : assemblage et sécurité

Entrée : commit sur `main` (SHA donné, sinon le dernier) avec CI verte.
Sortie : version de Worker `<app>` taguée `<sha>` (téléversée, pas encore servie) + rapport de scan, prêts pour /deploy.
Le bundle est construit et téléversé par la CI (`wrangler versions upload --tag <sha>`), jamais depuis le poste local.

## Étapes
1. `gh run list --branch main --workflow ci.yml --limit 3` : le run du SHA doit être vert. Sinon : /build-fix.
2. `gh run list --branch main --workflow security.yml --limit 3` : vert, sinon lire le résumé (`gh run view <id>`) sans recoller le log.
3. Écrire dans la réponse : SHA, identifiant de version du Worker, taille du bundle, constats de scan par sévérité.

## Quality Gate (bloquante)
- [ ] Version de Worker taguée par le SHA Git ; taille du bundle < 80 % de la limite de l'offre Free
- [ ] Gitleaks : 0 secret ; Semgrep CE (règles OWASP Top 10) : 0 constat bloquant ; Trivy et OSV-Scanner : 0 vulnérabilité CRITIQUE, HAUTE justifiée dans une issue
- [ ] En-têtes de sécurité présents dans le build (test d'intégration du middleware packages/security)
- [ ] Aucun secret dans le bundle ni dans `wrangler.jsonc` (seulement des noms de secrets)
