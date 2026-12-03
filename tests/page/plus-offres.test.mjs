// FOU-128 (Victor, 3 déc.) : nouvelle direction visuelle de Zieuton Plus, raccordée à l'achat.
// - écran des offres : zieuteur doré en haut (visage et pattes visibles sur petit iPhone), 3 formules en lignes,
//   prix localisé d'Apple pour le compte concerné, « Paiement unique » pour la formule à vie, bouton « Continuer avec … » ;
// - prix indisponible : état clair, achat de cette formule impossible, bouton Réessayer ;
// - annulation dans la fenêtre d'Apple : on reste sur les offres, sans erreur ni écran doré ;
// - seul un achat confirmé (ou une restauration) ouvre l'écran doré ; un import en attente reprend à sa fermeture ;
// - encart Plus de l'accueil : aperçu doré, « Mises à jour illimitées », « Découvrir Plus », sous l'action principale.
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

const PRICES = (slot = "") => [
  { id: `fr.zyeuto.plus${slot}.an`, price: slot ? "9,99 €" : "14,99 €", period: "year" },
  { id: `fr.zyeuto.plus${slot}.mois`, price: slot ? "1,99 €" : "2,99 €", period: "month" },
  { id: `fr.zyeuto.plus${slot}.avie`, price: slot ? "19,99 €" : "29,99 €", period: "" },
];

// L'app iPhone avec un premier import fait. Les messages envoyés à l'app sont notés dans window.__sent.
async function app({ width = 375, height = 667, colorScheme = "light", imports = 1 } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "fr-FR", reducedMotion: "reduce", colorScheme });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.ZYEUTO_APP = { version: 12, embedded: true };
    window.__sent = [];
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => window.__sent.push(m) } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, demoTourDone: true }));
  });
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await page.evaluate(async (n) => {
    for (let k = 0; k < n; k++) {
      const followers = {};
      for (let i = 0; i < 300 - k * 5; i++) followers["ami" + i] = 1700000000 + i;
      const date = new Date(Date.now() - (n - k) * 86400e3);
      pending = { followers, following: null, date, dated: true, exact: true, source: "export.zip" };
      await commit(date.toISOString());
    }
    document.getElementById("first").hidden = true;
    delete prefs.importAsk; savePrefs(); renderAll(); document.getElementById("ia")?.remove();
  }, imports);
  page.errors = errors;
  return page;
}
const plusMsgs = (page) => page.evaluate(() => window.__sent.filter((m) => m && m.type === "plus"));
const reply = (page, d) => page.evaluate((x) => window.zyeutoPlus(x), d);
const offers = (page) => page.evaluate(() => ({
  open: !document.getElementById("plus").hidden,
  goat: !document.getElementById("goat").hidden,
  buy: document.getElementById("plus-buy").textContent, buyOff: document.getElementById("plus-buy").disabled,
  msg: document.getElementById("plus-msg").hidden ? "" : document.getElementById("plus-msg").textContent,
  retry: !document.getElementById("plus-retry").hidden,
  rows: [...document.querySelectorAll(".plus-plan")].map((b) => b.querySelector(".pl-t b").textContent.trim() + " | " + b.querySelector(".pl-pr").innerText.replace(/\s+/g, " ").trim() + (b.classList.contains("off") ? " | off" : "")),
}));

test("offres : titre, deux bénéfices, prix Apple du compte, période, « Paiement unique », bouton qui reprend le choix", async () => {
  const page = await app();
  await page.evaluate(() => openPlus());
  let o = await offers(page);
  assert.equal(o.open, true);
  assert.equal(await page.textContent("#plus-t"), "Zieute quand tu veux");
  assert.deepEqual(await page.$$eval(".plus-perks li", (l) => l.map((x) => x.textContent.slice(1).trim())), ["Mises à jour illimitées", "Ton Zieuteur en or"]);
  // On demande les prix à l'app ; tant qu'Apple n'a pas répondu, on ne peut pas acheter.
  assert.deepEqual((await plusMsgs(page)).map((m) => m.action), ["get"]);
  assert.equal(o.buy, "Chargement des prix…"); assert.equal(o.buyOff, true);
  await reply(page, { active: false, plan: "", plusSlots: {}, products: PRICES() });
  o = await offers(page);
  assert.deepEqual(o.rows, ["À l'année −58 % | 14,99 € par an", "Au mois | 2,99 € par mois", "À vie | 29,99 € Paiement unique"]);
  assert.equal(await page.textContent("#plus-an-sub"), "soit 1,25 €/mois");
  assert.equal(o.buy, "Continuer avec l'année"); assert.equal(o.buyOff, false); assert.equal(o.msg, ""); assert.equal(o.retry, false);
  await page.click('.plus-plan[data-plan="fr.zyeuto.plus.mois"]');
  assert.equal((await offers(page)).buy, "Continuer avec le mois");
  await page.click('.plus-plan[data-plan="fr.zyeuto.plus.avie"]');
  assert.equal((await offers(page)).buy, "Continuer avec la formule à vie");
  // Toujours accessibles : fermeture, restauration, renouvellement, liens légaux.
  for (const sel of ["#plus-x", "#plus-restore2", "#plus-later"]) assert.equal(await page.locator(sel).isVisible(), true, sel);
  const legal = await page.textContent(".plus-legal");
  assert.match(legal, /se renouvellent toutes seules/);
  assert.match(legal, /Conditions d'utilisation \(Apple\)/); assert.match(legal, /Conditions de vente/); assert.match(legal, /Confidentialité/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("prix indisponible : la formule le dit, ne s'achète pas ; tout indisponible = message clair et Réessayer", async () => {
  const page = await app();
  await page.evaluate(() => openPlus());
  // Apple ne renvoie pas la formule à vie.
  await reply(page, { active: false, products: PRICES().slice(0, 2) });
  let o = await offers(page);
  assert.equal(o.rows[2], "À vie | Prix indisponible | off");
  assert.equal(o.buyOff, false, "l'année reste achetable");
  // Une ligne indisponible ne se choisit pas…
  await page.locator('.plus-plan[data-plan="fr.zyeuto.plus.avie"]').dispatchEvent("click");
  assert.equal((await offers(page)).buy, "Continuer avec l'année");
  // … et si la formule choisie devient indisponible, le bouton et le message le disent.
  await page.evaluate(() => selectPlan("fr.zyeuto.plus.avie"));
  o = await offers(page);
  assert.equal(o.buy, "Formule indisponible"); assert.equal(o.buyOff, true);
  assert.match(o.msg, /pas disponible pour l'instant/);
  await page.evaluate(() => document.getElementById("plus-buy").click());
  assert.equal((await plusMsgs(page)).filter((m) => m.action === "buy").length, 0, "aucun achat demandé");
  await page.close();

  // Aucune réponse d'Apple : au bout de 8 s, tout passe indisponible, avec Réessayer.
  const p2 = await app();
  await p2.clock.install();
  await p2.evaluate(() => openPlus());
  await p2.clock.runFor(8500);
  o = await offers(p2);
  assert.deepEqual(o.rows.map((r) => r.endsWith("| off")), [true, true, true]);
  assert.equal(o.buyOff, true); assert.equal(o.retry, true);
  assert.match(o.msg, /prix de l'App Store ne sont pas disponibles/);
  await p2.click("#plus-retry");
  assert.equal((await plusMsgs(p2)).filter((m) => m.action === "get").length, 2, "Réessayer redemande les prix");
  await reply(p2, { active: false, products: PRICES() });
  o = await offers(p2);
  assert.equal(o.buyOff, false); assert.equal(o.msg, ""); assert.equal(o.retry, false);
  assert.deepEqual(p2.errors, []);
  await p2.close();
});

test("compte 2 : prix et achat des produits du compte 2 (fr.zyeuto.plus2.*)", async () => {
  const page = await app();
  await page.evaluate(() => { curAcct().slot = 2; openPlus(); });
  await reply(page, { active: false, products: [...PRICES(), ...PRICES("2")] });
  const o = await offers(page);
  assert.deepEqual(o.rows, ["À l'année −58 % | 9,99 € par an", "Au mois | 1,99 € par mois", "À vie | 19,99 € Paiement unique"]);
  await page.click("#plus-buy");
  assert.equal((await plusMsgs(page)).find((m) => m.action === "buy").id, "fr.zyeuto.plus2.an");
  await page.close();
});

test("annulation dans la fenêtre d'Apple : on reste sur les offres, sans erreur ni écran doré", async () => {
  const page = await app();
  await page.evaluate(() => openPlus());
  await reply(page, { active: false, products: PRICES() });
  await page.click("#plus-buy");
  let o = await offers(page);
  assert.equal(o.buy, "Un instant…"); assert.equal(o.buyOff, true);
  assert.equal((await plusMsgs(page)).find((m) => m.action === "buy").id, "fr.zyeuto.plus.an");
  await reply(page, { active: false, products: PRICES(), result: "cancel" });
  o = await offers(page);
  assert.equal(o.open, true); assert.equal(o.goat, false); assert.equal(o.msg, "");
  assert.equal(o.buy, "Continuer avec l'année"); assert.equal(o.buyOff, false);
  assert.equal(await page.locator("#confetti").evaluate((c) => c.classList.contains("top")), false);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("achat confirmé : écran doré prune et or ; Plus actif sans achat lancé ici : pas de fête", async () => {
  const page = await app();
  await page.evaluate(() => openPlus());
  await reply(page, { active: false, products: PRICES() });
  await page.click("#plus-buy");
  // L'app prévient d'abord que Plus est actif (achat vérifié), puis envoie le résultat.
  await reply(page, { active: true, plan: "fr.zyeuto.plus.an", plusSlots: { 1: "fr.zyeuto.plus.an" }, products: PRICES() });
  let o = await offers(page);
  assert.equal(o.open, false); assert.equal(o.goat, true);
  await reply(page, { active: true, plan: "fr.zyeuto.plus.an", plusSlots: { 1: "fr.zyeuto.plus.an" }, products: PRICES(), result: "ok" });
  assert.equal(await page.textContent("#goat-plan"), "Plus à l'année");
  assert.equal(await page.locator("#goat-img").evaluate((i) => i.complete && i.naturalWidth > 0), true, "zieuteur doré affiché");
  await page.click("#goat-ok");
  assert.equal((await offers(page)).goat, false);
  await page.close();

  // Plus arrive tout seul (acheté sur un autre iPhone) pendant que les offres sont ouvertes : pas d'écran doré.
  const p2 = await app();
  await p2.evaluate(() => openPlus());
  await reply(p2, { active: true, plan: "fr.zyeuto.plus.mois", plusSlots: { 1: "fr.zyeuto.plus.mois" }, products: PRICES() });
  o = await offers(p2);
  assert.equal(o.goat, false); assert.equal(o.open, false);
  assert.deepEqual(p2.errors, []);
  await p2.close();
});

test("import en attente : il reprend à la fermeture de l'écran doré, pas avant", async () => {
  const page = await app({ imports: 2 });
  await page.evaluate(() => {
    const followers = {};
    for (let i = 0; i < 280; i++) followers["ami" + i] = 1700000000 + i;
    const date = new Date();
    plusWaiting = { pending: { followers, following: null, date, dated: true, exact: true, source: "export.zip" }, takenAt: date.toISOString() };
    openPlus("import");
  });
  assert.match(await page.textContent("#plus-why"), /Ton fichier est prêt/);
  await reply(page, { active: false, products: PRICES() });
  await page.click("#plus-buy");
  await reply(page, { active: true, plan: "fr.zyeuto.plus.an", plusSlots: { 1: "fr.zyeuto.plus.an" }, products: PRICES(), result: "ok" });
  assert.equal((await offers(page)).goat, true);
  assert.equal(await page.evaluate(() => state.snapshots.length), 2, "pas encore importé");
  await page.click("#goat-ok");
  await page.waitForFunction(() => state.snapshots.length === 3);
  assert.deepEqual(page.errors, []);
  await page.close();
});

for (const [w, h] of [[375, 667], [393, 852]]) {
  test(`mise en page ${w} × ${h} : visage et pattes visibles, formules et bouton doré sans défiler`, async () => {
    const page = await app({ width: w, height: h });
    await page.evaluate(() => openPlus());
    await reply(page, { active: false, products: PRICES() });
    await page.waitForFunction(() => document.getElementById("plus-art").complete);
    const art = await page.locator("#plus-art").evaluate((img) => {
      const r = img.getBoundingClientRect(), s = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
      // Zone du visage et des pattes dans l'image d'origine (1100 × 614) : x 260 à 870, y 70 à 500.
      const ox = (r.width - img.naturalWidth * s) / 2, oy = (r.height - img.naturalHeight * s) * 0.62;
      return { ok: img.naturalWidth > 0, left: r.left + ox + 260 * s, right: r.left + ox + 870 * s, top: r.top + oy + 70 * s, bottom: r.top + oy + 500 * s, boxL: r.left, boxR: r.right, boxT: r.top, boxB: r.bottom };
    });
    assert.ok(art.ok, "image chargée");
    assert.ok(art.left >= art.boxL && art.right <= art.boxR, "pattes dans le cadre (gauche/droite)");
    assert.ok(art.top >= art.boxT - 1 && art.bottom <= art.boxB, "visage et pattes dans le cadre (haut/bas)");
    const buy = await page.locator("#plus-buy").boundingBox();
    assert.ok(buy.y + buy.height <= h, "bouton doré visible");
    const last = await page.locator('.plus-plan[data-plan="fr.zyeuto.plus.avie"]').boundingBox();
    assert.ok(last.y + last.height <= buy.y, "les trois formules au-dessus du bouton, sans défiler");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "pas de défilement horizontal");
    await page.close();
  });
}

test("accueil : encart Plus avec aperçu doré, « Mises à jour illimitées », « Découvrir Plus », sous l'action principale", async () => {
  const page = await app({ width: 393, height: 852 });
  const mini = await page.evaluate(() => ({
    shown: !document.getElementById("plus-mini").hidden,
    t: document.getElementById("plus-mini-t").textContent,
    cta: document.getElementById("plus-mini-cta").textContent,
  }));
  assert.deepEqual(mini, { shown: true, t: "Mises à jour illimitées", cta: "Découvrir Plus ›" });
  await page.waitForFunction(() => document.getElementById("plus-mini-art").complete);
  assert.equal(await page.locator("#plus-mini-art").evaluate((i) => i.naturalWidth > 0), true);
  const go = await page.locator("#wk-go").boundingBox(), card = await page.locator("#plus-mini").boundingBox();
  assert.ok(card.y > go.y + go.height, "l'action principale reste au-dessus");
  assert.ok(card.height < go.height * 2.2, "l'encart reste plus discret que l'action principale");
  await page.click("#plus-mini");
  assert.equal((await offers(page)).open, true);
  // Avec Plus : l'encart le dit, sans « Découvrir Plus ».
  await page.evaluate(() => closePlus());
  await reply(page, { active: true, plan: "fr.zyeuto.plus.an", plusSlots: { 1: "fr.zyeuto.plus.an" }, products: PRICES() });
  assert.equal(await page.textContent("#plus-mini-t"), "Zieuton Plus activé");
  assert.equal(await page.locator("#plus-mini-cta").isHidden(), true);
  assert.deepEqual(page.errors, []);
  await page.close();
});
