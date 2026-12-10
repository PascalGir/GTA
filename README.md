# Mon suivi GTA 6 — Leonida

Site perso pour suivre ma progression dans GTA 6 : carte de Leonida, marqueurs à cocher, progression par catégorie.

**Site en ligne :** https://pascalgir.github.io/GTA/

## Utilisation
- Clique sur un marqueur puis coche **Trouvé / terminé**.
- Clique sur la **pastille** d'une catégorie pour l'afficher ou la masquer sur la carte, et sur son **nom** pour ouvrir sa liste à cocher (pratique pour les éléments qui n'ont pas encore de position, comme les armes uniques).
- **Mode ajout** : clique sur la carte pour créer ton propre marqueur (enregistré dans ton navigateur).
- **Exporter / Importer** : sauvegarde ta progression dans un fichier pour la garder ou la passer sur un autre appareil.

## Ajouter des lieux pour de bon
Les lieux sont dans [`data/lieux.json`](data/lieux.json). Chaque lieu a un `id` unique, une `categorie`, un `nom`, une `description` et une `region` (facultative, voir la liste `regions`) et une position `x` / `y` (0 à 1000, origine en haut à gauche). Sans `x` / `y`, le lieu apparaît seulement dans la liste du panneau.
Astuce : crée un marqueur en mode ajout, ouvre-le et clique **Copier en JSON**, puis colle-le dans `lieux`.

## Changer la carte
La carte fournie (`assets/leonida.svg`) est un dessin stylisé non officiel. Tu peux la remplacer par ta propre image : mets le fichier dans `assets/` et change `carte.image`, `largeur` et `hauteur` dans `data/lieux.json`.

---
Site perso non officiel, sans lien avec Rockstar Games.
