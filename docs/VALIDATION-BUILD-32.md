# Build 32 : tous les tests sur iPhone

Build 32 = coque (Xcode nécessaire) + page (canal test). Il n'y a **pas de build 31** : ce lot porte le numéro 32 partout (main `86ab6f0`, PR #192 et #194).

**Règle : tout se fait dans la vraie app**, avec le compte de test `vicfrnt` et une vraie demande d'export, comme pour le build 30. Jamais dans la démo (sauf le test 18, qui vérifie justement ce que verra l'examinateur Apple). Filme l'écran pendant les tests.

Cette liste regroupe les tests du lot 32 et tout ce qui reste à prouver pour FOU-105 (validation du build final), FOU-128 (achats et nouvel écran Plus), le tour visuel de la refonte (FOU-119) et le zieuteur 3D corrigé (FOU-147). Tout OK → les tickets passent à « Done ».

## Ce qui change dans le build 32

| Ticket | Ce qui change |
| --- | --- |
| FOU-137 | La fenêtre « Avertir » qui propose ton adresse (un rond coché, pas de case à remplir) est reconnue. Le bandeau dit « Instagram veut ton e-mail : vérifie-le, puis Enregistrer » ; plus de « Oups, pas le bon bouton ! ». |
| FOU-144 | Captcha « Je ne suis pas un robot » : le bandeau dit « coche la case, puis suis ses consignes ». Page « Nous allons maintenant vous rediriger » : « Un instant, Instagram te redirige… ». Code WhatsApp : « Petite vérif d'Instagram : va chercher le code sur WhatsApp » (plus jamais « Touche Créer une exportation » à ce moment). Plus d'alerte par-dessus le captcha. |
| FOU-145 | Fichier téléchargé dans Zieuton sur la ligne désignée par le bandeau : la demande se termine toute seule, sans la question « Est-ce bien le fichier de ta demande ? », et l'accueil quitte « Export à vérifier ». Un fichier d'une autre ligne, ou partagé depuis Fichiers, garde la question. |
| FOU-146 | Premier rappel 10 min après la demande (au lieu de 15). Les autres ne changent pas (1 h, 4 h, 24 h). |
| FOU-143 | Le titre du bandeau n'est plus mordu par le bouton bleu sur le résumé. |

## Partie 1 : la demande (dans l'ordre)

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 1 | Déconnecte-toi d'Instagram dans Zieuton, puis relance une demande | Si Instagram montre « Je ne suis pas un robot » : bandeau « coche la case, puis suis ses consignes ». Pas d'alerte par-dessus | FOU-144 |
| 2 | Écran du code WhatsApp (ou SMS) | Bandeau « Petite vérif d'Instagram » ; jamais « Touche Créer une exportation » | FOU-144 |
| 3 | Si l'écran des conditions générales d'Instagram apparaît | Le bandeau t'explique quoi faire ; c'est toi qui acceptes | FOU-136 (seulement s'il apparaît) |
| 4 | Page des cases : touche le texte gris sous le nom d'une rubrique | Pas d'alerte « Oups, pas le bon choix ! » | FOU-142 |
| 5 | Résumé : regarde le titre du bandeau | Lisible, pas caché par le bouton bleu | FOU-143 |
| 6 | Résumé : touche « Avertir », puis ton adresse, puis « Enregistrer » | Bandeau « Instagram veut ton e-mail : vérifie-le, puis Enregistrer » ; jamais « Oups, pas le bon bouton ! » | FOU-137 |
| 7 | « Commencer l'exportation », reviens dans Zieuton | Notification « C'est demandé », carte de l'accueil en attente (pas de coche mensongère) | FOU-126, FOU-131 |

## Partie 2 : l'attente (même demande)

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 8 | Ferme l'app (glisse-la vers le haut), verrouille l'iPhone | Rappel reçu au bout de **10 min** (pas 15) | FOU-146, FOU-105 C2 |
| 9 | Touche ce rappel | Zieuton s'ouvre et vérifie ; résultat honnête (« en attente » ou « prêt ») | FOU-126, FOU-131, FOU-105 C3 |
| 10 | Ferme l'app, attends | 2e rappel au bout de 1 h (puis 4 h et 24 h si le fichier n'est pas prêt) | FOU-126 |
| 11 | Mode avion, ouvre Zieuton, touche « Vérifier » | Message clair, rien de perdu ; enlève le mode avion, tout revient | FOU-105 |
| 12 | Dans Zieuton, déconnecte-toi d'Instagram, puis « Vérifier » | Explication + bouton pour te reconnecter ; reconnecte-toi | FOU-105 C7 |
| 13 | Réglages de l'iPhone > Zieuton > Notifications : coupe-les. Rouvre Zieuton | Zieuton vérifie à l'ouverture et dit que les rappels sont coupés. **Rallume les notifications ensuite** | FOU-105 C6 |

## Partie 3 : le fichier prêt

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 14 | Laisse l'app fermée jusqu'à ce qu'Instagram ait fini | Notification « prêt » reçue **app fermée** ; plus de rappels ensuite | FOU-126, FOU-105 C5 |
| 15 | Touche « Télécharger » sur la ligne que le bandeau désigne | Import, puis « C'est ton départ ! » ou le bilan ; **pas** de question « Est-ce bien le fichier… » ; l'accueil ne dit plus « Export à vérifier » | FOU-145, FOU-131 |
| 16 | Ferme l'app (glisse-la), rouvre | Données et bilan toujours là | FOU-105 |

## Partie 4 : le reste de l'app

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 17 | Réglages > Mon compte > « Ajouter un compte », importe un fichier, reviens au 1er compte | Deux comptes séparés, rien de mélangé | FOU-105 |
| 18 | Réglages > « Voir la démo », puis « Quitter la démo » ; importe `zieuton-exemple-1.zip` puis `-2.zip` dans un compte vide | Démo complète ; avec les exemples : 4 départs, 3 arrivées (ce que lira l'examinateur Apple) | FOU-105 |
| 19 | Achète Plus (mensuel) : sur un build TestFlight, c'est le bac à sable d'Apple, tu ne paies rien | Plus actif tout de suite | FOU-128 |
| 20 | Supprime Zieuton, réinstalle-le depuis TestFlight, ouvre-le | Comptes, imports et historique retrouvés depuis iCloud | FOU-105 |
| 21 | Réglages > Zieuton Plus > « Restaurer mes achats » | Plus de nouveau actif | FOU-128 |

## Partie 5 : les visuels (clair puis sombre)

Fais ce tour deux fois : une fois en mode clair, une fois en sombre (Centre de contrôle > appui long sur la luminosité > Mode sombre). Si quelque chose cloche, une capture d'écran suffit.

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 22 | Pendant la demande (partie 1), regarde l'écran « On va chercher tes abonnés chez Instagram » | Le manche de la loupe descend derrière le mur, sans coupure ni rayures sombres | FOU-147 |
| 23 | Parcours les écrans : Bienvenue (via « Voir la démo »), accueil et carte export, attente, bilan, graphiques, mini-jeux, réglages | Zieuteur toujours derrière son mur, aucun trou ni bord blanc autour ; textes lisibles ; pas de couleur dorée hors Plus | FOU-119, FOU-147 |
| 24 | Accueil : l'encart Zieuton Plus | Aperçu du Zieuteur doré, « Mises à jour illimitées », lien « Découvrir Plus › » | FOU-128 (#198) |
| 25 | Touche « Découvrir Plus › » | Écran prune et or : Zieuteur doré en haut, 3 formules avec les prix d'Apple, bouton « Continuer avec… », tout tient sans défiler (même sur petit écran) | FOU-128 (#198) |
| 26 | Après l'achat du test 19 | Écran doré de succès ; à sa fermeture, l'import en attente reprend | FOU-128 (#198) |
| 27 | Réglages > Mon compte : passe au compte 2, ouvre les offres Plus | Prix des comptes 2 et 3 (ceux d'Apple, plus bas que le compte 1) | FOU-128 (#198) |
| 28 | Offres Plus : touche une formule, puis « Annuler » dans la fenêtre d'Apple | Tu restes sur les offres, sans message d'erreur ni écran doré | FOU-128 (#198) |
| 29 | Mode avion, ouvre les offres Plus ; enlève le mode avion, touche « Réessayer » | « Prix indisponible » puis les prix reviennent | FOU-128 (#198) |

Les tests 24 à 29 portent sur la nouvelle direction visuelle de Zieuton Plus (PR #198, page seule), validée par Victor le 3 déc.

## Ce que les tests automatiques couvrent déjà

À chaque PR, la CI relance 73 tests d'import et de comparaison, 257 tests du lecteur d'écrans Instagram et de la page, et le banc de test de l'export de bout en bout (55 cas, FOU-135). Tout passe sur `main` le 3 déc. Ces tests remplacent les essais sur iPhone pour les écrans d'Instagram reconstitués, pas pour les vraies notifications, iCloud ou les achats : ceux-là restent ci-dessus.

## Corrigé avant la soumission

- La note pour l'examinateur (`docs/note-revue-apple.md`) dit maintenant « 10 min, 1 h, 4 h et 24 h ».
