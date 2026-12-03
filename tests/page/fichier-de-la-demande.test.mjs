// FOU-145 (iPhone, build 30, 3 déc., vidéo 13 h 26) : le bon fichier, téléchargé dans Zieuton sur la ligne « Expire le 07/12 »
// qu'il avait lui-même désignée, a été importé (1 139 abonnés), puis Zieuton a demandé « Est-ce bien le fichier de ta demande ? »
// et l'accueil est resté sur « Export à vérifier ». Cause : le .zip d'Instagram n'a qu'une heure « DOS » (sans fuseau), qui ne
// prouve rien. Correctif : la coque 31 dit à la page que le fichier vient de la ligne de la demande (DownloadProof) ; la page
// termine alors la demande sans question. Un fichier partagé d'ailleurs, ou d'une autre ligne, garde la question.
// Lancer : npm run test:lecteur.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { makeZip, followersJson, names, DIR } from "../helpers.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

const accts = [{ id: "a1", slot: 1, h: [], n: 0 }];
const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
async function open(prefs) {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, locale: "fr-FR", reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((p) => {
    window.__sent = [];
    window.ZYEUTO_APP = { version: 31, embedded: true };
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => window.__sent.push(m) } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, ...p }));
  }, prefs);
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await page.evaluate(() => { window.zyeutoNotif({ status: "authorized" }); renderAll(); renderGuided(); });
  page.errors = errors;
  return page;
}
const of = (page, type) => page.evaluate((t) => window.__sent.filter((m) => m.type === t), type);

// Un .zip comme ceux d'Instagram : heure « DOS » seulement (pas d'heure exacte), daté d'il y a quelques minutes.
async function zipB64(minsAgo = 5) {
  const file = makeZip([{ name: DIR + "followers_1.json", text: followersJson(names("ami", 0, 1139)) }], { date: new Date(Date.now() - minsAgo * 60000) });
  return Buffer.from(await file.arrayBuffer()).toString("base64");
}
// Envoi du fichier comme la coque (window.zyeutoFile), avec ou sans l'origine « ligne de la demande ».
async function sendFile(page, b64, origin) {
  await page.evaluate(async ([b, o]) => {
    window.zyeutoFile.begin("instagram-vifrnt-2026-12-03.zip", b.length, o);
    window.zyeutoFile.add(b);
    await window.zyeutoFile.end();
  }, [b64, origin]);
}

test("fichier téléchargé sur la ligne de la demande : demande terminée, aucune question, carte « Mettre à jour »", async () => {
  const req = ago(10);
  const page = await open({ accts, acctCur: "a1", requestAcct: "a1", requestedAt: req, readyAt: ago(2) });
  await sendFile(page, await zipB64(), { from: "request" });
  await page.waitForFunction(() => state.snapshots.length === 1);
  assert.equal(await page.evaluate(() => state.snapshots[0].count), 1139);
  const ended = await of(page, "exportEnded");
  assert.equal(ended.length, 1);
  assert.equal(ended[0].reason, "imported");
  assert.equal(ended[0].requestedAt, req);
  assert.equal(await page.evaluate(() => reqPending()), false);
  assert.equal(await page.evaluate(() => !!(prefs.requestKept || prefs.importAsk)), false);
  await page.waitForTimeout(3000);
  assert.equal(await page.locator("#ia").count(), 0, "jamais « Est-ce bien le fichier de ta demande ? »");
  assert.notEqual(await page.textContent("#weekly-title"), "Export à vérifier");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("même sans « prêt » noté par la page : la preuve de la coque suffit", async () => {
  const page = await open({ accts, acctCur: "a1", requestAcct: "a1", requestedAt: ago(10) });
  await sendFile(page, await zipB64(), { from: "request" });
  await page.waitForFunction(() => state.snapshots.length === 1);
  assert.equal(await page.evaluate(() => reqPending()), false);
  assert.equal((await of(page, "exportEnded")).length, 1);
  await page.close();
});

test("fichier sans origine (partagé depuis Fichiers, ou coque plus ancienne) : la question reste", async () => {
  const page = await open({ accts, acctCur: "a1", requestAcct: "a1", requestedAt: ago(10), readyAt: ago(2) });
  await sendFile(page, await zipB64(), null);
  await page.waitForFunction(() => state.snapshots.length === 1);
  assert.deepEqual(await of(page, "exportEnded"), []);
  assert.equal(await page.evaluate(() => reqPending()), true);
  assert.equal(await page.evaluate(() => !!prefs.importAsk), true, "la question sera posée");
  await page.close();
});

test("ligne de la demande, mais heure exacte du .zip AVANT la demande : jamais terminé tout seul", async () => {
  const page = await open({ accts, acctCur: "a1", requestAcct: "a1", requestedAt: ago(10), readyAt: ago(2) });
  await page.evaluate(async () => {
    const followers = {};
    for (let i = 0; i < 1139; i++) followers["ami" + i] = 1700000000 + i;
    const d = new Date(Date.now() - 60 * 60000);
    pending = { followers, following: null, date: d, dated: true, exact: true, source: "export.zip", fromRequest: true };
    await commit(d.toISOString());
  });
  assert.deepEqual(await of(page, "exportEnded"), []);
  assert.equal(await page.evaluate(() => prefs.importAsk && prefs.importAsk.old), true);
  await page.close();
});

test("importVerdict : la preuve de la coque ne passe jamais avant une heure exacte contraire, ni sans .zip daté", async () => {
  const page = await open({});
  const r = await page.evaluate(() => {
    const req = new Date(Date.now() - 10 * 60000).toISOString();
    const after = new Date(Date.now() - 5 * 60000).toISOString(), before = new Date(Date.now() - 60 * 60000).toISOString();
    return [
      importVerdict(after, true, req, false, false, true),
      importVerdict(before, true, req, true, true, true),
      importVerdict(after, false, req, false, true, true),
      importVerdict(after, true, req, false, true, false),
    ];
  });
  assert.deepEqual(r, ["proves", "old", "unsure", "unsure"]);
  await page.close();
});
