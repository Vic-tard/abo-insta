// FOU-135 (banc) : les scénarios de docs/FOU-135-SUIVI-EXPORT.md (section 8) qui se jouent sans iPhone aux étages 1 et 2.
// Une étape : t (secondes depuis la demande, aujourd'hui 30/11/2026 à 12 h, heure de Paris), kind, et ce qu'Instagram affiche.
//   avant : la liste lue avant la demande ; resume : « Commencer l'exportation » atteint ; apres : la liste lue au retour ;
//   attente : une vérification de la liste pendant l'attente ; rouvre : l'app est fermée puis rouverte.
// `carte` : le titre de la carte d'export de l'accueil (étage 3, la page) quand la coque a transmis ses décisions.
// `attendu` ne porte que sur ce que le scénario dit dans le document. Chaque scénario est rejoué dans chaque variante d'écriture.

const A = (date, x = {}) => ({ etat: "attente", date, ...x });
const P = (date, x = {}) => ({ etat: "pret", date, ...x });
const J = "30/11/2026";

export const SCENARIOS = [
  { id: "E01", titre: "Demande normale : une nouvelle ligne du jour", dayKnown: true,
    etapes: [{ t: 0, kind: "avant", cartes: [] }, { t: 30, kind: "resume" }, { t: 60, kind: "apres", cartes: [A(J)] }],
    attendu: { proof: "confirmed", carte: "Instagram prépare ta liste" } },
  { id: "E03", titre: "Une ancienne ligne (autre jour) arrive en retard", dayKnown: true,
    etapes: [{ t: 0, kind: "avant", cartes: [] }, { t: 30, kind: "resume" }, { t: 60, kind: "apres", cartes: [A("28/11/2026")] }],
    attendu: { proof: "toCheck", carte: "Demande à vérifier" } },
  { id: "E04", titre: "Une demande du jour était déjà là avant", dayKnown: false,
    etapes: [{ t: 0, kind: "avant", cartes: [A(J)] }],
    attendu: { alreadyPending: true, pendingToday: true, carte: "Instagram prépare ta liste" } },
  { id: "E19", titre: "Fichier prêt, seul, référence lue pendant l'attente", dayKnown: true,
    etapes: [
      { t: 60, kind: "attente", cartes: [A(J)] }, { t: 63, kind: "attente", cartes: [A(J)] },
      { t: 3600, kind: "attente", cartes: [P("04/12/2026")] }, { t: 3603, kind: "attente", cartes: [P("04/12/2026")] }],
    attendu: { ready: "ready", expiry: "04/12/2026", baseline: 0, carte: "Ton export est prêt" } },
  { id: "E20", titre: "Ancien export du même jour déjà là, un nouveau arrive", dayKnown: true,
    etapes: [
      { t: 60, kind: "attente", cartes: [P("04/12/2026"), A(J)] }, { t: 63, kind: "attente", cartes: [P("04/12/2026"), A(J)] },
      { t: 3600, kind: "attente", cartes: [P("04/12/2026"), P("04/12/2026")] }, { t: 3603, kind: "attente", cartes: [P("04/12/2026"), P("04/12/2026")] }],
    attendu: { ready: "ready", baseline: 1, carte: "Ton export est prêt" } },
  { id: "E20b", titre: "Même liste, référence lue, mais aucun fichier nouveau", dayKnown: true,
    etapes: [
      { t: 60, kind: "attente", cartes: [P("04/12/2026"), A(J)] }, { t: 63, kind: "attente", cartes: [P("04/12/2026"), A(J)] },
      { t: 3600, kind: "attente", cartes: [P("04/12/2026")] }, { t: 3603, kind: "attente", cartes: [P("04/12/2026")] }],
    attendu: { ready: "toCheck", jamais: "ready", historyStart: "pending", carte: "Export à vérifier" } },
  { id: "E21", titre: "Ancien export du même jour, SANS référence", dayKnown: true,
    etapes: [{ t: 3600, kind: "attente", cartes: [P("04/12/2026"), P("04/12/2026")] }, { t: 3603, kind: "attente", cartes: [P("04/12/2026"), P("04/12/2026")] }],
    attendu: { ready: "toCheck", jamais: "ready", expiry: null, carte: "Export à vérifier" } },
  { id: "E22", titre: "Deux demandes indiscernables ; l'une prête, l'autre disparaît ; app rouverte", dayKnown: true,
    etapes: [
      { t: 60, kind: "attente", cartes: [A(J), A(J)] }, { t: 63, kind: "attente", cartes: [A(J), A(J)] },
      { t: 3600, kind: "attente", cartes: [P("04/12/2026")] }, { t: 3603, kind: "attente", cartes: [P("04/12/2026")] },
      { t: 3700, kind: "rouvre" }, { t: 3710, kind: "attente", cartes: [P("04/12/2026")] }, { t: 3713, kind: "attente", cartes: [P("04/12/2026")] }],
    attendu: { jamais: "ready", ambiguous: true, expiry: null, carte: "Export à vérifier" } },
  { id: "E23", titre: "Prêt + deux anciens exports de dates différentes", dayKnown: true,
    etapes: [
      { t: 60, kind: "attente", cartes: [P("03/12/2026"), P("01/12/2026"), A(J)] }, { t: 63, kind: "attente", cartes: [P("03/12/2026"), P("01/12/2026"), A(J)] },
      { t: 3600, kind: "attente", cartes: [P("04/12/2026"), P("03/12/2026"), P("01/12/2026")] },
      { t: 3603, kind: "attente", cartes: [P("04/12/2026"), P("03/12/2026"), P("01/12/2026")] }],
    attendu: { ready: "ready", expiry: "04/12/2026", carte: "Ton export est prêt" } },
];
