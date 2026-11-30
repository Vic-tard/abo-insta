# Build 27 : lecture des dates d'Instagram (FOU-126, FOU-131)

Version à installer : **build 27** (CURRENT_PROJECT_VERSION 27, ZYEUTO_APP 13 inchangé). La page ne change pas.

## Pourquoi

Test iPhone du build 26 (30 nov., 12 h 19) : demande partie, ligne « En attente · Demandée le 30/11/2026 » à l'écran, mais retour sur « Vérifions ta demande » (B1 en échec). Le diagnostic copié disait « 2 prêts (expire sans date, sans date) » et « 1 en attente lues… ligne du jour vue false ».

Cause, reproduite sur une page reconstituée (`tests/lecteur/pages/liste-30nov.html`) : chez Instagram, la date est la **2e ligne d'un même bloc** (« Exporter vers Appareil · Une fois · JSON » puis, à la ligne, « Demandée le 30/11/2026 »). Le lecteur ne cherchait la date qu'au **début** d'un bloc : il ne trouvait aucune carte, passait à la lecture de secours, et coupait le texte à 160 caractères juste avant la date (« …json demandée »). Sans date, la règle du build 26 (prudente) disait « à vérifier ».

Effet en chaîne : sans carte reconnue, la liste n'était lue que si « Créer une exportation » était visible. Liste défilée jusqu'à « En attente » = plus rien de lu, et le bandeau repassait de « une demande est déjà là » à « Touche Créer une exportation ».

## Ce qui change

1. **La date est cherchée ligne par ligne** dans chaque bloc (et plus seulement au début), caractères invisibles retirés. La carte reste le plus petit bloc autour de cette date qui a un bouton : une date n'est jamais rattachée à un bouton voisin.
2. **Une demande déjà vue reste vue** : le bandeau ne repasse plus à « Créer une exportation » quand la liste défile.
3. **Diagnostic plus parlant** : le début du texte de chaque ligne lue (90 caractères, pseudo remplacé par « compte »), à la sortie d'Instagram et pendant la vérification cachée.

Les règles de preuve (référence, plus haut fichier, ambiguïté) ne changent pas.

## Tests automatiques (faits ici)

- `npm test` : 72/72. `npm run test:lecteur` : 232/232, dont la page du 30 nov. (date en 2e ligne avec marques invisibles, et date dans son bloc). Avec l'ancien lecteur, la page du 30 nov. échoue exactement comme sur l'iPhone.
- Tests Swift (cas 44 : la carte du 30/11 lue avec sa date = confirmée ; la ligne coupée du build 26 = à vérifier) et compilation Xcode : dans la CI Mac.

## À vérifier sur l'iPhone (build 27)

Mêmes étapes B1 à B6 que `docs/VALIDATION-BUILD-26.md`. Pour B1 : demande, retour dans Zieuton → « Instagram prépare ta liste », jamais « Vérifions ta demande ». Puis « Copier le diagnostic » : la ligne « lignes en attente lues » doit commencer par « en attente · demandée le … ».

## Complément page (30 nov., 13 h, sans build)

Test du build 27 à 12 h 58 : la demande de 12 h 19 était déjà PRÊTE (3e fichier « Expire le 04/12/2026 », plus de ligne « En attente »). Depuis « Vérifions ta demande », « Vérifier dans Instagram » ouvrait la liste en **mode demande**, qui ne cherche que des lignes « En attente » : il n'en trouvait aucune et le bandeau disait « Touche Créer une exportation ».

Correctif (page seule, canal test) : depuis une demande à vérifier, « Vérifier dans Instagram » ouvre la liste en **mode récupérer**, comme « Vérifier mon export ». La coque y confirme la demande si sa carte « En attente » du jour est là (coque 25), et sinon montre « Un fichier est disponible » / « Vérifie la date » si un fichier est là. Jamais « Créer une exportation ». L'import revérifie la date du fichier.
