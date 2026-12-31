# DESIGN.md — Wawa Shopping Benin

> Système de design officiel pour **Wawa Shopping Benin** (Espace Client & Administration).
> Conçu pour offrir une alternative fluide, rapide et professionnelle à l'affluence en boutique physique (Cotonou Tokpa & Abomey-Calavi).

---

## 1. Principes directeurs

1. **Clarté commerciale avant tout** : Chaque fiche produit affiche immédiatement le prix **Détail (Unité)** et le prix **Gros (Lot + quantité minimale)**, sans ambiguïté.
2. **Zéro effet "générique / IA"** : Pas de dégradés néon, pas de textes pompeux, pas de cartes surchargées. Une mise en page aérée, structurée, avec des bordures nettes et une hiérarchie typographique franche.
3. **Mobile-first & Terrain** : Pensé pour les clients qui commandent sur smartphone entre deux courses ou depuis leur boutique, avec un parcours de paiement SebPay Africa (MTN MoMo, Moov Money, Celtiis Cash, Coris Money) direct.

---

## 2. Palette de couleurs

Basée sur la combinaison officielle : `47b39d - e73e01 - f8b195 - 355c7d - 462446`

| Rôle | Nom | Hex | Variable CSS | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Principale (Marque)** | Rouge Corail | `#E73E01` | `--wawa-coral` | Boutons d'action principaux (CTA), logo, prix en vedette, badges promo |
| **Secondaire (Fraîcheur)** | Vert Lagune | `#47B39D` | `--wawa-mint` | Disponibilité en stock, économies gros, confirmations, états validés |
| **Chaleur (Accent doux)** | Pêche Douce | `#F8B195` | `--wawa-peach` | Fonds de badges légers, survols subtils, mises en avant douces |
| **Structure (Confiance)** | Bleu Acier | `#355C7D` | `--wawa-slate` | Liens secondaires, onglets actifs, informations de livraison/retrait |
| **Contraste (Profondeur)** | Prune Profond | `#462446` | `--wawa-plum` | Titres principaux, en-têtes sombres, pied de page, texte à fort contraste |
| **Fond de page** | Blanc Cassé Chaud | `#FAF9F7` | `--wawa-canvas` | Arrière-plan général du site |
| **Surface Carte** | Blanc Pur | `#FFFFFF` | `--wawa-surface` | Cartes produits, modales, champs de saisie |
| **Bordure** | Pierre Claire | `#E8E4DF` | `--wawa-border` | Séparateurs fins, contours de cartes |
| **Texte secondaire** | Gris Ardoise | `#5A626A` | `--wawa-muted` | Descriptions courtes, mentions légales, libellés secondaires |

---

## 3. Typographie (Fontshare)

Association harmonieuse issue de **Fontshare** (sans polices génériques) :

- **Titres & Display** : `Cabinet Grotesk` (Graisses : `600`, `700`, `800`)
  - Caractère : Géométrique mais chaleureux, très lisible pour les prix en FCFA et les titres de rayons.
  - Tracking : `-0.025em` sur les grands titres.
- **Corps & Interface** : `Satoshi` (Graisses : `400`, `500`, `700`)
  - Caractère : Moderne, net, excellent rendu des accents français et des tableaux de tarifs.
- **Import CSS** :
  ```css
  @import url('https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@600,700,800&f[]=satoshi@400,500,700&display=swap');
  ```

---

## 4. Formes, Espacements & Composants

- **Rayons de bordure** :
  - Cartes produits : `16px` (`rounded-2xl`)
  - Boutons & Champs : `10px` (`rounded-xl`) ou `9999px` (`rounded-full`) pour les pilules de catégories
- **Ombres** : Très discrètes (`0 2px 10px rgba(70, 36, 70, 0.05)`), remplacées par des bordures nettes `#E8E4DF` au repos et `#E73E01` / `#355C7D` au survol.
- **Rédactionnel (Ton)** :
  - Direct, factuel, ancré dans le réel béninois.
  - Exemple : *"Commandez en ligne, évitez l'attente en caisse à Tokpa ou Calavi."*
