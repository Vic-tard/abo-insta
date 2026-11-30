# Build 26 : suivi des exports, compléments (FOU-126, FOU-131)

Version à installer : **build 26** (CURRENT_PROJECT_VERSION 26, ZYEUTO_APP 13), page BUILD 2026-11-29-1230 (canal test).

## Ce qui change

1. **« Prêt » = le plus haut fichier** (règle de Victor, 27 nov.) : plus aucune ligne « En attente » dans la liste, puis le fichier le plus haut qui peut être le sien, revu identique 2 s plus tard. L'import revérifie le fichier.
   **Sécurité (relecture du 30 nov.)** : cette règle ne s'applique que si Zieuton a lu la liste pendant que la demande était « En attente » (la référence) ET qu'au moins un fichier possible est arrivé depuis. Sans référence, un ancien export du même jour (même date d'expiration) pourrait passer pour le nouveau : Zieuton dit alors « Un fichier est disponible chez Instagram, vérifie sa date », jamais « prêt ». Même prudence quand deux demandes indiscernables ont été vues : l'ordre ne prouve pas lequel est le sien, donc « à vérifier », sans date attribuée.
2. **« Copier le diagnostic »** (Réglages → Aide et confidentialité) : met dans le presse-papiers l'état du suivi et le journal des vérifications (lancée, page chargée, liste lue avec ses nombres et ses dates d'expiration, échec, 12 s écoulées, verdict, plan B, notification touchée). Ni pseudo, ni texte des lignes d'Instagram. Rien n'est envoyé. Caché avec une coque plus ancienne.
3. **Plan B** : une notification touchée, la vérification cachée ne lit rien (verdict « inconnu ») : Zieuton affiche « Je n'ai pas pu regarder en cachette : je t'ouvre ta liste Instagram. » et ouvre la liste à l'écran (comme « Vérifier mon export »). Hors ligne : pas de plan B, la carte dit « Pas de connexion internet » + « Réessayer ». Rien n'est jamais touché à la place de l'utilisateur.
4. **La carte ne recule plus** : une vérification sans réponse claire (lecture impossible, reconnexion, hors ligne) laisse « Instagram prépare ta liste » et ajoute la raison avec « Réessayer » ou « Se reconnecter à Instagram ». Seul un fichier peut-être prêt donne « Export à vérifier ».
5. **Retour d'Instagram sans écran D** : cause trouvée dans le code. La demande n'était « prouvée » que si Zieuton avait VU la touche « Commencer l'exportation ». Quand la touche n'était pas reconnue, la nouvelle ligne « En attente · Demandée le 27/11/2026 » ne suffisait pas : retour sur « Vérifions ta demande ». Maintenant, une ligne « En attente » de plus qu'avant le parcours, datée d'aujourd'hui, suffit. Une ancienne ligne (autre jour) reste « à vérifier ». Et toucher « Commencer » fige la référence même si l'écran du résumé n'a pas été reconnu. Le journal note chaque sortie d'Instagram (touche vue, ligne du jour, référence) pour confirmer.

## Tests automatiques (faits ici)

- `npm test` : 72/72. `npm run test:lecteur` : 230/230 (dont `tests/page/build26-diag-planb.test.mjs` et `tests/page/carte-export.test.mjs`).
- `check-syntax`, `sync-core --check`, `check-versions`, `check:page` : OK.
- Tests Swift (`tests/ios/ExportProofTests.swift`, cas 4, 42 et 43 : faux « prêt » d'un ancien export du même jour) et compilation Xcode : dans la CI Mac.

## À vérifier sur l'iPhone de Victor (build 26)

| # | Étapes | Attendu |
|---|---|---|
| B1 | Demander un export dans Zieuton, revenir | « C'est demandé » / « Ton export se prépare », jamais « Vérifions ta demande » |
| B2 | Réglages → Aide → « Copier le diagnostic », coller dans Notes | Texte « Diagnostic Zieuton », état du suivi, journal ; aucun pseudo |
| B3 | Toucher un rappel, Zieuton fermé | « Vérification en cours… » puis résultat ; si rien n'est lu : message puis la liste Instagram s'ouvre |
| B4 | Mode avion, « Réessayer » | Carte toujours « Instagram prépare ta liste », ligne « Pas de connexion internet » + « Réessayer » |
| B5 | Fichier prêt, rien en attente, ouvrir la liste dans Zieuton | « Ton export est prêt 🎉 », « Récupérer mon export » |
| B6 | Après B3, « Copier le diagnostic » et me l'envoyer | Je lis pourquoi la vérification cachée a échoué |
