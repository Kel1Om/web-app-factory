#!/bin/bash
# Pare-feu sortant du Dev Container : tout est refusé sauf le DNS, localhost, le réseau de l'hôte (VS Code),
# les plages IP de GitHub et les domaines de /usr/local/etc/allowed-domains.txt (copié à la construction de l'image,
# donc non modifiable par l'agent). Lancé au démarrage par postStartCommand via sudo.
set -euo pipefail
ALLOW=/usr/local/etc/allowed-domains.txt
IP_RE='^[0-9]{1,3}(\.[0-9]{1,3}){3}(/[0-9]{1,2})?$'

# 1. Repartir de zéro en conservant le DNS interne de Docker (127.0.0.11).
docker_dns=$(iptables-save -t nat | grep '127\.0\.0\.11' || true)
for table in filter nat mangle; do iptables -t "$table" -F; iptables -t "$table" -X; done
ipset destroy allowed 2>/dev/null || true
if [ -n "$docker_dns" ]; then
  iptables -t nat -N DOCKER_OUTPUT 2>/dev/null || true
  iptables -t nat -N DOCKER_POSTROUTING 2>/dev/null || true
  xargs -L 1 iptables -t nat <<< "$docker_dns"
fi

# 2. Toujours autorisés : DNS et boucle locale.
iptables -A OUTPUT -p udp --dport 53 -j ACCEPT
iptables -A INPUT -p udp --sport 53 -j ACCEPT
iptables -A INPUT -i lo -j ACCEPT
iptables -A OUTPUT -o lo -j ACCEPT

# 3. Liste blanche : plages GitHub (IPv4) + domaines du fichier.
ipset create allowed hash:net
add_ip() {
  [[ "$1" =~ $IP_RE ]] || { echo "Adresse invalide : $1" >&2; exit 1; }
  ipset add -exist allowed "$1"
}
meta=$(curl -fsS --connect-timeout 10 https://api.github.com/meta)
while read -r cidr; do add_ip "$cidr"; done < <(jq -r '(.web + .api + .git)[] | select(contains(":") | not)' <<< "$meta" | aggregate -q)

while IFS= read -r line; do
  domain=$(echo "${line%%#*}" | tr -d '[:space:]')
  [ -z "$domain" ] && continue
  ips=$(dig +short A "$domain" | grep -E "$IP_RE" || true)
  # Domaine introuvable : signalé et laissé bloqué, sans empêcher le démarrage.
  [ -n "$ips" ] || { echo "Avertissement : $domain ne se résout pas, ignoré." >&2; continue; }
  while read -r ip; do add_ip "$ip"; done <<< "$ips"
done < "$ALLOW"

# 4. Réseau de l'hôte (/24), nécessaire au serveur VS Code.
host_net=$(ip route | awk '/default/ {print $3; exit}' | sed 's/\.[0-9]*$/.0\/24/')
[ -n "$host_net" ] || { echo "Réseau de l'hôte introuvable" >&2; exit 1; }
iptables -A INPUT -s "$host_net" -j ACCEPT
iptables -A OUTPUT -d "$host_net" -j ACCEPT

# 5. Politique par défaut : refus. SSH (port 22) n'est PAS ouvert globalement : seulement vers la liste blanche.
iptables -P INPUT DROP
iptables -P FORWARD DROP
iptables -P OUTPUT DROP
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -m set --match-set allowed dst -j ACCEPT
iptables -A OUTPUT -j REJECT --reject-with icmp-admin-prohibited

# 6. IPv6 : tout refusé sauf la boucle locale (sinon contournement possible du filtrage IPv4).
if ip6tables -L >/dev/null 2>&1; then
  ip6tables -F
  ip6tables -A INPUT -i lo -j ACCEPT
  ip6tables -A OUTPUT -o lo -j ACCEPT
  ip6tables -P INPUT DROP
  ip6tables -P FORWARD DROP
  ip6tables -P OUTPUT DROP
fi

# 7. Vérification : hors liste injoignable, GitHub joignable.
if curl -fsS --connect-timeout 5 https://example.com >/dev/null 2>&1; then
  echo "ÉCHEC : example.com est joignable, le pare-feu ne filtre pas." >&2
  exit 1
fi
curl -fsS --connect-timeout 5 https://api.github.com/zen >/dev/null || { echo "ÉCHEC : GitHub injoignable." >&2; exit 1; }
echo "Pare-feu actif : sorties limitées à la liste blanche."
