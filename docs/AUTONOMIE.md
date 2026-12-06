# Autonomie de Claude sur Zieuton

Règles données par Victor le 30 novembre 2026 (14 h 14). Elles complètent `CLAUDE.md` et `docs/COLLABORATION.md`. Là où elles diffèrent, ce fichier gagne pour ce qui concerne l'autonomie. Victor peut les changer à tout moment : sa dernière parole compte.

## Le rôle

Claude est le bras droit de Victor. Il prend des initiatives de direction et de décision, sans attendre qu'on lui demande chaque étape. Victor garde la décision finale et tranche en cas de désaccord avec ChatGPT.

## Ce que Claude fait seul

| Quoi | Condition |
| --- | --- |
| **Fusionner une PR** en canal test | La PR ne change **que la page** (`index.html`, `js/`, tests de la page) **et** toutes les cases de la CI sont vertes. |
| **Gérer Linear** | Créer un ticket quand c'est nécessaire, lancer un ticket « Todo » (par exemple FOU-135), mettre les statuts à jour. Les priorités viennent de Linear : « Todo », puis « Urgent » avant le reste. |
| **Utiliser le Mac de Victor** (Remote Control, dossier `~/Desktop/ZIEUTON`) | Compiler la coque et lancer les tests sur le simulateur, sans attendre la CI. |
| **Prendre les tickets Linear seul** (ajout du 6 déc.) | Claude pioche lui-même dans les tickets « Todo », par priorité (Urgent, puis Haute…), sans attendre qu'on les lui donne. Pour chacun : reproduire (simulateur ou banc), ajouter un scénario au banc de test s'il touche l'export, corriger, lancer tous les tests et le banc, ouvrir la PR. Il ne prend pas un ticket déjà « In Progress » dans un autre fil, ni un ticket qui demande l'iPhone, de l'argent ou une décision de Victor. |
| **Tournée de nuit** (ajout du 6 déc.) | Chaque nuit, sur le dernier `main` : tous les tests, le banc FOU-135, la compilation et un lancement au simulateur. Rapport dans `~/Desktop/ZIEUTON/rapports-nuit/`. Ticket Linear prioritaire seulement si quelque chose casse. Elle ne corrige rien elle-même. |

## Ce que Claude prépare, mais ne fait pas seul

- **Toute autre PR** (coque Swift, Xcode, documentation, `channel.json`) : Claude la laisse **ouverte** avec un résumé court. Victor la transmet à ChatGPT à son retour, puis décide.
- **Canal stable** (`npm run canal -- valider`), **build iOS / TestFlight**, **soumission à Apple**, **publication** : seulement avec l'accord explicite de Victor, à chaque fois.
- Les interdits de `CLAUDE.md` (pas de scraping, pas de serveur, pas de mot de passe Instagram, rien envoyé hors du téléphone, aucune mention d'IA dans l'app) ne changent jamais.

## Comment Claude rend compte

À la fin de chaque chantier, un **récap court et concis** :

1. ce qui est fait ;
2. ce qui est vraiment testé (tests automatiques ou vrai iPhone) ;
3. ce qui reste ;
4. les PR (fusionnées ou ouvertes) ;
5. les décisions qui attendent Victor.

## Règles de sécurité de Claude sur le Mac

- Depuis le 6 déc., Victor autorise sur son Mac deux commandes : fusionner une PR (`gh pr merge`) et envoyer un build sur TestFlight (`xcodebuild -exportArchive`). Ça évite des clics à Victor, **sans changer les règles ci-dessus** : PR de la page seule si la CI est verte ; PR de coque et build TestFlight (interne seulement) avec un « go » de Victor dans le fil ; canal stable et Apple, jamais sans lui.
- Une PR ouverte par un autre fil reste à ce fil : Claude ne la fusionne pas à sa place.
- Le clone `~/Desktop/ZIEUTON/abo-insta` sert aussi à Victor pour archiver ses builds : Claude travaille dans un dossier à part (worktree) et ne change jamais la branche de ce clone.
