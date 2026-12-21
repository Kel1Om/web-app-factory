# Dev Container de l'agent : utilisateur non-root, aucun identifiant de l'hôte monté, sorties réseau filtrées.
FROM node:25-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates curl ripgrep jq \
      sudo iptables ipset iproute2 dnsutils aggregate \
 && rm -rf /var/lib/apt/lists/*

# Gitleaks (pre-commit obligatoire), somme de contrôle vérifiée. Version : https://github.com/gitleaks/gitleaks/releases
ARG GITLEAKS_VERSION=8.28.0
RUN cd /tmp \
 && curl -fsSLO "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" \
 && curl -fsSLO "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_checksums.txt" \
 && grep "linux_x64.tar.gz" "gitleaks_${GITLEAKS_VERSION}_checksums.txt" | sha256sum -c - \
 && tar -xzf "gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" -C /usr/local/bin gitleaks \
 && rm -f /tmp/gitleaks_*

RUN corepack enable && npm install -g @anthropic-ai/claude-code

# Pare-feu : script et liste blanche appartiennent à root ; l'utilisateur node peut lancer ce seul script via sudo.
COPY init-firewall.sh /usr/local/bin/init-firewall.sh
COPY allowed-domains.txt /usr/local/etc/allowed-domains.txt
RUN chmod 0755 /usr/local/bin/init-firewall.sh \
 && chmod 0644 /usr/local/etc/allowed-domains.txt \
 && echo "node ALL=(root) NOPASSWD: /usr/local/bin/init-firewall.sh" > /etc/sudoers.d/node-firewall \
 && chmod 0440 /etc/sudoers.d/node-firewall

USER node
WORKDIR /workspaces
