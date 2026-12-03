# Build 31 : tests sur iPhone

Build 31 = coque (Xcode nécessaire) + page (canal test). Numéro réel dans Xcode : **32** (le texte « vérifie-le » d'Avertir, ajouté le 3 déc. à 14 h 25, oblige la CI à monter le numéro ; c'est le même lot). Il corrige ce que les deux vidéos du 3 décembre 2026 (build 30) ont montré.

| Ticket | Ce qui change |
| --- | --- |
| FOU-137 | La fenêtre « Avertir » qui propose ton adresse (un rond coché, pas de case à remplir) est reconnue. Toucher l'adresse ou « Enregistrer » ne fait plus « Oups, pas le bon bouton ! ». |
| FOU-144 | Captcha « Je ne suis pas un robot » : le bandeau dit « Instagram vérifie que tu n'es pas un robot : coche la case, puis suis ses consignes ». Page « Nous allons maintenant vous rediriger » : « Un instant, Instagram te redirige… ». Code WhatsApp : « Petite vérif d'Instagram : va chercher le code sur WhatsApp » (plus jamais « Touche Créer une exportation » à ce moment). L'alerte « Une alerte d'Instagram ? » n'arrive plus par-dessus le captcha. |
| FOU-145 | Fichier téléchargé dans Zieuton sur la ligne désignée par le bandeau : la demande se termine toute seule, sans la question « Est-ce bien le fichier de ta demande ? », et l'accueil quitte « Export à vérifier ». Un fichier d'une autre ligne, ou partagé depuis Fichiers, garde la question. |
| FOU-146 | Premier rappel 10 min après la demande (au lieu de 15). Les autres ne changent pas (1 h, 4 h, 24 h). |
| FOU-143 | Le titre du bandeau n'est plus mordu par le bouton bleu sur le résumé (PR #190, intégrée ici). |

## À faire sur l'iPhone (compte vicfrnt, canal test)

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 1 | Déconnecte-toi d'Instagram dans Zieuton, puis relance une demande | Si Instagram montre « Je ne suis pas un robot » : bandeau « coche la case, puis suis ses consignes ». Pas d'alerte par-dessus | FOU-144 |
| 2 | Écran du code WhatsApp (ou SMS) | Bandeau « Petite vérif d'Instagram » ; jamais « Touche Créer une exportation » | FOU-144 |
| 3 | Résumé : regarde le titre du bandeau | Lisible, pas caché par le bouton bleu | FOU-143 |
| 4 | Résumé : touche « Avertir », puis ton adresse, puis « Enregistrer » | Bandeau « Instagram veut ton e-mail : vérifie-le, puis Enregistrer » ; jamais « Oups, pas le bon bouton ! » | FOU-137 |
| 5 | « Commencer l'exportation », reviens dans Zieuton, ferme l'app | Rappel reçu au bout de 10 min (pas 15) | FOU-146 |
| 6 | Fichier prêt : touche « Télécharger » sur la ligne que le bandeau désigne | Import, puis « C'est ton départ ! » ou le bilan ; PAS de question « Est-ce bien le fichier… » ; l'accueil ne dit plus « Export à vérifier » | FOU-145 |

Tout OK → ces tickets passent à « Done ».
