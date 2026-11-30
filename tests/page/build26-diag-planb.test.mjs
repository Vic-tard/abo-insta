// Build 26 (29 nov., Victor) : compléments du suivi des exports.
// - « Copier le diagnostic » dans Réglages → Aide : seulement avec la coque 13, envoie { type: "diag" } et dit « copié » ;
// - plan B : une notification touchée, la vérification cachée n'a rien lu (zyeutoMeta('planB')) : la liste Instagram s'ouvre
//   à l'écran en mode « get », comme « Vérifier mon export ». Rien n'est ouvert sans demande en cours, ni pendant la démo ;
// - une vérification sans réponse claire ne fait plus reculer la carte (tests/page/carte-export.test.mjs).
// Lancer : npm run test:lecteur.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
async function open(prefs, version = 13) {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, locale: "fr-FR", reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(([p, v]) => {
    window.__sent = [];
    window.ZYEUTO_APP = { version: v, embedded: true };
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => window.__sent.push(m) } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, demoTourDone: true, ...p }));
  }, [prefs, version]);
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  page.errors = errors;
  return page;
}
const of = (page, type) => page.evaluate((t) => window.__sent.filter((m) => m.type === t), type);

test("« Copier le diagnostic » : visible avec la coque 13, envoie la demande à la coque, puis « copié »", async () => {
  const page = await open({});
  assert.equal(await page.evaluate(() => document.getElementById("diag-btn").hidden), false);
  await page.evaluate(() => { openStPage("st-help"); });
  await page.click("#diag-btn");
  assert.deepEqual(await of(page, "diag"), [{ type: "diag" }]);
  await page.evaluate(() => window.zyeutoDiag({ copied: true, lines: 20 }));
  await page.waitForFunction(() => /Diagnostic copié/.test(document.body.innerText));
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("coque 12 ou plus ancienne : pas de ligne « Copier le diagnostic » (repli)", async () => {
  const page = await open({}, 12);
  assert.equal(await page.evaluate(() => document.getElementById("diag-btn").hidden), true);
  await page.close();
});

test("plan B : la liste Instagram s'ouvre en mode « get », sans rien toucher à la place de l'utilisateur", async () => {
  const page = await open({ requestedAt: ago(20) });
  await page.evaluate(() => { window.__sent.length = 0; window.zyeutoMeta("planB"); });
  await page.waitForFunction(() => window.__sent.some((m) => m.type === "meta"), null, { timeout: 3000 });
  const meta = await of(page, "meta");
  assert.equal(meta.length, 1);
  assert.equal(meta[0].mode, "get");
  assert.match(await page.evaluate(() => document.body.innerText), /je t'ouvre ta liste Instagram/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("plan B ignoré sans demande en cours, ou si le fichier est déjà vu prêt", async () => {
  for (const p of [{}, { requestedAt: ago(20), readyAt: ago(1) }]) {
    const page = await open(p);
    await page.evaluate(() => { window.__sent.length = 0; window.zyeutoMeta("planB"); });
    await page.waitForTimeout(1200);
    assert.deepEqual(await of(page, "meta"), [], JSON.stringify(p));
    await page.close();
  }
});
