# Undercover

Le jeu de l'intrus, sur un seul téléphone, sans internet. Deux ambiances : Famille et Adultes.

## Mettre en ligne

1. Sur GitHub, crée un dépôt nommé `undercover` et dépose tout le contenu de ce dossier (`public`, `outils`, `wrangler.jsonc`, `README.md`).
2. Sur Cloudflare, ouvre **Workers & Pages**, crée une application à partir d'un dépôt GitHub, puis choisis `undercover`.
3. Garde le nom `undercover`, laisse la commande de build vide et la commande de déploiement sur `npx wrangler deploy`.
4. Lance le déploiement. Cloudflare te donne l'adresse de l'appli.

## L'installer sur le téléphone

Ouvre l'adresse une première fois avec internet.

- **Android (Chrome)** : bouton « Installer l'appli » sur l'accueil, ou menu ⋮ puis « Ajouter à l'écran d'accueil ». Il faut le vrai navigateur Chrome, pas l'appli Google ni un lien ouvert dans WhatsApp.
- **iPhone (Safari)** : bouton Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite l'appli une fois depuis son icône avec internet.

Après ça, elle marche hors ligne.

## Ajouter des mots depuis l'appli

Sur l'écran « Quels mots ? », touche « Ajouter mes mots ». Écris un mot, puis 4 ou 5 mots proches : à chaque manche, le jeu tire deux mots au hasard dans ce groupe. Ces mots restent sur le téléphone : si tu effaces les données du navigateur ou changes de téléphone, ils disparaissent. « Copier mes mots » permet d'en garder une copie.

## Ajouter des mots pour de bon

Les mots sont dans `public/mots.json`. Chaque ligne est une paire :

```json
{"mots": ["Chat", "Tigre"], "theme": "animaux", "public": "tous"}
```

- `theme` : l'identifiant d'une catégorie, listé en haut du fichier.
- `public` : `tous` (les deux modes) ou `adulte` (mode Adultes seulement).

Pour une nouvelle catégorie, ajoute une ligne dans `themes`, avec `groupe` sur `general` ou `fans`, puis ses paires. Elle apparaît toute seule dans l'appli.

Le dossier `outils` contient les listes en texte simple et le script `construire.py`, qui refabrique `mots.json` et signale les doublons.

Une mise à jour arrive sur le téléphone à la deuxième ouverture avec internet : la première la télécharge, la suivante l'affiche.

## Les règles comptées par l'appli

- L'appli tire au sort le premier joueur à chaque tour. Mister White ne peut pas ouvrir le premier tour d'une manche, mais il peut commencer les suivants.
- Les civils gagnent quand tous les intrus sont sortis : 2 points chacun.
- Les intrus encore en jeu gagnent quand il ne reste qu'un civil : 10 points pour un Undercover, 6 pour Mister White.
- Mister White éliminé peut deviner le mot des civils : s'il trouve, il gagne seul et prend 6 points.

## Crédits

Icônes Lucide (licence ISC). Polices Nunito, Outfit, Tilt Neon et Titan One (licence OFL).
