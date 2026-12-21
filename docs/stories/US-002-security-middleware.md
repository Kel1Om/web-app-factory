# US-002 — packages/security : en-têtes, CORS strict, limite de débit

Statut: TERMINÉE
Source : feuille de route J4 (règle 12 : toute réponse HTTP passe par ce middleware)

En tant que mainteneur, je veux un middleware Hono unique qui sécurise chaque réponse, afin qu'aucune app ne soit exposée par oubli.

## Critères d'acceptation
- AC1 — Given une app Hono avec `security()`, When une requête est servie, Then la réponse porte `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`), `Strict-Transport-Security` (2 ans, sous-domaines), `X-Content-Type-Options: nosniff` et `Referrer-Policy`.
- AC2 — Given une liste d'origines autorisées, When une requête vient d'une origine de la liste, Then `Access-Control-Allow-Origin` la renvoie ; d'une autre origine, Then l'en-tête est absent ; jamais `*`.
- AC3 — Given une limite de 100 requêtes par minute, When une même IP envoie sa 101ᵉ requête, Then la réponse est 429 avec `Retry-After`.

## Hors périmètre
Adaptateur du limiteur Cloudflare (J9, disponibilité en offre gratuite à vérifier), CSP avec nonces pour le front (J10+).
