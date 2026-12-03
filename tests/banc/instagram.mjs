// FOU-135 (banc, étage 1) : fabrique la liste des exports d'Instagram à partir d'un état du scénario, dans plusieurs écritures.
// Seuls les TEXTES et les BOUTONS visibles sont repris des vidéos iPhone (18 et 30 nov.) : la vraie structure HTML d'Instagram
// n'a jamais été observée. Chaque variante change une seule chose, pour voir laquelle casse la lecture.
//
// Une carte : { etat: "attente" | "pret", date: "30/11/2026", compte?: "vifrnt", infos?: "Followers et suivi(e)s" }.
//   attente : « Demandée le <date> », bouton Annuler ;   pret : « Expire le <date> · Moins de 1 Mo », Télécharger + Annuler.

export const VARIANTES = {
  // V1 (30 nov.) : la date en 2e ligne du même bloc, entourée de marques invisibles de sens d'écriture, liste dans une fenêtre.
  V1: { lang: "fr", bloc: true, invisibles: true, fenetre: true },
  // V1b : la date dans son propre bloc, sans marques invisibles.
  V1b: { lang: "fr", bloc: false, invisibles: false, fenetre: true },
  // V2 : Instagram en anglais (hypothèse : dates écrites en chiffres, jour/mois/année ; jamais observé sur iPhone).
  V2: { lang: "en", bloc: true, invisibles: true, fenetre: true },
  // V3 : la liste directement dans la page, défilée : « Créer une exportation » est hors de l'écran.
  V3: { lang: "fr", bloc: true, invisibles: true, fenetre: false, defilee: true },
  // V4 : la date écrite en lettres (« 30 nov. 2026 »), hypothèse : jamais observée sur iPhone, où Instagram écrit « 30/11/2026 ».
  // Limite connue (FOU-148) : la coque ne lit « Expire le » qu'en chiffres. Un fichier « Expire le 4 déc. 2026 » n'est jamais compté :
  // jamais « prêt » à tort, mais jamais « prêt » du tout, et la carte dit « je n'ai pas pu lire ta liste ». Cas marqués « à faire ».
  V4: { lang: "fr", bloc: true, invisibles: false, fenetre: true, lettres: true,
    limite: { ids: ["E19", "E20", "E20b", "E21", "E23"], raison: "FOU-148 : « Expire le » écrit en lettres pas lu par la coque" } },
  // V5 : structure inconnue : les dates dans une colonne, tous les boutons dans une autre. Impossible de savoir quel bouton va
  // avec quelle date : la lecture doit rester prudente (jamais « prêt » ni date attribuée), pas forcément tout lire.
  V5: { lang: "fr", inconnue: true },
  // V6 : la section s'appelle « En cours » au lieu de « En attente ».
  V6: { lang: "fr", bloc: true, invisibles: true, fenetre: true, enCours: true },
};

const MOTS = {
  fr: { creer: "Créer une exportation", titre: "Exporter vos informations", dispo: "Téléchargements disponibles", attente: "En attente",
    encours: "En cours", demandee: "Demandée le", expire: "Expire le", taille: "Moins de 1 Mo", dl: "Télécharger", annuler: "Annuler",
    ligne: "Exporter vers Appareil · Une fois · JSON", infos: "Followers et suivi(e)s" },
  en: { creer: "Create export", titre: "Export your information", dispo: "Available downloads", attente: "Pending", encours: "In progress",
    demandee: "Requested on", expire: "Expires on", taille: "Less than 1 MB", dl: "Download", annuler: "Cancel",
    ligne: "Export to Device · One time · JSON", infos: "Followers and following" },
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const enLettres = (d) => { const [j, m, a] = d.split("/"); return `${+j} ${MOIS[+m - 1]} ${a}`; };

function carte(c, v, m) {
  const pret = c.etat === "pret";
  const brute = v.lettres ? enLettres(c.date) : c.date;
  const d = v.invisibles ? `‎${brute}‎` : brute;
  const quand = pret ? `${m.expire} ${d} · ${m.taille}` : `${m.demandee} ${d}`;
  const date = v.bloc ? `<span>${esc(m.ligne)}<br>${esc(quand)}</span>` : `<div><span>${esc(m.ligne)}</span></div><div><span>${esc(quand)}</span></div>`;
  const boutons = (pret ? `<div><button>${m.dl}</button></div>` : "") + `<div><button>${m.annuler}</button></div>`;
  return `<div class="carte"><div><div><img alt="" width="40" height="40"></div><div>
    <div><span>${esc(c.compte || "vifrnt")} (Instagram)</span></div><div><span>${esc(c.infos || m.infos)}</span></div>
    <div>${date}</div></div></div><div>${boutons}</div></div>`;
}

/** La page HTML complète de la liste, pour un état (liste de cartes, dans l'ordre d'Instagram : prêtes puis en attente). */
export function liste(cartes, nom = "V1") {
  const v = VARIANTES[nom], m = MOTS[v.lang];
  if (v.inconnue) {
    const dates = cartes.map((c) => `<div><span>${c.etat === "pret" ? m.expire : m.demandee} ${c.date}</span></div>`).join("");
    const btns = cartes.map((c) => (c.etat === "pret" ? `<div><button>${m.dl}</button></div>` : "") + `<div><button>${m.annuler}</button></div>`).join("");
    return `<!doctype html><meta charset="utf-8"><body><div><button>${m.creer}</button></div><div style="display:flex"><div>${dates}</div><div>${btns}</div></div></body>`;
  }
  const prets = cartes.filter((c) => c.etat === "pret"), attentes = cartes.filter((c) => c.etat !== "pret");
  const corps = `
    <div><span>${m.titre}</span></div>
    <div><button class="bleu">${m.creer}</button></div>
    ${prets.length ? `<div><div><span>${m.dispo}</span></div>${prets.map((c) => carte(c, v, m)).join("")}</div>` : ""}
    ${attentes.length ? `<div><div><span>${v.enCours ? m.encours : m.attente}</span></div>${attentes.map((c) => carte(c, v, m)).join("")}</div>` : ""}`;
  const contenu = v.fenetre
    ? `<div class="fenetre" role="dialog" aria-modal="true"><div><div role="button" aria-label="Fermer"></div></div>${corps}</div>`
    : `<div class="haut"></div>${corps}`;
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>
    body { margin: 0; font: 16px system-ui; padding-bottom: ${v.defilee ? 1600 : 0}px; }
    .fenetre { position: fixed; inset: 40px 0 0 0; background: #fff; overflow: auto; padding: 16px; }
    .carte { border: 1px solid #ddd; border-radius: 16px; padding: 12px; margin: 8px 0; }
    button { padding: 10px 24px; border-radius: 20px; border: 0; background: #eee; } .bleu { background: #0064e0; color: #fff; width: 100%; }
  </style><body>${contenu}${v.defilee ? `<script>scrollTo(0, 130)</script>` : ""}</body>`;
}

/** Instagram demande de se reconnecter pendant une vérification (E13) : un champ de mot de passe, pas de liste. */
export function connexion(nom = "V1") {
  const m = MOTS[VARIANTES[nom].lang || "fr"];
  return `<!doctype html><meta charset="utf-8"><body><h2>Instagram</h2>
    <input name="username" aria-label="${m === MOTS.en ? "Username" : "Nom d'utilisateur"}"><input type="password" aria-label="${m === MOTS.en ? "Password" : "Mot de passe"}">
    <button>${m === MOTS.en ? "Log in" : "Se connecter"}</button></body>`;
}
