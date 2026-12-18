# VISION+

Prototype web d'**assistance visuelle** pour les personnes atteintes de **dégénérescence maculaire liée à l'âge
(DMLA)**. L'application utilise la caméra du navigateur et applique en temps réel un zoom, un réglage du contraste
et de la luminosité, l'accentuation des contours, l'inversion des couleurs et des préréglages (lecture,
environnement, faible luminosité).

> **Avertissement.** VISION+ est un prototype de recherche et de démonstration. Ce n'est **pas un dispositif médical**,
> il n'a fait l'objet d'aucune validation clinique et ne doit pas être utilisé pour se déplacer ou prendre des
> décisions de sécurité.

## Contexte

La DMLA altère la vision centrale (scotome central) alors que la vision périphérique reste souvent fonctionnelle.
Les aides existantes (loupes électroniques, lunettes spécialisées) sont chères ou peu flexibles. VISION+ explore une
approche logicielle accessible, qui s'exécute sur un téléphone, une tablette ou un ordinateur, et qui servirait de
base à une version sur lunettes intelligentes.

## Fonctionnalités

- **Caméra en direct** avec zoom numérique (1× à 6×).
- **Contraste, luminosité, accentuation des contours**, niveaux de gris et inversion (blanc sur noir).
- **Préréglages** : Standard, Lecture, Environnement, Faible luminosité, Loupe excentrée.
- **Mon profil** : réglages personnels enregistrés localement sur l'appareil.
- **Loupe excentrée (expérimental)** : la zone centrale de l'image, que le scotome peut masquer, est agrandie et
  affichée à côté, dans une zone périphérique.
- **Accessibilité** : grands contrôles, thème très contrasté, navigation au clavier (touches 1 à 5 pour les préréglages,
  `+`/`-` pour le zoom, Espace pour figer l'image), région d'état annoncée par les lecteurs d'écran, annonce vocale
  optionnelle du préréglage.
- **Confidentialité** : tout le traitement est local, aucune image n'est envoyée.

## Lancer l'application

```bash
git clone https://github.com/Hamed-Soumahoro/vision-plus.git && cd vision-plus
npm start                 # serveur local sur http://localhost:8000 (nécessite Python 3)
```

La caméra exige `localhost` ou HTTPS. Aucun module npm n'est requis.

## Architecture

```
index.html, style.css   interface
src/filters.js          traitement d'image pur (contraste, inversion, contours, zoom, loupe excentrée)
src/profiles.js         préréglages et validation des profils (valeurs bornées)
src/app.js              caméra, boucle de rendu, commandes, stockage local
tests/                  tests unitaires (node:test)
```

La logique de traitement est séparée du DOM : les fonctions de `filters.js` sont pures et testables sans navigateur.

## Tests

```bash
npm test      # 10 tests : bornes des valeurs, inversion, contours, géométrie du zoom et de la loupe, profils
```

L'intégration continue (GitHub Actions) vérifie la syntaxe de l'application et exécute les tests.

## Limites

- Les préréglages sont des **points de départ**, pas des recommandations médicales : leur efficacité n'a pas été
  évaluée avec des patients ni des professionnels de la vision.
- Le rendu caméra, l'annonce vocale et la loupe excentrée n'ont pas de tests automatisés : ils se vérifient dans
  un navigateur.
- Le traitement se fait sur le processeur (canvas 2D), ce qui limite la fluidité sur les appareils modestes.
- Un dispositif commercialisé relèverait de la réglementation sur les dispositifs médicaux (Santé Canada, FDA).

## Feuille de route

1. Validation d'utilisabilité avec des personnes atteintes de DMLA et des professionnels de la vision.
2. Reconnaissance de texte (OCR) et lecture à voix haute.
3. Détection d'obstacles par un modèle de vision exécuté sur l'appareil.
4. Traitement accéléré par le processeur graphique (WebGL / WebGPU) et portage sur lunettes intelligentes.
5. Prise en charge d'autres atteintes, dont la rétinite pigmentaire.

## Licence

MIT
