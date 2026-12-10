// FOU-137 (rejeu du build 32, 4 déc.) : la pastille « Plus bas : fais défiler » apparaissait par-dessus le vrai « Enregistrer »
// d'une fenêtre d'Instagram, parce que le « Enregistrer » de la page dessous, hors de l'écran, était pris pour le bouton à toucher.
// Lancer : npm run test:lecteur.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
const swift = readFileSync(root + "ios/Zieuton/WebViewController.swift", "utf8");
const m = swift.match(/static let readerJS = #"""\n([\s\S]*?)\n\s*"""#/);
if (!m) throw new Error("bloc readerJS introuvable dans WebViewController.swift");
const COUNT = swift.match(/static let countScript = """\n([\s\S]*?)\n\s*"""/)[1].replace(/\\\n/g, "\n");
const READER = m[1]
  .replace("__START__", JSON.stringify(["commencer l'exportation", "start export"]))
  .replace("__CREATE__", JSON.stringify(["créer une exportation", "create export"]))
  .replace("__DL__", COUNT);

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function ring(query, { sansFeuille = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 700 } });
  await page.addInitScript(() => {
    window.__sent = [];
    const h = (n) => ({ postMessage: (b) => window.__sent.push({ n, b }) });
    window.webkit = { messageHandlers: { zyeutoState: h("state"), zyeutoTap: h("tap"), zyeutoRing: h("ring") } };
  });
  await page.goto("file://" + root + "tests/lecteur/pages/avertir-feuille-enregistrer.html" + query);
  if (sansFeuille) await page.evaluate(() => document.querySelector(".feuille").remove());
  await page.evaluate(READER);
  await page.evaluate(() => window.__zyRing(["enregistrer", "save"]));
  await page.waitForTimeout(700);
  const r = await page.evaluate(() => window.__sent.filter((x) => x.n === "ring").map((x) => x.b));
  const bas = await page.evaluate(() => { const b = document.querySelector(".feuille button"); if (!b) return null; const q = b.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y)]; });
  await page.close();
  return { last: r.at(-1), all: r, bas };
}

test("fenêtre « Avertir » ouverte : on entoure son « Enregistrer », jamais celui de la page dessous", async () => {
  const a = await ring("");
  const n = a.last.split(",").map(Number);
  assert.equal(n.length, 5, a.last);
  assert.equal(n[4], 0, "bouton à l'écran : un cercle, pas de pastille");
  assert.deepEqual([n[0], n[1]], a.bas, "le cercle est sur l'« Enregistrer » de la fenêtre");
});

test("fenêtre recouverte par un calque transparent : ni cercle ni pastille « Plus bas »", async () => {
  const a = await ring("?voile=1");
  assert.ok(a.all.every((s) => s === "" || !/,1$/.test(s)), "jamais de pastille « Plus bas » : " + JSON.stringify(a.all));
  assert.equal(a.last, "");
});

test("sans fenêtre, bouton du résumé hors de l'écran : la pastille « Plus bas » reste proposée", async () => {
  const a = await ring("", { sansFeuille: true });
  assert.match(a.last, /,1$/);
});
