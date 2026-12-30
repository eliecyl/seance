# CI-NÉ-MA

Appli personnelle pour choisir un film selon ses plateformes en France.

## Installation (depuis le Mac)

1. **Clé TMDB** : crée un compte sur themoviedb.org, puis Paramètres > API, et demande une clé « Developer » pour un usage personnel.
2. **Dépôt GitHub** : sur github.com, crée un dépôt public nommé `seance`, avec la branche `main`. (Pages est réservé aux dépôts publics avec un compte gratuit.)
3. **Secrets** : Settings > Secrets and variables > Actions > New repository secret. Crée :
   - `TMDB_KEY` : ta clé TMDB
   - `APP_PASSWORD` : un mot de passe long, propre à cette appli
4. **Pages** : Settings > Pages > Source : « GitHub Actions ».
5. **Fichiers** : Add file > Upload files, puis glisse tout le contenu de ce dossier. Le dossier `.github` est caché : affiche-le dans le Finder avec Cmd + Maj + point.
6. **Premier catalogue** : l'onglet Actions montre « Catalogue » en cours. Quand la coche est verte, l'adresse s'affiche, du type `https://TON-NOM.github.io/seance/`.
7. **iPhone** : ouvre l'adresse dans Safari, puis Partager > Sur l'écran d'accueil.

## À savoir

- Le catalogue est refait chaque nuit. S'il y a une erreur, l'ancienne version reste en ligne.
- GitHub suspend les tâches planifiées d'un dépôt public après 60 jours sans activité : il suffit de la réactiver dans l'onglet Actions.
- Le catalogue publié est chiffré avec `APP_PASSWORD`. Garde l'appli pour toi : les données IMDb et TMDB sont réservées à un usage non commercial.
- Ta liste, tes films vus et l'import Letterboxd restent sur chaque appareil. Ils ne passent pas de l'iPhone au Mac.
- Autre pays : remplace `REGION: FR` dans `.github/workflows/catalogue.yml` (par exemple `BE`).
- « Au cinéma » : sorties nationales de TMDB. Les horaires s’ouvrent sur AlloCiné ; les salles par défaut se changent dans l’appli (Tes cinémas, Modifier).
- Pointage : chaque semaine, coche dans l’appli les films qui passent dans chaque cinéma. Il est enregistré sur l’appareil et expire le mardi soir.
- `MIN_VOTES` (20 par défaut) écarte les films ayant très peu de votes sur TMDB.
- « Arrivés récemment » se remplit à partir de la deuxième mise à jour : l'appli compare le catalogue du jour à celui de la veille.
- Sur chaque fiche, « Letterboxd » ouvre la page du film. Connecté à ton compte, tu y retrouves les notes de tes amis. Sur iPhone et iPad, « Chercher dans l'appli Letterboxd » lance la recherche du film dans l'appli.
- Toucher une plateforme ouvre la fiche du film (Netflix, Disney+, Apple TV quand l'identifiant est connu), une recherche du titre (Netflix, Prime Video), ou la page TMDB du film, qui renvoie vers la plateforme (Canal+ et les autres).
- Récompenses : Wikidata (et la liste des César du meilleur film dans `scripts/build-data.mjs`). Thèmes : mots-clés TMDB. Les règles des collections sont dans `collections.js`.
- Icônes : Lucide, licence ISC.
