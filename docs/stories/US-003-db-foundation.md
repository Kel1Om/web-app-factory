# US-003 — packages/db : migrations, isolation par organisation, journal d'audit

Statut: EN COURS
Source : feuille de route J4. Les tables user, organization et member seront générées au J5 par Better Auth (décision du 2026-12-21).

En tant que mainteneur, je veux un socle Drizzle dont chaque requête est filtrée par organisation, afin qu'aucun client ne voie les données d'un autre.

## Critères d'acceptation
- AC1 — Given un Postgres vide, When les migrations générées par `drizzle-kit generate` sont appliquées, Then les tables `subscriptions` et `audit_log` existent avec un index sur `org_id`.
- AC2 — Given un abonnement de l'organisation A, When le repo le lit avec l'`org_id` de B, Then il ne renvoie rien (la route en fera un 404).
- AC3 — Given le repo `audit_log`, Then il n'expose qu'une fonction d'ajout et de lecture filtrée par organisation : aucune modification ni suppression.

## Hors périmètre
Rôles staging/prod Neon (👤 au J9, runbook), clés étrangères vers organization (migration du J5).
