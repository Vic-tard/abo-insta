# Zieuton : historique des changements

> Dernière mise à jour : 7 décembre 2026 (rangement). Du 4 nov. à aujourd'hui : d'après l'historique Git de `main` (numéros de PR). Avant le 4 nov. : d'après la mémoire du projet (le clone ne contient pas l'historique plus ancien), donc moins détaillé.
> **Page** = visible sans Xcode (canal test d'abord). **Coque** = visible seulement après un nouveau build Xcode.
> Pour ajouter une entrée : en haut de la bonne date, une ligne par PR fusionnée, avec ticket et type.

## Builds envoyés à Apple (TestFlight)

| Build | Date | Contenu notable |
| --- | --- | --- |
| 1.0 (1) | 4 nov. | Premier envoi, testeur interne |
| 1.0 (2) | 4 nov. | iCloud, menu photo, bandeau, notifications (#83 #85 #86 #89 #90) ; approuvé pour les testeurs externes |
| 1.0 (3) | 6 nov. | Mises à jour sûres, signature, versions (#98 #102 #103) |
| 1.0 (4) | – | Jamais envoyé |
| 1.0 (5) | 10 nov. | Mises à jour via zieuton.com (#111, #112) |
| 1.0 (7) | 15 nov. | « Build 6 » : notifications (#116), confidentialité Apple (#122) |
| 1.0 (15) | 16 nov. | Export P1 à P6 (#132, #134 à #138) |
| 1.0 (17) | 17 nov. | Notifications FOU-126 (#142, #143) ; non validé sur iPhone |
| 1.0 (21) | 18 nov. | Correctifs FOU-126 (#146 à #150) |
| 1.0 (22) | 21 nov. | Sécurité du suivi (#155) |
| 1.0 (23) | 21 nov. | Bandeau « Un fichier est disponible » (#156) |
| 1.0 (29) | 30 nov. | Guide « Avertir », mot de passe redemandé, dates d'Instagram lues (#179 à #188) |
| 1.0 (30) | 1er déc. | FOU-142 (#189) ; export de bout en bout OK sur iPhone le 3 déc. |
| 1.0 (32) | 3 déc. | Export guidé de la connexion à l'import (#192, #194) ; le « 31 » n'existe pas |
| 1.0 (34) | 6 déc. | Build 33 (#201) + fin d'abonnement Plus (#212) |
| 1.0 (36) | 6 déc. | iCloud (#218, #219), bandeau sans clignotement (#222) ; **build final**, 6 tests iPhone OK le 7 déc. |

## Décembre 2026

### 7 déc.
- #234 FOU-159 : nouveaux zieuteurs dans les écrans du site + page 2026-12-07-1016 en **stable**
- #232 FOU-159 : 8 poses du zieuteur refaites avec Gemini, mur dessiné (page + site)
- #230 FOU-156/157 : attente de l'export « il y a 3 j », boutons dorés Plus (page)
- #229 FOU-155 : « Mes pronostics » en mode sombre (page)
- #228 FOU-154 : accueil, 48K / 1,4M à partir de 10 000 (page)
- #227 FOU-153 : 5 petites anomalies (page)
- #226 FOU-152 : site vitrine sur zieuton.com, l'app garde sa page à la racine

### 6 déc.
- #224 Rond doré autour de la photo avec Plus (page)
- #222 Build 36 : bandeau sans clignotement + banc étage 4 (coque 36, FOU-144, FOU-135)
- #221 FOU-141 : textes blancs lisibles (page)
- #219 FOU-145 + FOU-149 : plus de « Est-ce bien le fichier ? », iCloud attendu 15 s (coque 35)
- #218 FOU-149 : un téléphone vide n'écrase plus la sauvegarde iCloud (page)
- #216 FOU-135 : autonomie, tournée de nuit (doc)
- #215 Ménage GitHub : 45 branches (script)
- #214 FOU-134 : canal stable = 2026-12-05-1616
- #213 FOU-105 : liste de tests du build 33 (doc)
- #212 FOU-128 : fin d'abonnement Plus vue au retour dans l'app (coque 34)

### 3 au 5 déc.
- #201 Build 33 : FOU-144, FOU-148, « C'est parti » + 7 corrections (coque 33)
- #203, #206, #207, #208, #209, #210, #211 : import un seul export à la fois, astuce d'alerte, « Mes imports », accessibilité, banc (page et tests)
- #202 FOU-135 : Claude peut pousser ses branches et tester sur le Mac (réglage)
- #191, #193, #195, #200 FOU-135 : banc de test bout en bout (tests)
- #192, #194 Build 31/32 : export guidé de la connexion à l'import (coque 32)
- #196 FOU-147 : détourage du zieuteur 3D (page) ; #198 nouvelle direction Zieuton Plus (page) ; #197, #199 listes de tests (doc)

### 23 nov. au 1er déc.
- #186 à #189 : guide « Avertir », mot de passe redemandé, conditions, fausses alertes (coque 28 à 30)
- #179, #181, #182 FOU-126/131 : builds 26 et 27, dates d'Instagram lues (coque)
- #183, #184, #185 FOU-135 : autonomie, schémas UML, oubli après 4 jours
- #172 à #176, #178, #180 FOU-119 : refonte « Bonbon prune » et zieuteur 3D (page)
- #175 FOU-126/131 : coque 25, rappels et toucher = vérification
- #177 Village retiré de la V1 (coque 25)
- #168 à #171 : écran d'ouverture
- #167 FOU-82 : médiateur CM2C (textes légaux)
- #162 à #165 : documents de suivi, refonte de l'attente, stable 2026-11-23-0034, 3 premiers écrans en 3D

## Novembre 2026

### 22 nov.
- #160 FOU-131 PR 2 : démo pendant l'attente, bulles du zieuteur, « Mon export » (page 2026-11-22-2329, fusionnée à 23 h 37, canal test seulement ; tests iPhone et stable à faire)
- #161 Nouveau planning : sortie le 15 déc. (doc)
- #159 Canal stable = page du 21 nov. (2026-11-21-1638), validée sur l'iPhone de Victor (FOU-126 / FOU-129)
- #158 Ménage : branches fusionnées supprimées, roadmap, handoff (doc, 21 nov. au soir)

### 21 nov.
- #157 Après un import : « Est-ce bien le fichier de ta demande ? » (page, FOU-126 / FOU-131)
- #156 Bandeau « Un fichier est disponible » redessiné quand « Télécharger » apparaît (coque, build 23, FOU-126)
- #155 Sécurité du suivi dans la coque, fin du suivi seulement sur preuve (coque, build 22, FOU-126)
- #154 La page ne dit plus « plus en attente » au démarrage (page, FOU-126)
- #153 La démo ne fait plus oublier la demande suivie (page, FOU-126)
- #152 Écrans après la demande d'export A, B, D, E et frise (page, FOU-131 PR 1)
- #151 Test obligatoire « page du build 17 » (test, FOU-126)

### 18 nov.
- #146 à #150 Correctifs du build 17 : lecture de la vraie liste d'Instagram, plus de faux « Touche Télécharger », demande du jour, cartes « Expire le » (coque build 21 + page + doc, FOU-126)

### 17 nov.
- #145 Résultats des tests Mac (doc) ; #144 plan de validation du build 17 + note Apple (doc, remplace #140 fermée) ; #143 page et #142 coque des notifications fiables (FOU-126, build 17)
- #141 « Voir la démo d'abord » sur la bienvenue, prénoms de démo au hasard (page, FOU-51)

### 16 nov.
- #131 Règles de collaboration Claude / ChatGPT (doc, FOU-122)
- #130 Écran « Zieuton en haut, Instagram en bas » + bandeau cookies (page + coque, FOU-121)
- #129 « Faisons connaissance » supprimé, plan avant Instagram allégé (page, FOU-121)
- #128 Bienvenue qui s'affiche petit à petit (page, FOU-121)

### 15 nov.
- #127 Liste des 8 branches fusionnées à supprimer (FOU-120)
- #126 Plan clair avant Instagram, flèche corail, fenêtre « C'était moi » (page + coque, FOU-118)
- #125 Page zieuton.com/potes (FOU-117)
- #124 Code de sécurité raté et fichier « En attente » mieux gérés (coque, FOU-115)
- #123 Notes pour l'examinateur Apple (doc, FOU-111)
- #122 Déclaration de confidentialité Apple pour la date de sauvegarde iCloud (coque, FOU-104)

### 12 nov.
- #121 Mur devant le zieuteur de la roue, or réservé à Plus (page, FOU-102/103)
- #120 Village en canal stable (FOU-78)
- #116 Prévenu dès que le fichier Instagram est prêt (coque, FOU-100)

### 10 nov.
- #119 Village plus détaillé (FOU-108) ; #117 village sur une île (FOU-106) ; #115 village dans la page Jeux (FOU-78)
- #118 Action de nettoyage des branches (FOU-45)
- #114 GitHub Pages (secours) ne fait plus échouer la publication (FOU-97)
- #113 Adresse, SIRET, réclamations dans les textes légaux (FOU-68)
- #112 Pages Aide, Confidentialité, Conditions, Mentions légales sur zieuton.com (coque, FOU-93)
- #111 Build 4 : mises à jour prises sur zieuton.com, GitHub en secours (coque, FOU-92)
- #110 Publication aussi sur Cloudflare Pages (FOU-90)

### 7 nov.
- #109 Canal stable = page du 6 nov. 16h33 (FOU-76)
- Suspension du compte GitHub (FOU-80), levée le 10 nov.

### 6 nov.
- #108 Graphiques à dérouler et 8 nouveaux (FOU-74/75) ; #107 écran doré après achat (FOU-73) ; #106 Réglages sobres (FOU-71) ; #105 « Faisons connaissance » (FOU-69, retiré le 16 nov.)
- #104 Textes légaux à jour (FOU-34)
- #103 La CI vérifie les numéros de version (FOU-44) ; #102 page signée (coque, FOU-29) ; #98 canaux test / stable et retour automatique (coque, FOU-28)
- #101 Code mort Drive / Gmail retiré (FOU-43) ; #100 données versionnées, copie légère pour gros comptes (FOU-39/40)
- #99 Journal d'erreurs, « Envoyer un rapport », note Apple (FOU-30/32)
- #97 SPEC + CLAUDE.md (FOU-27) ; #96 tests d'import + CI (FOU-26)
- #92 Bandeau ne demande plus le mot de passe sur la page des cases (FOU-35)

### 5 nov.
- #93 à #95 Écrans d'attente du premier export (corail et lilas)
- #91 Gros bouton « Télécharger mon export »

### 4 nov.
- #90 Projet Xcode réglé sur l'équipe de Victor
- #89 Notifications même si le bandeau s'est trompé, textes iCloud
- #88 Pastilles Demander / Attendre / Télécharger cliquables ; #87 « Voir les offres » si Plus actif
- #86 Bandeau reconnaît le résumé sans titre (coque) ; #85 menu photo natif (coque)
- #84 Prix dans la monnaie de l'App Store
- #83 Sauvegarde iCloud, page rangée dans l'app, site Safari fermé, plus de clic auto sur « Télécharger » (coque)
- #82 Prix 2,99 / 14,99 / 29,99 € et comptes 2–3
- #73 à #77 (d'après la mémoire) : libellés des comptes, gratuit au premier compte, bandeau corrigé après les vidéos de Victor

### 1er au 3 nov. (d'après la mémoire)
- #33 Arrivée autonome ; #34 notifications détaillées ; #36 à #38 multi-comptes ; #39 carte « Mettre à jour » épurée ; #69 notification « sûrement prête » ; #70 clic auto sur « Télécharger » (retiré le 4 nov.)
- #28 Renommage en Zieuton ; #22 Zieuton Plus (StoreKit 2) ; #21 confidentialité et préparation TestFlight ; #16 à #19 notifications d'export ; #4 écran d'ouverture, hors ligne, vibrations
- 1er nov. : coque iPhone créée (Xcode, WKWebView) ; mini-jeux et pages en swipe

## Octobre 2026 (d'après la mémoire)

- 26 oct. : premier outil « Abo Insta » (script Python + page locale, SQLite).
- 27 oct. : version téléphone en artefact claude.ai (historique stocké en ligne).
- 28 oct. : virage vers une app propre hébergée sur GitHub Pages ; carte « Export de la semaine ».
- 29–31 oct. : analyse juridique, concurrents, choix du nom « Zyeuto ».

## Régressions connues

- Détection d'un export « Année dernière » : corrigée le 3 nov., revue chez les testeurs le 15 nov. (BUG-04).
- Note examinateur Apple possiblement périmée après #129 (BUG-08).
