# Build 33 : la passe unique sur iPhone

Build 33 = main `ad5fed4` (PR #201, fusionnée le 5 déc.), coque 33, page `2026-12-05-1616` (canal test), pont `ZYEUTO_APP` 13.
Il remplace le build 32 pour tous les tests restants. Les tests déjà réussis sur le build 32 ne sont **pas** à refaire (liste en bas).

**Règles :** la vraie app, pas la démo (sauf le test 14). Le compte Instagram est celui que tu veux (ton vrai compte, ou `vicfrnt`). Tape toi-même ton mot de passe, et **filme l'écran** sans toucher l'œil du mot de passe. Note seulement ce qui cloche : le numéro du test et ce que tu vois. Une vidéo suffit, je la dépouille.

Compte environ 30 min actives, plus l'attente d'Instagram (souvent quelques heures) entre la partie A et la partie C.

## Ce qui est nouveau dans le 33 (depuis le build 32)

| Changement | Ticket / PR | Coque ou page |
| --- | --- | --- |
| Code WhatsApp : le bandeau le dit tout de suite (plus de « Touche Créer une exportation » pendant ~7 s). Pas d'alerte de connexion par-dessus le captcha | FOU-144, #201 | Coque |
| Date « Expire le 4 déc. 2026 » écrite en lettres : lue, et le fichier de ta demande est reconnu | FOU-148, #201 | Coque |
| Juste après « Commencer l'exportation » : « C'est parti » au lieu de « Bien joué ! » (Instagram peut encore redemander le mot de passe) | #201 (ex-#205) | Coque |
| 7 corrections trouvées au simulateur (sombre, « Ajouter un compte », prix, restauration annulée, écran de lancement prune) | #201 | Coque + page |
| Deux exports choisis d'un coup : refusés avec un message (avant : mélangés en silence) | #203 | Page |
| Astuce « Alerte d'Instagram ? » qui ne suppose plus une connexion | #206 | Page |
| « Mes imports » : « 3 abonnés gagnés / perdus » ou « 0 d'écart » | #207 | Page |
| Boutons « Annuler » et « Un souci ? » plus faciles à toucher | #208 | Page |

## A. La demande (une seule vraie demande pour tout)

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 1 | Dans Zieuton, déconnecte-toi d'Instagram, puis relance une demande | Si le captcha apparaît : bandeau « coche la case, puis suis ses consignes », **pas** d'alerte par-dessus | FOU-144 |
| 2 | Si Instagram demande un code (WhatsApp ou SMS) | Bandeau « Petite vérif d'Instagram » **dès l'arrivée** de l'écran | FOU-144 |
| 3 | Si les conditions générales d'Instagram apparaissent | Le bandeau explique ; c'est toi qui acceptes | FOU-136 (seulement s'il apparaît) |
| 4 | Page des cases : touche le texte gris sous le nom d'une rubrique | Pas de « Oups, pas le bon choix ! » | FOU-142 |
| 5 | « Commencer l'exportation » | Bandeau « C'est parti » ; si Instagram redemande le mot de passe, le bandeau guide sans crier victoire | #201 |

## B. L'attente

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 6 | Ferme l'app (glisse-la vers le haut), attends | 2e rappel à 1 h (le 1er à 10 min est déjà validé) | FOU-126 |
| 7 | Mode avion, ouvre Zieuton, touche « Vérifier » | Message clair, rien de perdu. Enlève le mode avion | FOU-105 |
| 8 | Réglages iPhone > Zieuton > Notifications : coupe-les, rouvre Zieuton | Zieuton dit que les rappels sont coupés. **Rallume-les ensuite** | FOU-105 |

## C. Le fichier prêt

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 9 | Laisse l'app fermée jusqu'à ce qu'Instagram ait fini | Notification « prêt » reçue **app fermée** ; plus de rappels ensuite | FOU-126 |
| 10 | Ouvre Zieuton, puis le bandeau : regarde la date de la ligne désignée | La bonne ligne est désignée, même si Instagram écrit la date en lettres | FOU-148 |
| 11 | Touche « Télécharger » sur cette ligne | Import **filmé** jusqu'au bilan, **sans** la question « Est-ce bien le fichier… » ; l'accueil quitte « Export à vérifier » | FOU-145, FOU-131 |
| 12 | Ferme l'app (glisse-la), rouvre | Données et bilan toujours là. « Mes imports » dit « N abonnés gagnés / perdus » ou « 0 d'écart » | FOU-105, #207 |

## D. Le reste (10 min, à faire quand tu veux)

| # | À faire | Résultat attendu | Ticket |
|---|---|---|---|
| 13 | Réglages > Mon compte > « Ajouter un compte » (en sombre), importe un fichier, reviens au 1er compte | Formulaire visible au-dessus du clavier ; deux comptes séparés, rien de mélangé | FOU-105, #201 |
| 14 | Réglages > « Voir la démo », puis « Quitter la démo » | Démo complète, retour à tes données | FOU-105 |
| 15 | Achète Plus **au mois** (bac à sable TestFlight : tu ne paies rien) | Écran doré, Plus actif | FOU-128 |
| 16 | Passe au compte 2, ouvre les offres, touche une formule puis « Annuler » chez Apple | Prix du compte 2 ; tu restes sur les offres sans erreur | FOU-128 |
| 17 | Mode avion, ouvre les offres ; enlève le mode avion, « Réessayer » | « Prix indisponible », puis les prix reviennent | FOU-128 |
| 18 | Supprime Zieuton, réinstalle depuis TestFlight, ouvre-le (en mode sombre) | Écran de lancement prune foncé ; comptes et historique retrouvés depuis iCloud ; puis « Restaurer mes achats » rend Plus | FOU-105, FOU-128, #201 |
| 19 | Parcours accueil, bilan, graphiques, jeux, réglages en clair puis en sombre | Zieuteur derrière son mur, textes lisibles, or seulement pour Plus | FOU-119, FOU-147 |

## Déjà validé sur iPhone avec le build 32 (4 déc., ne pas refaire)

Avertir « vérifie-le, puis Enregistrer » (FOU-137) ; titre du bandeau lisible sur le résumé (FOU-143) ; notification « C'est demandé » et carte en attente ; rappel à 10 min (FOU-146) ; rappel touché → vérification → « Prêt chez Instagram » ; démo et quitter ; restauration « On a retrouvé ton Plus » (À vie).

## Ce que les tests automatiques couvrent déjà

À chaque PR, la CI relance les tests d'import et de comparaison (`npm test`), le lecteur d'écrans Instagram et la page (`npm run test:lecteur`), le banc de l'export de bout en bout (`npm run test:banc`, FOU-135) et la compilation Xcode. Ils remplacent l'iPhone pour les écrans d'Instagram reconstitués, mais pas pour les vraies notifications, iCloud, les achats ni le vrai Instagram.

## Pas dans le 33

- FOU-128 : un abonnement fini est vu dès le retour dans l'app (PR #212, coque 34). Ce test viendra avec le build suivant.
