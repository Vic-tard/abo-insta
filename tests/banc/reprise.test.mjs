// FOU-135 (banc, scénarios E31 à E34 et E27 de docs/FOU-135-SUIVI-EXPORT.md) : la reprise et la fin du suivi, de bout en bout.
// Étage 3 : la VRAIE page (index.html), dans un état donné, envoie (ou n'envoie pas) exportResume / exportEnded à une fausse coque.
// Étage 2 : le message envoyé passe dans la VRAIE décision de la coque (WatchSync, bloc EXPORT-PROOF), avec l'état de la coque
// du scénario. Sans compilateur Swift (CI Linux), seul l'étage 3 tourne. Lancer : npm run test:banc.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
let browser, dir, brain = null;
before(async () => {
  browser = await chromium.launch();
  dir = mkdtempSync(join(tmpdir(), "reprise-"));
  if (spawnSync("swiftc", ["--version"]).status === 0) {
    const swift = readFileSync(root + "ios/Zieuton/WebViewController.swift", "utf8");
    const block = swift.match(/\/\/ EXPORT-PROOF:BEGIN[\s\S]*?\/\/ EXPORT-PROOF:END/)[0];
    writeFileSync(join(dir, "ExportProof.swift"), "import Foundation\n" + block);
    writeFileSync(join(dir, "main.swift"), "import Foundation\n" + readFileSync(root + "tests/banc/Reprise.swift", "utf8"));
    execFileSync("swiftc", ["-o", join(dir, "reprise"), join(dir, "ExportProof.swift"), join(dir, "main.swift")]);
    brain = join(dir, "reprise");
  }
});
after(async () => { await browser?.close(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const H = 3600e3;
const iso = (ms) => new Date(ms).toISOString();
const ACCTS = [{ id: "a1", slot: 1, h: [], n: 0 }, { id: "a2", slot: 2, h: [], n: 0 }];

// Étage 3 : la page avec ses réglages ; la fausse coque répond à « watch » avec watchInfo, et garde tout ce que la page envoie.
async function page(prefs, watchInfo, act = null) {
  const p = await browser.newPage({ viewport: { width: 393, height: 852 }, locale: "fr-FR", reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(([prefs, info]) => {
    window.__sent = [];
    window.ZYEUTO_APP = { version: 13, embedded: true };
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => {
      window.__sent.push(m);
      if (m.type === "watch" && info) setTimeout(() => window.zyeutoWatchInfo && window.zyeutoWatchInfo(info), 0);
    } } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, accts: [{ id: "a1", slot: 1, h: [], n: 0 }, { id: "a2", slot: 2, h: [], n: 0 }], acctCur: "a1", ...prefs }));
  }, [prefs, watchInfo]);
  await p.goto("file://" + root + "index.html");
  await p.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await p.evaluate(() => { window.zyeutoNotif && window.zyeutoNotif({ status: "authorized" }); askWatch(); });
  await p.waitForTimeout(300);
  if (act) await p.evaluate(act);
  await p.waitForTimeout(200);
  const sent = await p.evaluate(() => window.__sent.filter((m) => m.type === "exportResume" || m.type === "exportEnded"));
  await p.close();
  assert.deepEqual(errors, [], "aucune erreur dans la page");
  return sent;
}
// Étage 2 : la décision de la coque pour ce message.
function coque(msg, etat, now = Date.now()) {
  if (!brain) return null;
  const out = execFileSync(brain, { input: JSON.stringify([{ id: "x", msg, coque: etat, now: iso(now) }]) }).toString();
  return JSON.parse(out).accepted;
}
const libre = { hasWatch: false, watchedAt: null, owner: null, endedFor: null };

test("E31 : la page garde une demande confirmée, la coque ne suit plus rien → reprise envoyée et acceptée", async () => {
  const req = iso(Date.now() - 2 * H);
  const sent = await page({ requestedAt: req, requestAcct: "a1" }, { waiting: false, ready: false, reminders: 0 });
  assert.equal(sent.length, 1, "une seule reprise");
  assert.equal(sent[0].type, "exportResume");
  assert.equal(sent[0].proven, true);
  assert.equal(sent[0].requestedAt, req, "même heure");
  assert.equal(sent[0].acct, "a1", "même compte");
  const ok = coque(sent[0], libre);
  if (ok !== null) assert.equal(ok, true, "la coque reprend le suivi");
});

test("E32 : même cas avec une demande « à vérifier » → reprise prudente (unsure), acceptée", async () => {
  const req = iso(Date.now() - 2 * H);
  const sent = await page({ requestedAt: req, requestAcct: "a1", requestUnsure: true }, { waiting: false, ready: false, reminders: 0 });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].proven, false, "jamais présentée comme prouvée");
  assert.equal(sent[0].unsure, true);
  const ok = coque(sent[0], libre);
  if (ok !== null) assert.equal(ok, true);
});

test("E33 : demande déjà terminée côté coque (endedFor), ou de plus de 4 jours → aucune reprise", async () => {
  const req = iso(Date.now() - 2 * H);
  const sent = await page({ requestedAt: req, requestAcct: "a1" }, { waiting: false, ready: false, reminders: 0 });
  const ok = coque(sent[0], { ...libre, endedFor: req });
  if (ok !== null) assert.equal(ok, false, "une demande terminée n'est jamais reprise par la coque");
  const vieux = await page({ requestedAt: iso(Date.now() - 97 * H), requestAcct: "a1" }, { waiting: false, ready: false, reminders: 0 });
  assert.deepEqual(vieux, [], "plus de 4 jours : la page ne demande pas de reprise");
});

test("E33b : la coque suit déjà la demande → la page n'envoie rien", async () => {
  const req = iso(Date.now() - 2 * H);
  const sent = await page({ requestedAt: req, requestAcct: "a1" }, { waiting: true, ready: false, reminders: 3, requestedAt: req, acct: "a1" });
  assert.deepEqual(sent, []);
});

test("E34 : fin envoyée pour un autre compte, ou pour une autre demande → refusée, le suivi continue", async () => {
  const req = Date.now() - 2 * H;
  const suivi = { hasWatch: true, watchedAt: iso(req), owner: "a1", endedFor: null };
  const autreCompte = coque({ type: "exportEnded", reason: "cleared", acct: "a2", requestedAt: iso(req) }, suivi);
  if (autreCompte !== null) assert.equal(autreCompte, false, "autre compte : refusé");
  const autreDemande = coque({ type: "exportEnded", reason: "cleared", acct: "a1", requestedAt: iso(req - 3 * 60e3) }, suivi);
  if (autreDemande !== null) assert.equal(autreDemande, false, "heure à plus de 2 min : refusé");
  const bonne = coque({ type: "exportEnded", reason: "cleared", acct: "a1", requestedAt: iso(req) }, suivi);
  if (bonne !== null) assert.equal(bonne, true, "même compte, même demande : accepté");
  // Côté page : la demande du compte a1 pendant que le compte a2 est affiché n'est jamais reprise ni terminée depuis a2.
  const sent = await page({ requestedAt: iso(req), requestAcct: "a1", acctCur: "a2" }, { waiting: false, ready: false, reminders: 0 });
  assert.deepEqual(sent, [], "le compte a2 n'agit jamais sur la demande du compte a1");
});

test("E27 : import d'un ancien fichier pendant l'attente → la page ne met pas fin au suivi", async () => {
  const req = Date.now() - 2 * H;
  // Verdict de l'import : fichier fait avant la demande (heure exacte) → « old ». Seul « proves » envoie exportEnded.
  const sent = await page({ requestedAt: iso(req), requestAcct: "a1" }, { waiting: true, ready: false, reminders: 3, requestedAt: iso(req), acct: "a1" },
    () => { const v = importVerdict(new Date(Date.now() - 3 * 864e5).toISOString(), true, prefs.requestedAt, true, false, false); window.__v = v; if (v === "proves") endWatchImported(new Date().toISOString()); });
  assert.deepEqual(sent, [], "aucune fin envoyée pour un ancien fichier");
  // Et la coque refuserait de toute façon une fin « imported » datée avant la demande.
  const ok = coque({ type: "exportEnded", reason: "imported", acct: "a1", requestedAt: iso(req), importedAt: iso(req - 864e5) },
    { hasWatch: true, watchedAt: iso(req), owner: "a1", endedFor: null });
  if (ok !== null) assert.equal(ok, false);
});
