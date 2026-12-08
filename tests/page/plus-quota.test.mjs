// FOU-128 (5 déc., avant le build final) : la limite gratuite et Plus, scénario par scénario, sans iPhone.
// Gratuit = 2 imports puis 1 mise à jour par mois ; un compte ajouté n'a pas de version gratuite ; chaque compte a son Plus ;
// la fin d'un abonnement remet la limite ; une restauration ne donne pas le Plus d'un autre compte.
// Ouvre index.html dans Chromium (Playwright) comme dans l'app iPhone. Lancer : npm run test:lecteur.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function app() {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, locale: "fr-FR", reducedMotion: "reduce" });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.addInitScript(() => {
    window.ZYEUTO_APP = { version: 13, embedded: true };
    window.__sent = [];
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => window.__sent.push(m) } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, demoTourDone: true, me: { name: "Victor" } }));
  });
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await page.evaluate(() => { document.getElementById("first").hidden = true; });
  return page;
}
// Un import d'export (k = numéro, base = préfixe des abonnés pour changer de compte Instagram).
const imp = (page, k, base = "vic") => page.evaluate(async ([k, base]) => {
  const followers = {};
  for (let i = 0; i < 300 - k * 5; i++) followers[base + i] = 1700000000 + i;
  const date = new Date(Date.now() - (10 - k) * 3600e3);
  pending = { followers, following: null, date, dated: true, exact: true, source: "export.zip" };
  await commit(date.toISOString());
  delete prefs.importAsk; savePrefs(); renderAll(); document.getElementById("ia")?.remove();
  return { n: state.snapshots.length, plus: !$("plus").hidden, waiting: !!plusWaiting, mini: $("plus-mini-s").textContent };
}, [k, base]);
const PLUS = (slots, result) => ({ active: !!slots[1], plan: slots[1] || "", plusSlots: slots, ...(result ? { result } : {}) });

test("gratuit : départ et 1re comparaison offerts, puis une mise à jour par mois (fichier gardé, pas importé)", async () => {
  const page = await app();
  assert.deepEqual(await imp(page, 0), { n: 1, plus: false, waiting: false, mini: "Ta comparaison est offerte" });
  const second = await imp(page, 1);
  assert.equal(second.n, 2); assert.match(second.mini, /^Prochaine offerte dans 3[01] jours$/);
  const third = await imp(page, 2);
  assert.equal(third.n, 2); assert.equal(third.plus, true); assert.equal(third.waiting, true);
  assert.match(await page.textContent("#plus-why"), /mise à jour gratuite du mois est déjà faite/);
  await page.evaluate(() => closePlus());
  assert.equal(await page.evaluate(() => state.snapshots.length), 2);
  // Un mois plus tard : la mise à jour est de nouveau offerte.
  await page.evaluate(() => { prefs.lastFreeAt = new Date(Date.now() - 32 * 864e5).toISOString(); savePrefs(); renderAll(); });
  assert.equal(await page.textContent("#plus-mini-s"), "Ta mise à jour du mois est offerte");
  assert.equal((await imp(page, 3)).n, 3);
  assert.deepEqual(page.errors, []);
});

test("gratuit : supprimer le dernier import ou effacer l'historique ne redonne pas de comparaison gratuite", async () => {
  const page = await app();
  for (const k of [0, 1]) await imp(page, k);
  // « Supprimer le dernier import » : 1 import reste, la comparaison du mois a déjà été faite.
  await page.evaluate(() => dropLastImport());
  assert.equal(await page.evaluate(() => canUpdateFree()), false);
  assert.match(await page.textContent("#plus-mini-s"), /^Prochaine offerte dans 3[01] jours$/);
  const again = await imp(page, 2);
  assert.equal(again.n, 1); assert.equal(again.plus, true);
  await page.evaluate(() => closePlus());
  // « Effacer l'historique » : le 1er import (rien à comparer) reste offert, pas la comparaison suivante.
  await page.evaluate(async () => { state = emptyState(); await save(); renderAll(); });
  assert.equal((await imp(page, 3)).n, 1);
  assert.equal((await imp(page, 4)).plus, true);
  await page.evaluate(() => closePlus());
  // Un mois plus tard : de nouveau offerte.
  await page.evaluate(() => { prefs.lastFreeAt = new Date(Date.now() - 32 * 864e5).toISOString(); savePrefs(); renderAll(); });
  assert.equal((await imp(page, 5)).n, 2);
  assert.deepEqual(page.errors, []);
});

test("gratuit : « Annuler » juste après une comparaison (bilan déjà vu) ne la redonne pas", async () => {
  const page = await app();
  await imp(page, 0);
  // La comparaison du mois s'affiche (bilan des départs) avec « Annuler » dans le bandeau.
  await page.evaluate(async ([k]) => {
    const followers = {};
    for (let i = 0; i < 300 - k * 5; i++) followers["vic" + i] = 1700000000 + i;
    const date = new Date(Date.now() - 9 * 3600e3);
    pending = { followers, following: null, date, dated: true, exact: true, source: "export.zip" };
    await commit(date.toISOString());
  }, [1]);
  assert.equal(await page.isVisible("#undo"), true);
  await page.click("#undo");
  await page.waitForFunction(() => state.snapshots.length === 1);
  // L'import est bien retiré, mais la comparaison gratuite du mois reste utilisée : sinon importer, lire les départs
  // puis annuler donnerait des comparaisons gratuites à volonté.
  assert.equal(await page.evaluate(() => canUpdateFree()), false);
  assert.match(await page.textContent("#toast-text"), /Import annulé/);
  const again = await imp(page, 2);
  assert.equal(again.n, 1); assert.equal(again.plus, true);
  await page.evaluate(() => closePlus());
  assert.deepEqual(page.errors, []);
});

test("gratuit : « Annuler » le tout 1er import (rien comparé) le laisse offert", async () => {
  const page = await app();
  await page.evaluate(async () => {
    const followers = {};
    for (let i = 0; i < 300; i++) followers["vic" + i] = 1700000000 + i;
    const date = new Date(Date.now() - 10 * 3600e3);
    pending = { followers, following: null, date, dated: true, exact: true, source: "export.zip" };
    await commit(date.toISOString());
  });
  await page.click("#undo");
  await page.waitForFunction(() => state.snapshots.length === 0);
  assert.equal((await imp(page, 0)).n, 1);
  assert.equal((await imp(page, 1)).n, 2);
  assert.deepEqual(page.errors, []);
});

test("Plus pris pendant l'attente : le fichier s'importe à la fermeture de l'écran doré ; fin d'abonnement = limite de retour", async () => {
  const page = await app();
  for (const k of [0, 1]) await imp(page, k);
  assert.equal((await imp(page, 2)).waiting, true);
  await page.evaluate(() => $("plus-buy").click());
  await page.evaluate((d) => window.zyeutoPlus(d), PLUS({ 1: "fr.zyeuto.plus.mois" }, "ok"));
  assert.equal(await page.evaluate(() => !$("goat").hidden), true);
  await page.click("#goat-ok");
  await page.waitForFunction(() => state.snapshots.length === 3);
  assert.equal((await imp(page, 3)).n, 4);
  // L'abonnement s'arrête (l'app renvoie l'état sans Plus) : la limite gratuite revient, sans écran doré ni erreur.
  await page.evaluate((d) => window.zyeutoPlus(d), PLUS({}));
  assert.equal(await page.evaluate(() => hasPlus()), false);
  assert.match(await page.textContent("#plus-status"), /^Version gratuite : une mise à jour par mois\./);
  assert.equal((await imp(page, 4)).plus, true);
  assert.deepEqual(page.errors, []);
});

test("compte ajouté : pas de version gratuite, Plus du compte 2 acheté avec fr.zyeuto.plus2.*, et il ne sert pas au compte 1", async () => {
  const page = await app();
  for (const k of [0, 1]) await imp(page, k);
  await page.evaluate(async () => { await addAccount(); prefs.me = { name: "Mathéo" }; savePrefs(); renderAll(); });
  const first = await imp(page, 0, "mat");
  assert.equal(first.n, 0); assert.equal(first.plus, true);
  assert.match(await page.textContent("#plus-why"), /Le compte de Mathéo n.a pas la version gratuite\s?: elle est déjà prise par Victor/);
  await page.evaluate(() => {
    window.__sent.length = 0;
    window.zyeutoPlus({ active: false, plan: "", plusSlots: {}, products: ["an", "mois", "avie"].map((k) => ({ id: "fr.zyeuto.plus2." + k, price: "1,99 €", period: k === "an" ? "year" : k === "mois" ? "month" : "" })) });
    $("plus-buy").click();
  });
  assert.deepEqual(await page.evaluate(() => window.__sent.filter((m) => m.type === "plus" && m.action === "buy")), [{ type: "plus", action: "buy", id: "fr.zyeuto.plus2.an" }]);
  await page.evaluate((d) => window.zyeutoPlus(d), PLUS({ 2: "fr.zyeuto.plus2.an" }, "ok"));
  await page.click("#goat-ok");
  await page.waitForFunction(() => state.snapshots.length === 1);
  // Retour sur le compte 1 : toujours en version gratuite, et la restauration ne lui donne pas le Plus de Mathéo.
  await page.evaluate(async () => { await goAccount("a1"); });
  assert.equal(await page.evaluate(() => hasPlus()), false);
  await page.evaluate(() => { openPlus(); $("plus-restore2").click(); });
  await page.evaluate((d) => window.zyeutoPlus(d), PLUS({ 2: "fr.zyeuto.plus2.an" }, "restored"));
  assert.equal(await page.textContent("#plus-msg"), "Aucun Zieuton Plus trouvé pour le compte de Victor. Chaque compte a son propre Plus.");
  assert.equal(await page.evaluate(() => $("goat").hidden), true);
  assert.deepEqual(page.errors, []);
});

test("gratuit : supprimer le compte ajouté qui avait la version gratuite, puis le rajouter, ne redonne pas de comparaison", async () => {
  const page = await app();
  // Le compte 1 n'a jamais servi : la version gratuite va au compte ajouté, qui fait son départ et sa comparaison du mois.
  await page.evaluate(async () => { await addAccount(); renderAll(); });
  assert.equal((await imp(page, 0)).n, 1);
  assert.equal((await imp(page, 1)).n, 2);
  assert.equal(await page.evaluate(() => freeAcctId()), "a2");
  // On le supprime, on le rajoute et on réimporte : le départ reste offert, pas une 2e comparaison dans le mois.
  await page.evaluate(async () => { await deleteAccount(); await addAccount(); renderAll(); });
  assert.equal((await imp(page, 2)).n, 1);
  const again = await imp(page, 3);
  assert.equal(again.n, 1); assert.equal(again.plus, true);
  await page.evaluate(() => closePlus());
  // Un mois plus tard : de nouveau offerte.
  await page.evaluate(() => { for (const k of ["lastFreeAt", "freeSpentAt"]) if (prefs[k]) prefs[k] = new Date(Date.now() - 32 * 864e5).toISOString(); savePrefs(); renderAll(); });
  assert.equal((await imp(page, 4)).n, 2);
  assert.deepEqual(page.errors, []);
});

test("passer d'un abonnement à À vie : Zieuton rappelle d'arrêter l'abonnement, et « Gérer mon abonnement » reste là", async () => {
  const page = await app();
  await imp(page, 0);
  const products = ["an", "mois", "avie"].map((k) => ({ id: "fr.zyeuto.plus." + k, price: "2,99 €", period: k === "an" ? "year" : k === "mois" ? "month" : "" }));
  await page.evaluate(([d, products]) => { window.zyeutoPlus({ ...d, products }); renderAll(); }, [PLUS({ 1: "fr.zyeuto.plus.mois" }), products]);
  assert.equal(await page.isVisible("#plus-manage"), false, "réglages fermés"); // la ligne est dans les réglages
  assert.equal(await page.evaluate(() => $("plus-manage").hidden), false);
  await page.evaluate(() => { openPlus("change"); selectPlan("fr.zyeuto.plus.avie"); $("plus-buy").click(); });
  assert.deepEqual(await page.evaluate(() => window.__sent.filter((m) => m.action === "buy").map((m) => m.id)), ["fr.zyeuto.plus.avie"]);
  // L'App Store : l'achat à vie l'emporte, mais l'abonnement au mois continue d'être facturé tant qu'il n'est pas arrêté.
  await page.evaluate((d) => window.zyeutoPlus(d), PLUS({ 1: "fr.zyeuto.plus.avie" }, "ok"));
  assert.match(await page.textContent("#goat"), /arrête ton abonnement/);
  await page.click("#goat-ok");
  assert.equal(await page.evaluate(() => $("plus-manage").hidden), false, "« Gérer mon abonnement » reste accessible");
  // Un achat à vie direct (sans abonnement avant) : pas de rappel, pas de ligne.
  const page2 = await app();
  await imp(page2, 0);
  await page2.evaluate(([products]) => { window.zyeutoPlus({ ...{ active: false, plan: "", plusSlots: {} }, products }); openPlus(); selectPlan("fr.zyeuto.plus.avie"); $("plus-buy").click(); }, [products]);
  await page2.evaluate((d) => window.zyeutoPlus(d), PLUS({ 1: "fr.zyeuto.plus.avie" }, "ok"));
  assert.doesNotMatch(await page2.textContent("#goat"), /arrête ton abonnement/);
  await page2.click("#goat-ok");
  assert.equal(await page2.evaluate(() => $("plus-manage").hidden), true);
  assert.deepEqual(page.errors, []); assert.deepEqual(page2.errors, []);
});

test("supprimer un compte ajouté qui a Plus : message juste pour un abonnement et pour À vie (pas d'impasse « résilie-le »)", async () => {
  const page = await app();
  await imp(page, 0);
  await page.evaluate(async () => { await addAccount(); prefs.me = { name: "Mathéo" }; savePrefs(); renderAll(); });
  const tryDel = (d) => page.evaluate((d) => { window.zyeutoPlus(d); $("acct-del").click(); return { toast: $("toast-text").textContent, n: accts().length, confirm: !$("acct-del-confirm").hidden }; }, d);
  const sub = await tryDel(PLUS({ 2: "fr.zyeuto.plus2.mois" }));
  assert.match(sub.toast, /Arrête son abonnement.*quand la période payée sera finie/);
  assert.equal(sub.confirm, false);
  const life = await tryDel(PLUS({ 2: "fr.zyeuto.plus2.avie" }));
  assert.match(life.toast, /Plus à vie : ce Plus reste attaché à ce compte/);
  assert.doesNotMatch(life.toast, /résilie/);
  assert.equal(life.n, 2);
  // Plus terminé : la suppression est proposée.
  const ended = await tryDel(PLUS({}));
  assert.equal(ended.confirm, true);
  assert.deepEqual(page.errors, []);
});

test("gratuit : une horloge qui a été fausse (année suivante) ne bloque pas la mise à jour gratuite pendant des mois", async () => {
  const page = await app();
  for (const k of [0, 1]) await imp(page, k);
  // La 2e comparaison a été faite avec l'iPhone réglé un an trop tard ; l'horloge est revenue à l'heure.
  await page.evaluate(() => { prefs.lastFreeAt = new Date(Date.now() + 365 * 864e5).toISOString(); savePrefs(); renderAll(); });
  assert.match(await page.textContent("#plus-mini-s"), /^Prochaine offerte dans 3[01] jours$/);
  assert.ok(await page.evaluate(() => Date.parse(prefs.lastFreeAt) <= Date.now()));
  assert.deepEqual(page.errors, []);
});

test("restauration : « Aucun achat » si rien, boutons rendus ; sur le site (hors app), aucune limite", async () => {
  const page = await app();
  await page.evaluate(() => { openPlus(); $("plus-restore2").click(); });
  assert.equal(await page.textContent("#plus-restore2"), "Recherche…");
  await page.evaluate((d) => window.zyeutoPlus(d), PLUS({}, "none"));
  assert.equal(await page.textContent("#plus-msg"), "Aucun achat Zieuton Plus trouvé sur ce compte Apple.");
  assert.equal(await page.evaluate(() => $("plus-restore2").disabled), false);
  // Le site : rien n'est vendu, pas de limite.
  const web = await browser.newPage({ locale: "fr-FR", reducedMotion: "reduce" });
  await web.addInitScript(() => localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, demoTourDone: true })));
  await web.goto("file://" + root + "index.html");
  await web.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await web.evaluate(() => { document.getElementById("first").hidden = true; });
  for (const k of [0, 1, 2, 3]) await imp(web, k);
  assert.equal(await web.evaluate(() => state.snapshots.length), 4);
  assert.equal(await web.evaluate(() => $("plus-block").hidden), true);
});
