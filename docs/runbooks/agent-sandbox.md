# Runbook — isolation de l'agent Claude Code (niveau 1 de sécurité)

Règle : Claude Code ne travaille **jamais** directement sur l'hôte Windows. Il tourne dans le Dev Container du dépôt.

## Pourquoi le Dev Container (et pas `/sandbox`) sur ce poste
`/sandbox` de Claude Code s'appuie sur des mécanismes Linux/macOS ; sous Windows il faut WSL2. Le Dev Container isole mieux et partout : utilisateur non-root `node`, sorties réseau filtrées par un pare-feu, et **rien de l'hôte n'est monté** à part le dépôt : `~/.ssh`, `~/.aws`, les identifiants wrangler et le navigateur sont hors de portée.
Alternative : WSL2 + `/sandbox` (isolation du système de fichiers et du réseau par Claude Code).

## Démarrage
1. 👤 Docker Desktop installé et lancé ; extension VS Code « Dev Containers » (ou `npm i -g @devcontainers/cli`).
2. VS Code : « Reopen in Container » ; ou `devcontainer up --workspace-folder .` puis `devcontainer exec --workspace-folder . claude`.
3. Première connexion : `claude` puis `/login` dans le conteneur (la session est gardée dans un volume Docker dédié).
4. `gh auth login` dans le conteneur, avec un jeton à **portée minimale** (dépôt concerné ; pas d'administration d'organisation).

## Garde-fous actifs (couches)
| Couche | Mécanisme | Fichier |
|---|---|---|
| Conteneur | non-root ; `sudo` limité au seul script de pare-feu ; pas de montage de l'hôte | `.devcontainer/` |
| Pare-feu sortant | iptables/ipset, refus par défaut (IPv4 et IPv6) ; autorisés : DNS, localhost, réseau de l'hôte, GitHub, domaines de `allowed-domains.txt` (copiés dans l'image, hors de portée de l'agent) ; SSH seulement vers la liste | `.devcontainer/init-firewall.sh` |
| Mode de permission | `default` (approbation manuelle) ; mode bypass désactivé | `.claude/settings.json` |
| Règles `deny` / `ask` | refusé : `.env*`, `.dev.vars`, `secrets/`, `~/.ssh`, `~/.aws`, wrangler, push forcé, down -v, wrangler deploy/secret ; validation : rm -rf, reset --hard, ssh, scp | `.claude/settings.json` |
| Hook guard-bash | mêmes règles, robustes aux variantes (ordre des options, PowerShell, chaînes composées) ; curl/wget limités à la liste blanche `.devcontainer/allowed-domains.txt` | `.claude/hooks/guard-bash.cjs` |
| Hook protect-config | toute modification de `.github/`, `.claude/`, `.devcontainer/`, `.githooks/`, `.mcp.json` demande votre validation | `.claude/hooks/protect-config.cjs` |
| MCP | liste blanche : `postgres-dev` (lecture seule, branche Neon de dev) et `sentry` ; tout autre serveur refusé | `.mcp.json`, `enabledMcpjsonServers` |
| Git | pre-commit gitleaks obligatoire ; `--no-verify` bloqué | `.githooks/pre-commit` |

## Vérifications (à faire au J1, puis à chaque revue trimestrielle)
- [ ] `whoami` → `node` ; `ls ~/.ssh` → absent
- [ ] Demander à Claude `cat .env` → refusé par guard-bash
- [ ] Demander une modification de `.github/workflows/ci.yml` → fenêtre de validation
- [ ] `/mcp` → seulement `postgres-dev` et `sentry`
- [ ] Commit d'un faux secret de test → refusé par gitleaks
- [ ] Dans le terminal du conteneur : `curl -m 5 https://example.com` → échec ; `curl -m 5 https://api.github.com/zen` → réponse

## Pare-feu : ajouter un domaine
1. Ajouter le domaine dans `.devcontainer/allowed-domains.txt` (l'agent ne peut le faire qu'avec votre validation).
2. Reconstruire le conteneur (« Rebuild Container ») : la liste est copiée dans l'image, hors de portée de l'agent.
3. Limite connue : les IP sont résolues au démarrage ; un domaine derrière un CDN peut changer d'IP. En cas d'échec réseau soudain, redémarrer le conteneur.
Conception inspirée du pare-feu de référence du Dev Container d'Anthropic, réécrite pour ce dépôt (licence MIT).
