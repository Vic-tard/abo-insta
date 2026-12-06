// FOU-126 : la coque lue comme du texte (pas besoin de Mac). Les notifications ne promettent jamais de surveiller,
// ne parlent jamais d'expiration, et gardent les textes décidés avec Victor. Le comportement est testé sur Mac
// (tests/ios/ExportProofTests.swift, npm run test:ios) puis sur iPhone avec le build 17.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const web = read("ios/Zieuton/WebViewController.swift");
const app = read("ios/Zieuton/AppDelegate.swift");

// Les textes visibles : chaînes Swift hors commentaires (le script d'Instagram, en chaîne brute, est retiré).
function visibleStrings(src) {
  // Les mots ignorés par l'empreinte d'une carte (ReadyProof.noise) servent à comparer, ils ne sont jamais affichés.
  const noReader = src.replace(/static let readerJS = #"""[\s\S]*?"""#/, "").replace(/static let noise: Set<String> = \[[\s\S]*?\n\s*\]/, "");
  const lines = noReader.split("\n").filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, ""));
  // Les motifs de recherche (« (?:expire le|…)\\s+… », lecture de la date d'expiration écrite par Instagram) ne sont pas des textes.
  return (lines.join("\n").match(/"(?:[^"\\\n]|\\.)*"/g) || []).filter((t) => !t.startsWith('"(?:'));
}

test("aucune promesse de surveillance ni d'expiration dans les textes de la coque", () => {
  const banned = [/dès que je le vois/i, /je guette/i, /expire/i, /sûrement prêt/i, /plus long que d'habitude/i, /zieuton fermé/i];
  // Seule exception (relecture ChatGPT, 15 h 55) : la consigne « Sur la ligne « Expire le JJ/MM » » recopie la date écrite sur la carte
  // prête d'Instagram pour la reconnaître ; ce n'est pas une alerte d'expiration.
  const strings = [...visibleStrings(web), ...visibleStrings(app)].filter((s) => !s.startsWith('"Sur la ligne « Expire le '));
  for (const s of strings) for (const b of banned) assert.doesNotMatch(s, b, `texte interdit : ${s}`);
});

test("textes A et C, et rappels de la coque 25 (décidés par Victor le 25 nov.)", () => {
  assert.match(web, /"C'est demandé ✓"/);
  assert.match(web, /"Instagram prépare ton fichier\. Tu pourras vérifier son état dans Zieuton\."/);
  assert.match(web, /"Une demande est déjà en cours ✓"/);
  // Demande à vérifier / demande confirmée / bon fichier détecté.
  assert.match(web, /title: "Vérifie ta demande Instagram", body: "Ouvre Zieuton pour voir si elle est bien partie\."/);
  assert.match(web, /title: "Où en est ton export \?", body: "Touche pour vérifier chez Instagram\."/);
  assert.match(web, /title: "Ton export est prêt 🎉", body: "Touche pour le récupérer\."/);
  assert.doesNotMatch(web, /Des nouvelles de ton export/);
});

test("FOU-146 : rappels à 10 min, 1 h, 4 h et 24 h ; les rappels 30 min / 24 h des coques 17 à 24 sont retirés", () => {
  assert.match(web, /\[\(remind15, 10 \* 60\), \(remind1h, 3600\), \(remind4h, 4 \* 3600\), \(remind24h, 24 \* 3600\)\]/);
  assert.doesNotMatch(web, /likelyAfter|3 \* 86400|2 \* 86400/);
  // Les anciens identifiants ne servent plus qu'à être retirés.
  const legacyUses = web.match(/"zy-(likely|last-day|reminder|reminder-24h)"/g) || [];
  assert.equal(legacyUses.length, 4, "anciens identifiants : seulement dans la liste à retirer");
  assert.match(web, /static let legacy = \["zy-likely", "zy-last-day", "zyeuto-export", "zy-reminder", "zy-reminder-24h"\]/);
});

test("coque 25 : rappels notés seulement après la confirmation d'iOS, renvoyés après une erreur, jamais en double", () => {
  const watcher = web.slice(web.indexOf("final class ExportWatcher"), web.indexOf("// MARK: Logo de l'écran d'ouverture"));
  // Ce qui est déjà chez iOS avec le même genre n'est pas renvoyé ; le reste l'est avec le même identifiant (iOS remplace).
  assert.match(web, /return !\(pending\.contains\(item\.id\) && scheduled\[item\.id\] == kind\)/);
  assert.match(watcher, /center\.getPendingNotificationRequests \{ \[weak self\] requests in/);
  assert.match(watcher, /NoticePlan\.toSend\(plan\.post, pending: pending, scheduled: self\.scheduled, kind: kind\)/);
  // Noté seulement si iOS n'a pas renvoyé d'erreur.
  const add = watcher.slice(watcher.indexOf("UNUserNotificationCenter.current().add("), watcher.indexOf("// MARK: Ce que la page affiche"));
  assert.match(add, /if let error \{[\s\S]*?return\s*\}\s*guard let kind else \{ return \}[\s\S]*?done\[id\] = kind/);
  // Une lecture d'iOS en retard ne reprogramme jamais d'anciens rappels (fichier vu prêt entre-temps).
  assert.match(watcher, /guard let self, gen == self\.noticeGen else \{ return \}/);
  // Retirés : fichier vu prêt (sync ready), demande terminée ou abandonnée (end).
  assert.match(web, /plan\.cancel = reminderIds \+ \[asked\] \+ legacy/);
  assert.match(web, /static func end\(\) -> NoticePlan \{ NoticePlan\(post: \[\], cancel: all\) \}/);
});

test("l'autorisation n'est plus demandée au milieu d'Instagram", () => {
  const meta = web.slice(web.indexOf("final class MetaViewController"), web.indexOf("// EXPORT-PROOF:BEGIN"));
  assert.doesNotMatch(meta, /requestAuthorization/);
  const watcher = web.slice(web.indexOf("final class ExportWatcher"), web.indexOf("// MARK: Logo de l'écran d'ouverture"));
  // Deux appels seulement : la page le demande (« Je te préviens ? »), ou page ancienne sans cet écran (repli du build 15).
  assert.equal((watcher.match(/requestAuthorization/g) || []).length, 2);
  assert.match(watcher, /notDetermined, !self\.pageAsksPermission/);
});

test("app ouverte : les rappels ne s'affichent pas, A et C oui", () => {
  assert.match(app, /NoticePlan\.showsInForeground\(id\) \? \[\.banner, \.list, \.sound\] : \[\]/);
  assert.match(web, /static func showsInForeground\(_ id: String\) -> Bool \{ !reminderIds\.contains\(id\) \}/);
});

test("« prêt » vient de la preuve ReadyProof, plus du décompte des « Télécharger »", () => {
  assert.doesNotMatch(web, /[^.]downloadsBefore|guardBefore|downloadsSeen/);
  assert.match(web, /verdict == \.ready \{ guardIsReady\(\) \}/);
  assert.match(web, /if verdict == \.ready \{ self\.markReady\(\) \}/);
});

test("pont page ⇄ coque : version 13, zyeutoNotif, zyeutoWatch, actions notif", () => {
  assert.match(web, /window\.ZYEUTO_APP = \{ version: 13,/);
  assert.match(web, /window\.zyeutoNotif && window\.zyeutoNotif\(/);
  assert.match(web, /window\.zyeutoWatch && window\.zyeutoWatch\(/);
  for (const a of ["ask", "settings", "check"]) assert.match(web, new RegExp(`case "${a}":`));
  assert.match(web, /openNotificationSettingsURLString/);
});

test("multicompte : un message d'un autre compte n'annule pas les rappels (contrôle dans la coque)", () => {
  const branch = web.slice(web.indexOf('case "exportState":'), web.indexOf('case "notif":'));
  assert.doesNotMatch(branch, /\.clear\(\)/, "le pont ne doit jamais appeler clear() directement");
  // Sécurité du suivi (build 22) : exportState sans raison n'efface plus rien ; la fin passe par WatchSync.endAccepted.
  const st = branch.slice(0, branch.indexOf('case "exportEnded":'));
  assert.doesNotMatch(st, /ExportWatcher/, "exportState pending:false n'agit plus sur le suivi");
  assert.match(branch, /ExportWatcher\.shared\.pageEnded\(acct: body\["acct"\] as\? String, reason: body\["reason"\] as\? String/);
  assert.match(web, /guard WatchSync\.endAccepted\(reason: reason, sender: acct, owner: store\.string\(forKey: Key\.acct\)/);
  assert.match(web, /guard NoticePlan\.endsWait\(requestAcct: owner, sender: sender\) else \{ return false \}/);
  assert.doesNotMatch(web, /pageEndedWait/);
  assert.match(web, /ExportWatcher\.shared\.requested\(existing: existing, today: today, acct: acct\)/);
  assert.match(web, /let acct = body\["acct"\] as\? String/);
  // La règle elle-même, recopiée ici pour la faire tourner sans Mac (les tests Swift, cas 26, la vérifient aussi).
  const rule = web.match(/static func endsWait\(requestAcct: String\?, sender: String\?\) -> Bool \{\s*let owner = requestAcct \?\? "", from = sender \?\? ""\s*if owner\.isEmpty \{ return true \}\s*return from == owner\s*\}/);
  assert.ok(rule, "règle endsWait inchangée");
  const endsWait = (owner, from) => ((owner ?? "") === "" ? true : (from ?? "") === owner);
  assert.equal(endsWait("a1", "a2"), false);
  assert.equal(endsWait("a1", undefined), false);
  assert.equal(endsWait("a1", "a1"), true);
  assert.equal(endsWait(undefined, "a2"), true);
});

test("17 nov. : pour récupérer le fichier, ni « Touche Télécharger » ni cercle sans preuve « prêt »", () => {
  assert.match(web, /if !requesting \{ return getBanner == \.ready \? \["Télécharger", "Download"\] : \[\] \}/);
  assert.match(web, /if !requesting, !downloading \{ return getStep\(getBanner\) \}/);
  assert.match(web, /if !requesting \{ return getStep\(GetBanner\.of\(waiting: true, proven: false, verdict: getVerdict, fileVisible: lastReady\?\.isEmpty == false\)\) \}/);
  // Le seul « Touche Télécharger » sans réserve du mode « récupérer » est celui de la preuve.
  assert.match(web, /case \.ready:\s*return Step\(verb: "C'est prêt ! Touche", target: "Télécharger"/);
});

test("relecture ChatGPT : sans preuve, aucune consigne directe « Touche Télécharger »", () => {
  const block = web.slice(web.indexOf("private func getStep("), web.indexOf("private var currentStep: Step {"));
  const cases = block.split(/case \./).slice(1);
  for (const c of cases) {
    if (c.startsWith("ready:")) continue;
    assert.doesNotMatch(c, /target: "Télécharger"/, "seul le cas « prêt » dit « Touche Télécharger »");
    assert.doesNotMatch(c, /touche-le/i);
  }
  assert.match(block, /case \.unproven:[\s\S]*?verb: "Vérifie la date", target: "de ton export"/);
});

test("relecture ChatGPT (18 nov.) : une date d'aujourd'hui n'est jamais présentée comme « ta demande »", () => {
  const strings = visibleStrings(web);
  for (const s of strings) assert.doesNotMatch(s, /Ta demande d'aujourd'hui|Ta demande est bien enregistrée/, `texte trop affirmatif : ${s}`);
  assert.match(web, /if existing && today \{ return "Demande du jour en cours" \}/);
  assert.match(web, /title: "Une demande d'aujourd'hui est en cours ✓"/);
  // « prêt » exige EXACTEMENT une ligne prête de plus que la référence (qui compte les anciens fichiers du même jour), revue 2 s plus tard.
  assert.match(web, /if let baseline, signature != nil, !ambiguous, r == baseline \+ 1, readyStable \{ return \.ready \}/);
});

test("vidéo du 18 nov. : une demande en attente visible n'encourage jamais une nouvelle demande", () => {
  // Liste lue sans « Créer une exportation » visible : une demande déjà en cours est reconnue quand même.
  assert.match(web, /let homeSettled = \[createSince, listSince\]\.contains/);
  // Le temps de la reconnaître : pas de « Touche Créer une exportation », pas de cercle.
  assert.match(web, /if pendingSeen, requesting, !finished \{\s*return Step\(verb: "Un instant :", target: "une demande est déjà là"/);
  assert.match(web, /if pendingSeen \{ return \[\] \}/);
  // Sur la liste, jamais « Oups, pas le bon bouton ».
  assert.match(web, /if ExportProof\.listIsCalm\(screen: screenKey, rowsShown: .*?\) \{ return \}\s*warn\("Oups, pas le bon bouton !"/);
});

test("vidéo du 18 nov. : ligne d'aujourd'hui sans preuve : texte rassurant, confirmation à la main, jamais « C'est demandé »", () => {
  assert.match(web, /if todayPendingShown, Date\(\)\.timeIntervalSince\(sent\) > 6 \{\s*return Step\(verb: "Demande du jour trouvée :", target: "ne refais rien"/);
  const alert = web.slice(web.indexOf("private func askConfirmRequest()"), web.indexOf("private func warnDuplicate()"));
  assert.match(alert, /self\.manualConfirm = true\s*self\.existingRequest = true\s*self\.existingToday = true/);
  assert.match(web, /if !existingRequest \|\| manualConfirm \{ badSettings = ExportProof\.problem\(lastSummary\) \}/);
  assert.match(web, /unsure: unsureShown\)/);
});

test("vidéo du 18 nov. : une carte prête dit « Expire le », jamais prise pour une demande en attente", () => {
  assert.match(web, /var DATED = \/\^\(demandée le\|demandé le\|requested on\|expire le\|expires on\|expires\)\\b\//);
  assert.match(web, /if \(!ready && EXPIRES\.test\(datedLine\(lines\[i\]\)\)\) continue;/);
  // La demande encore « En attente » n'est jamais prête, même si un autre fichier vient d'arriver.
  assert.match(web, /if p > 0 \{ return \.pending \}[\s\S]{0,700}?if let baseline, signature != nil, !ambiguous, r == baseline \+ 1, readyStable \{ return \.ready \}/);
});

test("18 nov. (Victor) : bandeau court, compris sans tout lire", () => {
  // Chaque consigne des étapes de demande et de récupération tient en une phrase courte.
  const zone = web.slice(web.indexOf("if pendingSeen, requesting, !finished {"), web.indexOf("if !requesting, !downloading { return getStep(getBanner) }"))
    + web.slice(web.indexOf("private func getStep("), web.indexOf("private var currentStep: Step {"));
  const tips = [...zone.matchAll(/tip: "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
  assert.ok(tips.length >= 8);
  // Exception : le texte « Un fichier est disponible » (21 nov.) a été validé mot pour mot par Victor et ChatGPT.
  const validated = "Je ne peux pas encore confirmer que c'est celui de ta demande. Vérifie sa date et ses informations avant de le télécharger.";
  for (const t of tips) if (t !== validated) assert.ok(t.length <= 75, `consigne trop longue (${t.length}) : ${t}`);
  assert.ok(tips.includes(validated));
  assert.match(web, /static let tip = "Instagram prépare ton fichier\. Tu peux revenir dans Zieuton\."/);
});

test("relecture ChatGPT (18 nov., 14 h 09) : le fichier prêt n'est reconnu que si la correspondance est sûre", () => {
  // Référence fixée seulement avec UNE seule carte « En attente » du jour, qui a une empreinte (compte, catégorie, format).
  assert.match(web, /guard mine\.count == 1, let sig = Self\.signature\(of: mine\[0\]\) else \{/);
  // Un fichier ne compte que s'il a la même empreinte que la demande suivie.
  assert.match(web, /return Self\.signature\(of: row\) == signature/);
  // Relecture ChatGPT (15 h 33) : identifiants exacts (chiffres, « . », « _ » gardés), jamais « prêt » sans empreinte,
  // et une référence sans empreinte (build 17) est oubliée.
  assert.doesNotMatch(web, /CharacterSet\.letters\.inverted/);
  assert.match(web, /subtracting\(CharacterSet\(charactersIn: "\._"\)\)/);
  assert.match(web, /self\.baseline = signature == nil \? nil : baseline/);
  // « prêt » doit être revu au moins 2 s plus tard, sinon il retombe.
  assert.match(web, /if now\.timeIntervalSince\(at\) >= Self\.stableFor \{ readyStable = true \}/);
  assert.match(web, /readySeenAt = nil\s*readyStable = false/);
  // L'empreinte est gardée avec la référence (l'app peut être fermée pendant l'attente).
  assert.match(web, /static let signature = "zy\.export\.signature"/);
  assert.match(web, /if let sig = proof\.signature \{ store\.set\(sig, forKey: Key\.signature\) \}/);
  // Sans « prêt », jamais de notification C : markReady n'est appelé que sur un verdict « prêt ».
  assert.match(web, /if verdict == \.ready \{ self\.markReady\(\) \} else \{ self\.report\(verdict\) \}/);
});

test("relecture ChatGPT (18 nov., 14 h 09) : Instagram fermé sans preuve, la page passe sur « Demande à vérifier »", () => {
  // Seulement à la vraie fermeture d'Instagram (pas quand une fenêtre passe par-dessus).
  assert.match(web, /if isBeingDismissed, LeaveHint\.leftUnsure\(requesting: requesting, finished: finished, tapped: sentAt != nil, toCheck: toCheck,\s*todayShown: todayPendingShown, pendingSeen: pendingSeen\) \{\s*onLeftUnsure\?\(todayPendingShown \|\| proof\.pendingToday\)/);
  assert.match(web, /meta\.onLeftUnsure = \{ \[weak self\] today in\s*self\?\.webView\.evaluateJavaScript\("window\.zyeutoMeta && window\.zyeutoMeta\('unsure', \{ today: \\\(today\) \}\); true"\)/);
  // Coque 25 (25 nov., Victor) : « à vérifier » est suivie aussi, pour le compte affiché, mais jamais comme une demande prouvée :
  // pas de « C'est demandé » (askedShown), pas de référence tant que la carte « En attente » du jour n'est pas lue.
  const unsure = web.slice(web.indexOf("meta.onLeftUnsure ="), web.indexOf("meta.onFile ="));
  assert.match(unsure, /ExportWatcher\.shared\.leftUnsure\(acct: acct\)/);
  assert.doesNotMatch(unsure, /\.requested\(/);
  const left = web.slice(web.indexOf("func leftUnsure(acct: String?)"), web.indexOf("private func confirmUnsure()"));
  assert.match(left, /if isWaiting, !store\.bool\(forKey: Key\.unsure\) \{ ExportWatcher\.log\("[^"]*"\); return \}/, "une demande prouvée n'est jamais rétrogradée");
  assert.match(left, /store\.set\(true, forKey: Key\.askedShown\)/, "jamais « C'est demandé »");
  assert.match(left, /proof = ReadyProof\(day: now\)/, "aucune référence : « prêt » exige toujours la preuve ReadyProof");
  // Confirmée quand la référence est fixée (carte « En attente » du jour, lue deux fois) : mêmes échéances, texte « Où en est ton export ? ».
  assert.match(web, /if store\.bool\(forKey: Key\.unsure\), before\.baseline == nil, proof\.baseline != nil \{ confirmUnsure\(\) \}/);
  const confirm = web.slice(web.indexOf("private func confirmUnsure()"), web.indexOf("/// Sécurité du suivi (build 22) : la page dit"));
  assert.doesNotMatch(confirm, /Key\.requested/, "même heure de demande, donc mêmes échéances");
});

test("coque 25 : une notification touchée ouvre la demande et lance une vérification, même après un démarrage à froid", () => {
  assert.match(app, /if NoticePlan\.all\.contains\(id\) \{ AppDelegate\.openCheck\(tries: 20\) \}/);
  assert.doesNotMatch(app, /openExport\(\)/, "Instagram ne s'ouvre jamais tout seul");
  const open = web.slice(web.indexOf("func openCheck() {"), web.indexOf("/// Notification « C'est demandé » touchée"));
  assert.match(open, /guard pageReady else \{ checkWhenReady = true; return \}/);
  assert.match(open, /zyeutoMeta\('check'\)/);
  assert.match(open, /ExportWatcher\.shared\.checkFromNotification\(\)/);
  assert.match(web, /if checkWhenReady \{ openCheck\(\) \}/);
  // La page apprend qu'une vérification commence.
  assert.match(web, /onState\?\("checking", Date\(\)\)/);
});

test("relecture ChatGPT (18 nov., 15 h 44) : deux demandes indiscernables, jamais « prêt », même après réouverture", () => {
  assert.match(web, /if let baseline, signature != nil, !ambiguous, r == baseline \+ 1, readyStable \{ return \.ready \}/);
  assert.match(web, /static let ambiguous = "zy\.export\.ambiguous"/);
  assert.match(web, /ambiguous: store\.bool\(forKey: Key\.ambiguous\)/);
  assert.match(web, /if proof\.ambiguous \{ store\.set\(true, forKey: Key\.ambiguous\) \}/);
  assert.match(web, /proof\.ambiguous != before\.ambiguous \{ saveProof\(\) \}/);
  // Effacée avec le reste quand la demande se termine ou est refaite.
  assert.match(web, /static var all: \[String\] \{ \[[^\]]*\bambiguous\b[^\]]*\] \+ legacy \}/);
});

test("relecture ChatGPT (18 nov., 15 h 55) : cercle sur la seule carte possible, autre compte, ligne à vérifier", () => {
  // « Télécharger » n'est entouré que s'il n'y en a qu'un dans toute la liste (testé aussi sur page : tests/lecteur/cercle-telecharger).
  assert.match(web, /if \(inner\(every\)\.length !== 1\) return null;/);
  // Une demande en attente d'un autre compte ne compte pas ; une carte sans empreinte lisible compte toujours.
  assert.match(web, /guard let signature, let sig = Self\.signature\(of: row\) else \{ return true \}\s*return sig == signature/);
  // Le bandeau « prêt » donne la date « Expire le » de la bonne ligne, dans les deux cas (récupération et guet).
  // Relecture ChatGPT (16 h 10) : la date vient de la carte lue (identifiedExpiry), jamais d'un calcul « jour + 4 ».
  assert.equal((web.match(/tip: GetBanner\.readyTip\(expiry: ExportWatcher\.shared\.identifiedExpiry\(ready: lastReady\),/g) || []).length, 2);
  const tipFn = web.slice(web.indexOf("static func readyTip("), web.indexOf("static func dayText("));
  assert.doesNotMatch(tipFn, /keepDays|byAdding/, "aucune date calculée dans la consigne");
  assert.doesNotMatch(web, /tip: "Juste en dessous\."/);
});

test("sécurité du suivi (build 22) : reprise sans preuve, fin gardée en mémoire, rappels réels", () => {
  const resume = web.slice(web.indexOf("func resume(acct:"), web.indexOf("func watchInfo("));
  assert.match(resume, /guard WatchSync\.resumeAccepted\(/);
  assert.match(resume, /store\.set\(true, forKey: Key\.askedShown\)/, "jamais de nouvelle « C'est demandé »");
  assert.doesNotMatch(resume, /markReady|onReady|Key\.baseline|Key\.ready\b|NoticePlan\.asked/, "la reprise ne fabrique ni preuve ni « prêt »");
  assert.match(resume, /proof = ReadyProof\(day: existing && !today \? nil : at\)/, "pas de référence : ReadyProof la refait seulement sur la liste réelle");
  const clear = web.slice(web.indexOf("    func clear() {"), web.indexOf("    private func markReady()"));
  assert.match(clear, /store\.set\(ended, forKey: Key\.endedFor\)/, "une demande finie n'est jamais reprise");
  assert.doesNotMatch(web, /static var all: \[String\] \{[^}]*endedFor/, "endedFor survit à clear()");
  assert.match(web, /getPendingNotificationRequests/, "« Rappel programmé » vient des rappels enregistrés chez iOS");
  assert.match(web, /window\.zyeutoWatchInfo && window\.zyeutoWatchInfo\(/);
});

test("relecture ChatGPT (21 nov.) : un téléchargement seul n'efface jamais le suivi", () => {
  const meta = web.slice(web.indexOf("final class MetaViewController"));
  const fin = meta.slice(meta.indexOf("func downloadDidFinish(_ download: WKDownload)"), meta.indexOf("func download(_ download: WKDownload, didFailWithError"));
  assert.doesNotMatch(fin, /ExportWatcher|clear\(\)/, "le fichier est d'abord analysé par la page (exportEnded)");
  assert.doesNotMatch(web, /func downloaded\(\)|\.downloaded\(\)/);
});

test("vidéo build 22 (21 nov.) : « Télécharger » vu sans changement de verdict redessine le bandeau", () => {
  const rec = web.slice(web.indexOf("let fileWas = lastReady?.isEmpty == false"), web.indexOf("if guarding, !guardReady, verdict == .ready { guardIsReady() }"));
  assert.ok(rec.length > 0 && rec.length < 1500, "bloc de lecture de la liste trouvé");
  assert.match(rec, /let fileChanged = GetBanner\.fileChanged\(before: fileWas, after: lastReady\?\.isEmpty == false\)/);
  assert.match(rec, /verdict != getVerdict \|\| fileChanged \{ getVerdict = verdict; showStep\(\) \}/, "suivi en cours : redessin aussi si le fichier vu change");
  assert.match(rec, /!watcher\.isWaiting, !requesting, !downloading, fileChanged \{ showStep\(\) \}/, "sans suivi : redessin aussi");
  assert.doesNotMatch(rec, /markReady|guardIsReady\(\)\s*\}?\s*$/, "aucune preuve « prêt » fabriquée ici");
});

// Build 26 (29 nov., Victor) : diagnostic copiable, plan B, retour d'Instagram.
test("build 26 : journal gardé sur le téléphone, « Copier le diagnostic » sans pseudo", () => {
  assert.match(web, /case "diag":/);
  assert.match(web, /UIPasteboard\.general\.string = text/);
  assert.match(web, /static let journalKey = "zy\.diag\.journal"/);
  // Le journal n'est pas dans Key.all : il survit à la fin d'une demande.
  const all = web.slice(web.indexOf("static var all: [String]"), web.indexOf("+ legacy", web.indexOf("static var all: [String]")));
  assert.doesNotMatch(all, /journal/);
  // Jamais le texte des lignes d'Instagram (qui contient le pseudo) : seulement des nombres et des dates d'expiration.
  const rec = web.slice(web.indexOf("fileprivate func received(_ body"), web.indexOf("let v = observe(", web.indexOf("fileprivate func received(_ body")));
  assert.doesNotMatch(rec, /log\([^\n]*(rows|ready)\.joined/);
  assert.match(rec, /ReadyProof\.expiry\(\$0\)/);
});

test("build 26 : plan B seulement après une notification touchée et un verdict inconnu (jamais hors ligne)", () => {
  assert.match(web, /if tap, verdict == \.unknown \{ self\.onPlanB\?\(\) \}/);
  assert.match(web, /fromTap = true\n\s*check\("notification touchée"\)/);
  assert.match(web, /window\.zyeutoMeta && window\.zyeutoMeta\('planB'\)/);
});

test("build 26 : « Commencer l'exportation » touché fige la référence de la preuve", () => {
  assert.equal((web.match(/sentAt = Date\(\)\n(\s*\/\/[^\n]*\n)?\s*proof\.freeze\(\)/g) || []).length, 2);
});

// Build 27 (30 nov.) : le diagnostic montre le début du texte lu, sans jamais le pseudo.
test("build 27 : texte lu au journal, pseudo masqué, demande déjà vue qui reste vue", () => {
  const w = readFileSync(new URL("../ios/Zieuton/WebViewController.swift", import.meta.url), "utf8");
  assert.match(w, /static func excerpt\(_ rows: \[String\]\?\) -> String/);
  assert.match(w, /with: "compte \(\$1\)"/);
  assert.match(w, /ExportWatcher\.log\("lignes en attente lues : " \+ ExportWatcher\.excerpt\(lastRows\)\)/);
  assert.match(w, /proof\.alreadyPending && \(rowsFresh \|\| pendingSeen\)/);
});


// FOU-128 (5 déc.) : la fin d'un abonnement n'arrive pas par Transaction.updates. La coque relit les achats à chaque retour
// dans l'app, sinon Plus restait actif tant que l'app n'était pas relancée.
test("Zieuton Plus : les achats sont relus à chaque retour dans l'app", () => {
  const fg = web.match(/willEnterForegroundNotification,[\s\S]*?\n {8}\}/);
  assert.ok(fg, "observateur de retour au premier plan introuvable");
  assert.match(fg[0], /PlusStore\.shared\.refresh\(\)/);
});

test("FOU-145 (build 34, 6 déc.) : un fichier vu prêt avant d'ouvrir Instagram compte pour la preuve du téléchargement", () => {
  const call = web.slice(web.indexOf("self.dlFromRequest = DownloadProof.fromRequest("), web.indexOf("tappedLine: line, readyRows:"));
  assert.match(call, /DownloadProof\.listReady\(watcherReady: ExportWatcher\.shared\.isReady,/);
  assert.match(web, /static func listReady\(watcherReady: Bool, guardReady: Bool, verdict: ReadyProof\.Verdict\?\) -> Bool \{\s*watcherReady \|\| guardReady \|\| verdict == \.ready/);
});

test("FOU-149 : la sauvegarde iCloud est attendue 15 s au plus (la page relance ensuite la recherche)", () => {
  const download = web.slice(web.indexOf("private static func download()"), web.indexOf("private static func isCurrent("));
  const loop = download.match(/for i in 0\.\.<(\d+) \{\s*Thread\.sleep\(forTimeInterval: ([\d.]+)\)/);
  assert.ok(loop, "boucle d'attente introuvable");
  assert.equal(Number(loop[1]) * Number(loop[2]), 15);
});

test("Build 34 (6 déc.) : le bandeau ne clignote plus sur « Je ne reconnais pas encore cet écran »", () => {
  // Retour de WhatsApp : les heures « vu à l'écran » sont décalées du temps passé ailleurs.
  assert.match(web, /addObserver\(self, selector: #selector\(appPaused\), name: UIApplication\.willResignActiveNotification/);
  assert.match(web, /addObserver\(self, selector: #selector\(appResumed\), name: UIApplication\.didBecomeActiveNotification/);
  const resumed = web.slice(web.indexOf("@objc private func appResumed()"), web.indexOf("/// Fait le point : écran de connexion ?"));
  for (const v of ["seenCode", "seenCaptcha", "seenScreen", "seenFlow", "seenLogin", "lostCheckFrom"]) assert.ok(resumed.includes(`r(&${v})`), v);
  // Fil d'Instagram après la connexion : retour à l'export, une seule fois, avant le calcul de « perdu ».
  const watch = web.slice(web.indexOf("private func watch()"), web.indexOf("let lost = !login"));
  assert.match(watch, /if sawLogin, !feedReturned, sentAt == nil[^{]*BannerClock\.isHomeFeed\(webView\.url\) \{\s*feedReturned = true/);
});

test("Build 34 (6 déc., mode avion) : au retour dans l'app, la vérification part dès que l'app est active, pas 30 s plus tard", () => {
  const active = web.slice(web.indexOf("func appBecameActive()"), web.indexOf("func checkNow()"));
  assert.match(active, /startTimer\(\)\s*tickWhenReady\(\)/);
  assert.match(active, /private func tickWhenReady\(tries: Int = 12\)/);
  assert.match(active, /canCheck\(active: UIApplication\.shared\.applicationState == \.active,\s*hasWindow: WebViewController\.current\?\.view\.window != nil\) \{ tick\(\); return \}/);
  assert.match(active, /asyncAfter\(deadline: \.now\(\) \+ 0\.5\) \{ \[weak self\] in self\?\.tickWhenReady\(tries: tries - 1\) \}/);
});
