# Toji's Gym

Carnet d'entraînement (musculation et cardio), installable sur le téléphone et utilisable sans réseau.

Ouvre la page, puis *Ajouter à l'écran d'accueil*. Les données restent sur l'appareil ; pense à les exporter de temps en temps (Réglages › Sauvegarde).

## Pour mettre à jour l'appli

- `python3 outils/build.py [chemin/vers/l'appli Claude/index.html]` régénère `index.html`, `sw.js` et le manifeste à partir de l'appli Claude. Icônes, polices et module de lecture d'image sont déjà dans le dépôt.
- `node tests/tests.js` vérifie la lecture des périodes cardio, des captures Strava et de l'import, directement dans `index.html`.
- Le serveur (classement, amis, sauvegarde) se règle avec le fichier SQL du projet, à relancer dans Supabase > SQL Editor.
