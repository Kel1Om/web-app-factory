# Design tokens — palette du Golden Template

Source : colorhunt.co/palette/1d356d52366f86396ec23e73. Appliquée dans `packages/ui` (variables CSS shadcn/ui), Phase 4.

| Couleur | Hex | Rôle | Texte blanc dessus (WCAG) |
|---|---|---|---|
| Marine | `#1D356D` | `--primary` : boutons principaux, liens, en-têtes | 11,8:1 ✅ AAA |
| Violet | `#52366F` | `--secondary` : boutons secondaires, badges | 9,9:1 ✅ AAA |
| Prune | `#86396E` | `--ring`, survols, graphiques | 7,4:1 ✅ AAA |
| Framboise | `#C23E73` | `--accent` : appels à l'action (essai, paiement) | 5,0:1 ✅ AA |

Neutres : fond `#FFFFFF`, fond secondaire `#F7F5FA`, texte `#1D356D` sur fond clair (10,9:1).
Erreur, succès et avertissement : couleurs standard de shadcn/ui, jamais la framboise (confusion avec l'appel à l'action).

## Règles
- Les composants n'utilisent que les variables (`bg-primary`, `text-accent`…), jamais un hex en dur.
- Mode sombre : fond `#0B1020`. Les 4 couleurs y servent de fonds de boutons avec texte blanc, **jamais de couleur de texte** (contraste 1,6 à 3,8:1, insuffisant).
- La framboise est réservée à un seul appel à l'action par écran.
