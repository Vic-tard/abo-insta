// Build 34 (vidéo de Victor du 6 déc., 17h21) : après une réinstallation, la sauvegarde iCloud n'a pas été proposée,
// puis l'app a écrit un historique VIDE par-dessus. Cause : iCloud peut mettre plus de 30 s à rendre le fichier ;
// la réponse « pas trouvée » armait la sauvegarde automatique d'un téléphone vide.
// Règles : un téléphone vide n'écrit jamais dans iCloud ; « pas trouvée » ne conclut rien (on recherche à chaque ouverture) ;
// une sauvegarde trouvée pendant la démo est proposée en la quittant. Lancer : npm run test:lecteur.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

// L'app iPhone (coque avec iCloud), téléphone vide juste après une réinstallation. Les messages à l'app vont dans window.__sent.
async function app(context) {
  const page = await (context || browser).newPage({ viewport: { width: 375, height: 667 }, locale: "fr-FR", reducedMotion: "reduce" });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.addInitScript(() => {
    window.ZYEUTO_APP = { version: 13, embedded: true, icloud: true, channels: true, signed: true };
    window.__sent = [];
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => window.__sent.push(m) } } };
  });
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await page.waitForFunction(() => window.__sent.some((m) => m.type === "ready"));
  return page;
}
const icloudMsgs = (page) => page.evaluate(() => window.__sent.filter((m) => m && m.type === "icloud").map((m) => m.action));
const reply = (page, m) => page.evaluate((x) => window.zyeutoICloud(x), m);

test("téléphone vide : « pas trouvée » n'arme rien, aucune sauvegarde vide n'est écrite, on recherche à la prochaine ouverture", async () => {
  const context = await browser.newContext();
  const page = await app(context);
  assert.deepEqual(await icloudMsgs(page), ["check"]);
  await reply(page, { action: "found", found: false });
  // L'app vit sa vie (réglages enregistrés, rendu) : jamais de « save » tant qu'il n'y a aucun import.
  await page.evaluate(() => { savePrefs(); renderAll(); icloudQueue(); });
  await page.waitForTimeout(3200);
  assert.deepEqual(await icloudMsgs(page), ["check"]);
  assert.equal(await page.evaluate(() => !!prefs.icloudArmed), false);
  // Prochaine ouverture (iCloud a eu le temps de descendre le fichier) : on recherche, et on propose.
  const again = await app(context);
  assert.deepEqual(await icloudMsgs(again), ["check"]);
  await reply(again, { action: "found", found: true, savedAt: "2026-12-04T17:30:00Z" });
  assert.equal(await again.textContent("#ico-t"), "Ta sauvegarde iCloud est là");
  assert.deepEqual([...page.errors, ...again.errors], []);
  await context.close();
});

test("sauvegarde retrouvée pendant la démo : proposée en quittant la démo", async () => {
  const page = await app();
  await page.evaluate(() => enterDemo());
  await page.waitForFunction(() => DEMO);
  await reply(page, { action: "found", found: true, savedAt: "2026-12-04T17:30:00Z" });
  assert.equal(await page.$("#icloud-offer"), null);
  await page.evaluate(() => leaveDemo(true));
  assert.equal(await page.textContent("#ico-t"), "Ta sauvegarde iCloud est là");
  assert.deepEqual(page.errors, []);
});

test("démo quittée sans réponse encore : Zieuton recherche de nouveau la sauvegarde", async () => {
  const page = await app();
  await page.evaluate(() => { enterDemo(); });
  await page.waitForFunction(() => DEMO);
  await page.evaluate(() => { window.__sent.length = 0; leaveDemo(true); });
  assert.deepEqual(await icloudMsgs(page), ["check"]);
});

test("après un vrai import, la sauvegarde automatique part bien dans iCloud", async () => {
  const page = await app();
  await reply(page, { action: "found", found: false });
  await page.evaluate(async () => {
    const followers = {};
    for (let i = 0; i < 120; i++) followers["ami" + i] = 1700000000 + i;
    const date = new Date(Date.now() - 3600e3);
    pending = { followers, following: null, date, dated: true, exact: true, source: "export.zip" };
    await commit(date.toISOString());
  });
  await page.waitForFunction(() => window.__sent.some((m) => m.type === "icloud" && m.action === "save"), null, { timeout: 6000 });
  const save = await page.evaluate(() => window.__sent.find((m) => m.type === "icloud" && m.action === "save"));
  assert.equal(save.count, 1);
  assert.deepEqual(page.errors, []);
});
