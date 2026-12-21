---
description: Remet la chaîne au vert (lint, typecheck, tests) en corrigeant la cause racine, un échec à la fois.
argument-hint: "[app]"
---
Boucle, 5 itérations maximum :
1. Exécute `pnpm lint && pnpm typecheck && pnpm test` (ou avec `--filter $ARGUMENTS`).
2. Prends le PREMIER échec seulement. Résume l'erreur en 3 lignes, ne recolle pas le log entier.
3. Trouve la cause racine (grep des appelants si une fonction partagée est en cause) et applique le plus petit correctif.
4. Recommence.

Interdits : désactiver une règle de lint, `any`, `@ts-ignore`, `.skip`, supprimer ou affaiblir une assertion.
Toujours rouge après 5 itérations : arrête-toi, résume ce qui bloque et propose deux options.
