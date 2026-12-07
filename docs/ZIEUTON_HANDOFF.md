# Zieuton : document de transmission pour ChatGPT

> Dernière mise à jour : 7 décembre 2026, fin de matinée (rangement Linear, GitHub, visuels et Miro). **À coller tel quel au début d'une conversation ChatGPT**, ou à lui faire lire sur GitHub (`docs/ZIEUTON_HANDOFF.md` du dépôt Vic-tard/abo-insta). Ce document se suffit à lui-même : ChatGPT n'a pas accès aux conversations Claude ni à leurs fichiers.
> À mettre à jour par Claude après chaque étape importante (fin de PR, décision, build).

## 1. Le projet en 10 lignes

Zieuton est une app iPhone (français, iOS 17+) qui montre qui s'est désabonné d'un compte Instagram, en comparant les exports officiels que l'utilisateur demande lui-même à Instagram. Pas de serveur, pas de compte, jamais de mot de passe : tout reste sur le téléphone (+ sauvegarde iCloud). Modèle : gratuit (2 imports, puis 1 par mois) + Zieuton Plus (2,99 €/mois, 14,99 €/an, 29,99 € à vie). Propriétaire : Victor, seul, non développeur, micro-entreprise. Sortie visée sur l'App Store : **15 décembre 2026** (décalée de 10 jours le 22 nov.). Build final : **1.0 (36)**, validé sur iPhone le 7 déc. et prêt pour Apple.

Architecture : une page web unique `index.html` (HTML/CSS/JS sans build) embarquée dans une coque Swift (`ios/Zieuton/WebViewController.swift`, WKWebView). La page se met à jour depuis zieuton.com (signée, canal test puis stable) ; la coque demande un build Xcode. Tests Node + CI GitHub.

## 2. Qui fait foi

- **Linear** (équipe FOU) : les tâches et leurs statuts. Projet « Zieuton 1.0 » = ce qui compte pour la sortie du 15 déc. ; projet « Zieuton 1.1 (après la sortie) » = tout le reste (idées, améliorations, PR de coque 37+).
- **GitHub** (Vic-tard/abo-insta) : le code, les PR, les numéros de version.
- **`docs/`** : les décisions, le contexte, les analyses. Ce qui est ancien ou non vérifié est marqué [Déduit] ou [Inconnu].

## 3. Rôles (règles officielles, `docs/COLLABORATION.md`)

- **Claude** écrit tout le code, ouvre les PR, tient la documentation.
- **ChatGPT** audite : relit les PR et commente sur GitHub, commente Linear. Il ne pousse rien, ne fusionne rien, ne change aucun statut Linear, ne crée aucun ticket sans l'accord de Victor.
- **Victor** décide. En cas de désaccord, il tranche.
- ChatGPT classe chaque remarque : **Bug confirmé** (preuve : étapes, fichier et ligne, capture) / **Risque potentiel** / **Recommandation**.

## 4. Promesses à ne jamais contredire

Pas de scraping ni de connexion automatisée à Instagram ; jamais le mot de passe ; l'utilisateur touche lui-même « Télécharger » ; aucune donnée envoyée à un serveur (pas d'analytics, pas de SDK) sans décision écrite de Victor ; aucune mention d'IA dans l'app ; identifiants `fr.zyeuto.*` intouchables.

## 5. Où en est le projet (7 déc.)

- **Build 36** (main 9079d4c, coque 36) : envoyé à TestFlight le 6 déc. Les 6 tests iPhone (T1 à T6 : iCloud après réinstallation, demande d'export, rappels app fermée, mode avion, import sans question) sont **OK** le 7 déc. Achats S1 à S6 OK au simulateur le 6 déc. Le build 36 est choisi sur la version 1.0 dans App Store Connect.
- **Page** : canal stable = **2026-12-07-1016** (#234). Depuis le 22 nov., la page a reçu la refonte « Bonbon prune », le zieuteur 3D puis les zieuteurs refaits avec Gemini (#232), 5 tournées d'anomalies (#227 à #230) et le site vitrine (#226).
- **Site** : zieuton.com montre le site vitrine aux navigateurs ; l'app garde sa page à la racine (FOU-152).
- **Rien n'est soumis à Apple.** Victor appuiera lui-même sur « Soumettre pour vérification » après son « go Apple ».

### Tickets ouverts pour la sortie (Linear fait foi)

| Ticket | Sujet | Statut | Remarque |
| --- | --- | --- | --- |
| FOU-130 | Soumission à Apple | Todo, Urgent | Attend les vérifs App Store Connect (achats) et le « go Apple » de Victor. |
| FOU-128 | Achats et restauration | In Progress | Simulateur OK ; reste à vérifier les 9 produits dans App Store Connect. |
| FOU-160 | Guide « Passe par l'app » sur iPhone SE | In Review | PR #233, page seule. |
| FOU-83 | ACRE | In Progress | Avant le 18 déc. |
| FOU-56, 57, 59, 60, 63 | Com de lancement | Backlog | Victor la travaille avec ChatGPT. |
| FOU-33 | Plan B si Apple refuse la vue Instagram | Backlog | En réserve. |

### PR ouvertes (7 déc.)

| PR | Ticket | Type | Quand |
| --- | --- | --- | --- |
| #233 | FOU-160 | Page seule | Avant la sortie, dès que la CI est verte. |
| #231 | FOU-158 | Coque | Après la sortie : **coque 37**. |
| #225 | FOU-137 | Coque | Après la sortie : **coque 38** (à renuméroter après #231). |
| #223 | FOU-128 | Coque (réglage Xcode) | Après la sortie : **coque 39**, ou regroupée avec #225. |

Les trois PR de coque se partagent aujourd'hui le numéro 37 : la première fusionnée le garde, les suivantes passent à 38 puis 39. Un seul build après la sortie les regroupe.

## 6. Prochaines étapes, dans l'ordre

1. Vérifs App Store Connect des achats (FOU-128), puis « go Apple » de Victor et soumission du build 36 (FOU-130).
2. PR #233 (page seule) fusionnée, puis passage en stable sur accord de Victor.
3. ACRE avant le 18 déc. (FOU-83).
4. 15 déc. : publication manuelle si Apple a validé.
5. Après la sortie : PR #231, #225, #223 dans cet ordre, un seul build, puis le projet « Zieuton 1.1 ».

Garde-fous : aucune fusion de coque, aucun build, aucun passage en stable et aucune soumission sans l'accord explicite de Victor. Les PR « page seule » à CI verte peuvent être fusionnées par Claude (règle d'autonomie du 30 nov., `docs/AUTONOMIE.md`), mais pas pendant une passe de tests iPhone.

## 7. Bugs et risques ouverts (détail : `docs/ZIEUTON_BUG_TRACKER.md`)

- **FOU-158** : environ 0,5 s de « Je ne reconnais pas encore cet écran » avant l'écran du code WhatsApp. Accepté pour la sortie, corrigé dans #231.
- **FOU-137** : guide bloqué si Instagram exige une adresse e-mail (« Avertir »). Jamais reproduit sur iPhone ; #225 corrige la pastille.
- **Risque Apple 5.2.2** (vue Instagram intégrée) : plan B en réserve (`PLAN-B-APPLE-5-2-2.md`, FOU-33).

## 8. Questions où un second avis serait utile

1. **Soumission** : la note pour l'examinateur (`docs/note-revue-apple.md`) est-elle claire sur le parcours démo ?
2. **Lancement** : quel minimum de com pour le 15 déc. ?

## 9. Où trouver le reste

Dépôt Vic-tard/abo-insta, dossier `docs/` : `ZIEUTON_MASTER_CONTEXT.md` (vue d'ensemble), `ZIEUTON_ROADMAP.md`, `ZIEUTON_DECISIONS.md`, `ZIEUTON_UX_RESEARCH.md`, `ZIEUTON_BUSINESS.md`, `ZIEUTON_CHANGELOG.md`, `SPEC.md`, `AUTONOMIE.md`. Linear : équipe FOU, projets « Zieuton 1.0 » et « Zieuton 1.1 (après la sortie) ». Visuels, maquettes et vidéos : fichiers du projet Claude, dossier `abo-insta/` (index dans `abo-insta/INDEX.md`). Tableau Miro « Zieuton Plan ».
