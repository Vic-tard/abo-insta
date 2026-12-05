# FOU-135 : le suivi de l'export, en schémas, et le banc de test bout en bout

Phase 1 (30 nov. 2026) : diagnostic, schémas et plan du banc. Mise à jour le 30 nov. au soir : 5 cas vus au simulateur ajoutés (G1 à G5), R1 corrigé (PR #185), décisions de la section 9 prises (Victor a demandé à Claude d'avancer en autonomie). Relecture ChatGPT du 30 nov. (révision adb40a5 contre 272117c) intégrée : retour de « Vérifier dans Instagram », seuil exact des 96 h, faux « prêt » (E19 à E23), G2, V6, numéros de build, et 3 familles de scénarios ajoutées (reprise, fins refusées, notifications refusées).

État du code décrit : `main` au commit 272117c (#182), coque 27 (`ZYEUTO_APP` 13), page `BUILD` 2026-11-30.

## 1. Le diagnostic en une phrase

Le suivi de l'export est un **petit système distribué** : quatre acteurs gardent chacun leur propre idée de « où en est la demande », et ne se parlent que par messages. Chaque bug de novembre est né à une frontière entre deux acteurs, et aucun test ne fait aujourd'hui traverser **toutes** les frontières d'un coup. Seul l'iPhone de Victor le fait.

| Bug trouvé sur iPhone | Frontière en cause |
| --- | --- |
| 17 nov. : liste dans une fenêtre, date dans la carte | Instagram → lecteur |
| 18 nov. : « Expire le » au lieu de « Demandée le » | Instagram → lecteur → preuve « prêt » |
| 21 nov. : la démo efface le suivi (#153) | page → coque |
| 21 nov. : bon .zip importé mais « se prépare » reste | fichier → page → coque |
| 27 nov. : retour sur « Vérifions ta demande » | lecteur → preuve de demande |
| 30 nov. 12 h 19 : dates non lues (2e ligne d'un bloc) | Instagram → lecteur |
| 30 nov. 12 h 58 : « Vérifier » mène à « Créer une exportation » | page → coque (mauvais mode) |

## 2. Qui garde quoi (diagramme de composants)

```mermaid
flowchart LR
  subgraph iPhone["iPhone (tout reste ici)"]
    direction LR
    P["Page index.html<br/>localStorage abo-prefs<br/>requestedAt, requestUnsure,<br/>requestExisting, readyAt,<br/>requestKept, requestAcct<br/>(attente : 5 jours sur 272117c,<br/>96 h depuis #185)"]
    C["Coque : ExportWatcher<br/>UserDefaults zy.export.*<br/>requested, unsure, ready, day,<br/>baseline, signature, ambiguous,<br/>acct, endedFor<br/>(attente et reprise : 96 h)"]
    M["Fenêtre Instagram<br/>MetaViewController<br/>en mémoire : ExportProof,<br/>touche vue, à vérifier"]
    V["Vérification cachée<br/>(WKWebView invisible, 12 s)"]
    N["iOS : notifications<br/>zy-asked, zy-r15, zy-r1h,<br/>zy-r4h, zy-r24h, zy-ready"]
    L["Lecteur LECTEUR-INSTAGRAM<br/>(même script partout)"]
  end
  I[("Instagram<br/>liste des exports<br/>(seule vérité)")]
  P -- "meta (mode demande / récupérer)<br/>exportEnded, exportResume,<br/>watch, notif, diag" --> C
  C -- "zyeutoMeta(requested, unsure,<br/>confirmed, ready, check, planB...)<br/>zyeutoWatch, zyeutoWatchInfo" --> P
  C --> M
  C --> V
  M --> L
  V --> L
  L -- "lignes « En attente »,<br/>lignes « Télécharger »" --> I
  C -- "programme / retire" --> N
  N -- "touchée → openCheck" --> C
```

Ce qu'il faut retenir :
- **Instagram est la seule vérité**, et Zieuton ne la voit qu'à travers le **lecteur** (un script qui lit le texte de la page). Toutes les décisions (demande prouvée, fichier prêt) dépendent de ce qu'il lit.
- **La page et la coque ont chacune leur mémoire.** Elles doivent rester d'accord ; c'est le rôle de `exportEnded` / `exportResume` / `watch` (sécurité du suivi, build 22).
- **iOS décide seul** quand une notification s'affiche et s'il réveille Zieuton en arrière-plan (rarement). Seuls les rappels programmés à l'avance arrivent à coup sûr.

## 3. La vie d'une demande (diagramme d'états, côté coque)

```mermaid
stateDiagram-v2
  state "Aucune demande" as Aucune
  state "Parcours dans Instagram" as Parcours
  state "Prouvée" as Prouvee
  state "Déjà en cours" as Deja
  state "À vérifier (écran D)" as AV
  state "En attente" as EnAttente
  state "Fichier disponible, à vérifier" as Dispo
  state "Prête" as Prete
  state "Terminée" as Fin
  state "Expirée" as Exp
  [*] --> Aucune
  Aucune --> Parcours : « Mettre à jour » (mode demande)
  state Parcours {
    state "Liste lue (référence)" as ListeLue
    state "Résumé (référence figée)" as Resume
    state "« Commencer » touché" as Touche
    [*] --> ListeLue
    ListeLue --> Resume
    Resume --> Touche
  }
  Parcours --> Prouvee : 1 ligne « En attente » de plus, du jour
  Parcours --> Deja : une ligne « En attente » était déjà là
  Parcours --> AV : signe de demande sans preuve
  Parcours --> Aucune : sortie sans aucun signe
  AV --> Prouvee : carte du jour lue (confirmed) ou « Oui, c'est ma demande »
  Deja --> EnAttente
  Prouvee --> EnAttente : rappels 15 min, 1 h, 4 h, 24 h
  state EnAttente {
    state "Sans référence" as SansRef
    state "Avec référence (2 lectures à 2 s)" as AvecRef
    [*] --> SansRef
    SansRef --> AvecRef
  }
  EnAttente --> Prete : ReadyProof « prêt »
  EnAttente --> Dispo : « Télécharger » lu sans preuve
  Dispo --> Prete : preuve trouvée plus tard
  Prete --> Fin : .zip daté après la demande (imported) ou « Oui, c'est le bon export »
  EnAttente --> Fin : « Refaire quand même », « Tout effacer » (cleared)
  EnAttente --> Exp : 96 h après la demande (plus d'attente ni de reprise)
  Fin --> [*]
  Exp --> [*]
```

**Le seuil de 96 h, précisément.** La coque arrête de considérer la demande en attente à 96 h (`ExportWatcher.isWaiting`) et refuse sa reprise dès ce seuil (`WatchSync.resumeAccepted`, `maxAge`). Sur la référence auditée (272117c), la page l'affichait encore en attente jusqu'à 5 jours ; depuis #185, elle s'arrête aussi à 96 h (`reqPending`, `maybeResume`). Le seuil **n'efface rien** : ni les réglages de la page, ni les clés de la coque. Il arrête seulement l'attente, les vérifications et la reprise. Un état déjà « prêt » côté coque a sa propre règle : `isReady` ne dépend pas de l'âge, il reste vrai jusqu'à la fin explicite du suivi (`clear`).

Règles qui ne bougent jamais (déjà dans le code, à garder vraies dans chaque scénario du banc) :
1. **Jamais « prêt » sans preuve** lue chez Instagram. Un vieux fichier ne passe jamais pour le nouveau.
2. **Jamais « C'est demandé » sans preuve.** Une demande « à vérifier » est suivie (rappels), mais avec des textes prudents.
3. **Une demande prouvée n'est jamais rétrogradée** en « à vérifier ».
4. **Seule une raison explicite termine le suivi** (import daté après la demande, effacement confirmé, 4 jours).
5. **Rien n'est touché dans Instagram à la place de l'utilisateur** ; rien ne quitte le téléphone.

## 4. Ce que voit l'utilisateur (diagramme d'états, côté page)

```mermaid
stateDiagram-v2
  state "Départ : Zieuton en haut, Instagram en bas" as Depart
  state "A · C'est parti !" as A
  state "B · Ton export se prépare" as B
  state "C · Démo" as C
  state "D · Vérifions ta demande" as D
  state "E · Ton export est prêt !" as E
  state "Import du fichier" as Import
  state "Question : est-ce bien le fichier de ta demande ?" as Q
  state "Accueil à jour" as Accueil
  [*] --> Depart
  Depart --> A : requested (nouvelle)
  Depart --> B : requested (déjà en cours), sans A
  Depart --> D : unsure
  A --> B : « Continuer dans Zieuton »
  B --> C : « Découvrir Zieuton »
  C --> B : « Mon export »
  D --> D : « Vérifier dans Instagram » (mode récupérer), retour sans preuve
  D --> B : confirmed (carte « En attente » du jour lue)
  D --> E : ready (fichier identifié par ReadyProof)
  B --> E : ready
  C --> E : ready (bandeau prêt pendant la démo)
  E --> Import : « Récupérer mon export », l'utilisateur touche Télécharger
  Import --> Accueil : le .zip prouve la demande
  Import --> Q : date incertaine
  Q --> Accueil : Oui
  Q --> B : Non / Je ne sais pas
  B --> Depart : « Refaire la demande » (confirmé)
```

A = « C'est parti ! », B = « Ton export se prépare », C = démo, D = « Vérifions ta demande », E = « Ton export est prêt ! ». La carte de l'accueil prend les mêmes états (« Instagram prépare ta liste », « Export à vérifier »).

## 5. Les échanges dans le temps (diagrammes de séquence)

### 5a. La demande

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant P as Page
  participant C as Coque
  participant M as Fenêtre Instagram + lecteur
  participant I as Instagram
  participant N as iOS (notifications)
  U->>P: « Mettre à jour »
  P->>C: meta {mode: demande, acct}
  C->>M: ouvre la fenêtre
  M->>I: liste des exports
  I-->>M: lignes « En attente » (avant)
  Note over M: ExportProof.saw → référence
  U->>I: réglages, « Commencer l'exportation »
  Note over M: référence figée, touche vue
  I-->>M: liste : 1 ligne « En attente » de plus, du jour
  M->>C: onRequested(existing, today)
  C->>P: zyeutoMeta('requested')
  C->>N: zy-asked + rappels 15 min / 1 h / 4 h / 24 h
  P-->>U: écran A puis B
  alt sortie sans preuve, mais signe de demande
    M->>C: onLeftUnsure(today)
    C->>P: zyeutoMeta('unsure')
    C->>N: rappels « Vérifie ta demande »
    P-->>U: écran D
  end
```

### 5b. L'attente (app ouverte, fermée, notification touchée)

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant P as Page
  participant C as Coque
  participant V as Vérification cachée + lecteur
  participant I as Instagram
  participant N as iOS
  loop toutes les 30 s, app ouverte
    C->>V: check (12 s max)
    V->>I: liste des exports
    I-->>V: lignes
    V-->>C: verdict (en attente / prêt / à vérifier / hors ligne / connexion / inconnu)
    C->>P: zyeutoWatch(état)
  end
  Note over C,N: app fermée : iOS réveille rarement Zieuton (BGAppRefresh), rien n'est promis
  N-->>U: rappel 15 min (programmé dès la demande)
  U->>N: touche le rappel
  N->>C: openCheck
  C->>P: zyeutoMeta('home'), zyeutoMeta('check')
  P-->>U: « Vérification en cours… »
  C->>V: check
  alt rien n'a pu être lu
    C->>P: zyeutoMeta('planB')
    P->>C: meta {mode: récupérer}
  else hors ligne
    C->>P: zyeutoWatch('offline') → « Pas de connexion » + Réessayer
  end
```

### 5c. Le fichier prêt, l'import, la fin

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant P as Page
  participant C as Coque
  participant V as Lecteur (caché ou fenêtre)
  participant I as Instagram
  participant N as iOS
  V->>I: liste
  I-->>V: plus de « En attente », 1 fichier « Expire le … » de plus
  Note over V,C: ReadyProof : relu identique 2 s plus tard
  V-->>C: prêt
  C->>N: retire les rappels, zy-ready « Ton export est prêt 🎉 »
  C->>P: zyeutoMeta('ready')
  P-->>U: écran E
  U->>P: « Récupérer mon export »
  P->>C: meta {mode: récupérer}
  U->>I: touche lui-même « Télécharger »
  I-->>C: .zip
  C->>P: fichier
  Note over P: importVerdict : proves / old / unsure
  alt proves (heure UTC du .zip après la demande + vu prêt)
    P->>C: exportEnded {imported}
    C->>N: tout retiré
  else old ou unsure
    P-->>U: demande gardée, ou question Oui / Non / Je ne sais pas
  end
```

## 6. Points où la page et la coque peuvent ne plus être d'accord

C'est la liste que le banc doit surveiller en priorité. **[Vérifié]** = lu dans le code ; **[À prouver]** = risque que le banc confirmera ou écartera.

| # | Désaccord possible | Statut |
| --- | --- | --- |
| R1 | Sur 272117c : la coque arrête l'attente et refuse la reprise à 96 h, la page affichait encore l'attente jusqu'à 5 jours. Entre 96 h et 5 jours, la page montrait B alors que la coque ne vérifiait plus rien et refusait la reprise. | **Corrigé** par #185 (page seule, canal test) : la page arrête l'attente et ne demande plus de reprise à 96 h. Rien n'est effacé. Test `tests/page/quatre-jours.test.mjs` |
| R2 | Toutes les décisions passent par le lecteur. Si Instagram change un mot (« En attente », « Télécharger », « Expire le ») ou la place de la date, tout tombe en « inconnu » sans alerte visible. | [Vérifié] : cause des bugs du 17, 18 et 30 nov. |
| R3 | App fermée, le « prêt » n'arrive que si iOS réveille Zieuton : en pratique, seuls les rappels arrivent. | [Vérifié], limite connue sans serveur |
| R4 | L'iPhone peut avoir une page du canal stable plus ancienne que la coque (ou l'inverse). Un évènement inconnu est ignoré en silence. | [À prouver] par une matrice de versions |
| R5 | L'heure de la demande est notée deux fois (page et coque) ; elles doivent rester à moins de 2 min pour que `exportEnded` soit accepté. | [Vérifié], cas limites [À prouver] |
| R6 | Une vérification cachée dure 12 s ; si l'utilisateur ouvre Instagram pendant ce temps, deux lecteurs tournent. | [À prouver] |
| R7 | Multicompte : une demande du compte 1, l'écran du compte 2. | Couvert par les tests de la page, pas de bout en bout |

## 7. Le banc de test bout en bout (proposition)

### Principe

Un **scénario** est écrit une seule fois, en clair, et rejoué à tous les étages. Il décrit le temps qui passe et ce qui arrive :

```json
{
  "id": "E20",
  "titre": "Prêt, avec un ancien export du même jour",
  "etapes": [
    { "t": "0:00", "instagram": ["prêt · Expire le 04/12/2026"], "note": "ancien export du même jour, déjà là avant la demande" },
    { "t": "0:00", "utilisateur": "demande" },
    { "t": "0:01", "instagram": ["en attente · Demandée le 30/11/2026", "prêt · Expire le 04/12/2026"], "note": "référence : 1 fichier possible" },
    { "t": "0:10", "instagram": ["prêt · Expire le 04/12/2026", "prêt · Expire le 04/12/2026"], "note": "1 fichier de plus, relu 2 s plus tard" },
    { "t": "0:15", "notification": "touchée" }
  ],
  "attendu": { "coque": "prête", "page": "E", "notifications": ["zy-ready"], "jamais": ["prêt sans la référence", "date attribuée si les deux fichiers sont indiscernables"] }
}
```

Chaque scénario peut aussi être rejoué avec des **variantes d'Instagram** (français, anglais, date sur la 2e ligne, caractères invisibles, liste dans une fenêtre, liste défilée, mot inconnu) : c'est ce qui attrape les bugs du type « 30 nov. ».

### Les étages (tout tourne en local, rien n'est envoyé)

| Étage | Ce qui est vrai | Ce qui est simulé | Où ça tourne | Vitesse |
| --- | --- | --- | --- | --- |
| **1. Lecteur** | le vrai script `LECTEUR-INSTAGRAM` | les pages d'Instagram, fabriquées à partir du scénario et de ses variantes | Chromium, CI GitHub (Linux) | secondes |
| **2. Cerveau de la coque** | `ExportProof`, `ReadyProof`, `WatchSync`, `NoticePlan` et une nouvelle « machine du suivi » qui reprend les décisions d'`ExportWatcher` sans iOS | l'horloge, iOS, le stockage | Swift, CI Mac + Mac de Victor | secondes |
| **3. Page** | le vrai `index.html` | une fausse coque qui rejoue les messages produits par l'étage 2 | Chromium, CI Linux | secondes |
| **4. App complète** | l'app compilée, WKWebView, notifications du simulateur | Instagram remplacé par des pages locales, **seulement dans une version de test** (jamais dans l'app envoyée à Apple) | simulateur iOS sur le Mac de Victor | minutes |
| **5. Vrai Instagram** | tout | rien | iPhone de Victor | court : 1 à 3 cas par build |

Les étages 1 à 3 s'enchaînent : la sortie de l'un est l'entrée du suivant. Un scénario traverse donc **Instagram → lecteur → coque → notifications → page → coque** sans iPhone. L'étage 4 vérifie que les morceaux sont bien branchés dans la vraie app. L'étage 5 reste nécessaire, mais devient une courte vérification au lieu d'être le seul filet.

### Boucle d'apprentissage

Chaque nouveau bug vu sur iPhone suit le même chemin : « Copier le diagnostic » → une nouvelle page reconstituée (variante) → un nouveau scénario qui échoue → correctif → le scénario reste dans le banc pour toujours.

### Ce que la phase 2 changera dans le code (pour estimer)

- Nouveau dossier `tests/banc/` (scénarios, générateur de pages d'Instagram, lanceur). Tests seulement.
- Coque : sortir les décisions d'`ExportWatcher` dans une structure testable (`WatchMachine`, dans le bloc EXPORT-PROOF), sans changer le comportement. **Demande un build** (numéro non attribué tant que ce build n'est pas décidé).
- Coque : une option de **test** (simulateur seulement) qui remplace l'adresse d'Instagram par des pages locales et accélère l'horloge. Absente de l'app envoyée à Apple.
- Page : aucun changement prévu.

## 8. Les scénarios (liste à valider)

**La demande**

| N° | Scénario | Attendu |
| --- | --- | --- |
| E01 | Demande normale : touche vue, nouvelle ligne du jour | A puis B ; rappels 15 min, 1 h, 4 h, 24 h |
| E02 | Touche pas vue, nouvelle ligne du jour | Prouvée quand même (build 26), A puis B |
| E03 | Une ancienne ligne (autre jour) arrive en retard | D, jamais A |
| E04 | Une demande du jour était déjà là avant | B « Une demande d'aujourd'hui est en cours », pas de A, pas de doublon |
| E05 | Demande faite dans l'app Instagram, hors Zieuton | Aucun suivi ; « Vérifier » dit « Un fichier est disponible », jamais « prêt » |
| E06 | Instagram fermé sans aucun signe | Rien de noté, retour au départ |
| E07 | Mot de passe / code de sécurité redemandé pendant la demande (vidéo du 21 nov.) | Prouvée ou D, jamais « prêt » |
| E08 | Partie avec « Année dernière » ou HTML | Avertissement, sans refaire à sa place |

**L'attente**

| N° | Scénario | Attendu |
| --- | --- | --- |
| E09 | App ouverte 10 min, toujours en attente | B, vérification toutes les 30 s, aucun rappel affiché |
| E10 | App fermée, rappel 15 min touché, toujours en attente | « Vérification en cours… » puis B « pas encore » |
| E11 | Rappel touché, la vérification cachée ne lit rien | Plan B : la liste s'ouvre à l'écran |
| E12 | Hors ligne | « Pas de connexion internet » + Réessayer ; la carte ne recule pas |
| E13 | Instagram demande de se reconnecter pendant la vérification | « Se reconnecter à Instagram » ; jamais « prêt » |
| E14 | D, puis la vérification lit la carte « En attente » du jour | B « Instagram a bien ta demande ✓ », rappels gardés |
| E15 | App tuée de force puis rouverte, pendant l'attente | B, rappels toujours programmés |
| E16 | Démo ouverte et quittée 3 fois pendant l'attente | Suivi intact |
| E17 | Compte 2 affiché pendant la demande du compte 1 | Rien n'est annulé ; retour au compte 1 : B |
| E18 | Juste avant 96 h (95 h 59) puis au seuil (96 h) | Avant : attente des deux côtés, reprise possible. Au seuil : page et coque arrêtent l'attente, aucune reprise demandée ni acceptée, rien n'est effacé |
| E18b | Après 96 h, la demande est encore « En attente » chez Instagram | Nouvelle détection au retour dans Instagram (« une demande est déjà là », suivi neuf, sans écran A) ; ce n'est jamais la reprise de l'ancien suivi local |

**Le fichier prêt**

| N° | Scénario | Attendu |
| --- | --- | --- |
| E19 | Fichier prêt, seul dans la liste, référence lue pendant l'attente | Prêt par la preuve : exactement 1 fichier possible de plus que la référence, même empreinte, relu identique 2 s plus tard (ou, à défaut, plus aucune « En attente » et le plus haut fichier possible, avec référence). Notification « prêt », E, « Récupérer mon export » |
| E20 | Ancien export du même jour (« Expire le 04/12 »), visible avant la demande du 30/11 ; référence lue ; un nouveau fichier « Expire le 04/12 » arrive | Prêt (1 de plus que la référence) ; aucune date attribuée si les deux fichiers sont indiscernables |
| E20b | Même liste, référence lue, mais aucun fichier nouveau | Jamais « prêt » : « en attente » tant que la ligne est là, puis « à vérifier » |
| E21 | Même liste qu'E20, **sans** référence | « Un fichier est disponible, vérifie sa date » ; pas de notification « prêt », pas de date attribuée |
| E22 | Cas Swift 36 : deux demandes indiscernables ; l'une devient prête, l'autre disparaît (36.6), puis l'app est fermée et rouverte | « À vérifier », jamais « prêt » ni date attribuée ; l'ambiguïté reste après la réouverture |
| E23 | Prêt + deux anciens exports (dates différentes) | Le bandeau donne la date « Expire le » seulement si elle est identifiée (`identifiedExpiry`), sinon une consigne neutre ; aucun bouton entouré quand plusieurs « Télécharger » sont visibles |
| E24 | Depuis D, « Vérifier dans Instagram » alors que c'est déjà prêt (30 nov. 12 h 58) | Mode récupérer ; E seulement si ReadyProof identifie le fichier, sinon « Un fichier est disponible » ; jamais « Créer une exportation » |
| E24b | Depuis D, « Vérifier dans Instagram », puis liste refermée sans preuve | Retour sur D (« Vérifions ta demande ») ; jamais « Créer une exportation » ; une carte « En attente » du jour lue aurait mené à B (`confirmed`) |
| E25 | Prêt pendant la démo | Bandeau « Ton export est prêt 🎉 », « Mon export » mène à E |

**L'import et la fin**

| N° | Scénario | Attendu |
| --- | --- | --- |
| E26 | Import du bon .zip (heure UTC après la demande, vu prêt) | `exportEnded imported`, rappels retirés |
| E27 | Import d'un ancien .zip pendant l'attente | Demande gardée, rappels gardés |
| E28 | Import d'un .json seul ou à date incertaine | Question Oui / Non / Je ne sais pas |
| E29 | « Refaire la demande » | Anciens rappels retirés, jamais repris |
| E30 | Notification « prêt » touchée, app fermée | E, puis Instagram sur la liste quand l'utilisateur le demande |

**La reprise et les fins refusées**

| N° | Scénario | Attendu |
| --- | --- | --- |
| E31 | La page a gardé une demande **confirmée**, la coque n'a plus de suivi | Reprise (`exportResume`) : même heure, même compte ; seuls les rappels encore à venir sont recréés ; pas de « C'est demandé » ; pas de « prêt » sans nouvelle preuve |
| E32 | Même cas avec une demande **à vérifier** | Reprise en « à vérifier » (textes prudents), mêmes règles qu'E31 |
| E33 | Suivi déjà terminé (`endedFor`) ou de plus de 96 h | Aucune reprise |
| E34 | `exportEnded` envoyé pour un autre compte, ou pour une autre demande (heure à plus de 2 min) | Refusé : le suivi actif continue, rappels gardés |

**Notifications refusées**

| N° | Scénario | Attendu |
| --- | --- | --- |
| E35 | Notifications refusées dans les Réglages iPhone pendant une demande | Aucun rappel programmé ni annoncé (« Tes notifications sont coupées ») ; à la réouverture, la vérification reprend et met la carte à jour si Instagram donne la preuve |

**Le parcours dans Instagram (vus dans le simulateur le 30 nov.)**

Ces cas touchent le guide (le bandeau pendant la demande), avant le suivi lui-même. Leurs correctifs sont faits dans un autre fil ; le banc les garde comme scénarios pour qu'ils ne reviennent jamais.

| N° | Scénario | Attendu | Ticket |
| --- | --- | --- | --- |
| G1 | Instagram affiche ses nouvelles conditions générales après la connexion | Le bandeau reconnaît l'écran et dit d'accepter soi-même ; Zieuton ne touche à rien | FOU-136 |
| G2 | « Commencer l'exportation » grisé faute d'e-mail dans « Avertir » | Le bandeau guide vers l'e-mail, puis « Enregistrer », retour au résumé, « Commencer l'exportation » accessible ; jamais « Tout est bien réglé » trop tôt, ni « Oups, pas le bon bouton », ni fausse alerte, ni étape sautée | FOU-137 |
| G3 | « Enregistrer » sur JSON, la page d'Instagram met un instant à se mettre à jour | Pas de fausse alerte « pas le bon réglage » (relire avant d'alerter) | FOU-138 |
| G4 | Liste des informations ouverte déjà défilée, « Tout effacer » caché en haut | Le bandeau dit de remonter | FOU-139 |
| G5 | Mot de passe redemandé après « Commencer l'exportation » | Les étapes déjà cochées restent cochées ; « Retape ton mot de passe pour confirmer » ; la preuve de demande (E07) n'est pas perdue | FOU-140 |

Au banc, G1 à G5 vivent à l'étage 1 (pages reconstituées de ces écrans) et à l'étage 4 (parcours complet dans le simulateur).

**Instagram change d'écriture (variantes appliquées à E01, E14, E19, E21)**

| N° | Variante | Attendu |
| --- | --- | --- |
| V1 | Date sur la 2e ligne du bloc, caractères invisibles (30 nov.) | Lue |
| V2 | Interface en anglais | Lue |
| V3 | Liste dans une fenêtre par-dessus / liste défilée | Lue ; le bandeau ne repasse jamais à « Créer une exportation » |
| V4 | Date écrite autrement (« 30 nov. », « il y a 2 min ») | Lue |
| V5 | Structure ou libellé inconnus | Jamais prouvée, jamais prête ; le diagnostic le dit |
| V6 | Libellé « En cours » au lieu de « En attente » | Lu comme une ligne en attente (le lecteur reconnaît déjà « en cours ») ; même résultat qu'avec « En attente ». Un libellé vraiment inconnu relève de V5 |

## 9. Décisions (30 nov., prises par Claude à la demande de Victor ; il peut revenir dessus)

1. **Le banc en 5 étages : oui.** Ordre de la phase 2, du moins risqué au plus risqué :
   - d'abord les étages 1 et 3 (scénarios, pages d'Instagram reconstituées, page avec une fausse coque) : tests seulement, CI Linux, aucun build ;
   - ensuite l'étage 2 (machine du suivi) ;
   - puis l'étage 4 (simulateur sur le Mac de Victor).
   L'étage 5 se réduit à 1 à 3 cas par build sur le vrai iPhone.
2. **La machine du suivi (étage 2) : oui, sans changer le comportement de l'app**, dans une PR de coque séparée, **laissée ouverte** pour ChatGPT et Victor. Son numéro de build sera fixé quand ce build sera décidé (le build 28 est celui de #186). Elle ne démarre qu'après B1 à B6 du build 27, pour ne pas mélanger deux changements de coque.
3. **R1 : la page arrête l'attente à 96 h, comme la coque.** La coque refuse déjà toute reprise à ce seuil. Rien n'est effacé. Correctif page seule : PR #185, fusionnée en canal test le 30 nov. (CI verte, `docs/AUTONOMIE.md`).
4. **Scénarios : la liste est complétée** par G1 à G5 (simulateur du 30 nov.), E18b, E20b, E24b et E31 à E35 (relecture du 30 nov.). Chaque nouveau bug vu sur iPhone ou au simulateur ajoute un scénario, avant son correctif.

## 10. Avancement de la phase 2

- **3 déc. : étages 1 et 2 du banc (`tests/banc/`, `npm run test:banc`, pas encore dans la CI).** 9 scénarios (E01, E03, E04, E19, E20, E20b, E21, E22, E23) rejoués dans 6 écritures d'Instagram (V1, V1b, V2, V3, V5, V6) : 55 cas. Étage 1 : le vrai lecteur lit des pages fabriquées (CI Linux). Étage 2 : ce qu'il lit passe dans le vrai `ExportProof` / `ReadyProof`, compilés tels quels depuis le bloc EXPORT-PROOF (Mac seulement, pas encore la « machine du suivi »). Contre-épreuve : en retirant la référence (bug du 30 nov.), 8 cas échouent (E21, et E19/E20b en structure inconnue), donc le banc voit bien ce bug.
- **3 déc. : étage 3.** Pour chaque scénario, la vraie page (`index.html`) reçoit d'une fausse coque les messages que la coque enverrait pour les décisions de l'étage 2 (`zyeutoMeta('requested' | 'unsure' | 'ready')`, `zyeutoWatch`), et le banc lit la carte d'export de l'accueil (« Instagram prépare ta liste », « Demande à vérifier », « Export à vérifier », « Ton export est prêt »). Un scénario traverse donc Instagram → lecteur → coque → page. Contre-épreuve : si la page traitait « à vérifier » comme « en attente », 3 cas échouent (E20b, E21, E22).
- **3 déc. : scénarios d'attente.** E09 (attente qui dure), E12 (hors ligne), E13 (reconnexion demandée), E14 (demande à vérifier, puis confirmée) : la carte de l'accueil, sa ligne d'état et son bouton (« Réessayer », « Se reconnecter à Instagram ») sont vérifiés. Variante V4 (date écrite en lettres) ajoutée. Elle a trouvé une limite : la coque ne lit « Expire le » qu'en chiffres (FOU-148). 5 cas sont marqués « à faire » en attendant le correctif. Total : 92 cas, dont 87 verts et 5 à faire. Contre-épreuve : page cassée exprès sur « hors ligne » et « confirmée » → E12 et E14 rouges.
- **5 déc. : reprise et fins (`tests/banc/reprise.test.mjs`).** E27 (import d'un ancien fichier), E31 (reprise d'une demande confirmée), E32 (reprise d'une demande à vérifier), E33 (demande déjà terminée, ou de plus de 4 jours), E34 (fin pour un autre compte ou une autre demande). La vraie page envoie (ou n'envoie pas) `exportResume` / `exportEnded`, puis le message passe dans la vraie décision de la coque (`WatchSync`). Contre-épreuve : en retirant le contrôle « demande déjà terminée » de la coque et le contrôle « autre compte » de la page, E33 et E34 échouent.
- Reste : machine du suivi (PR de coque), étage 4 (simulateur), scénarios E05 à E18 et E24 à E35, et V4 (date écrite autrement).

