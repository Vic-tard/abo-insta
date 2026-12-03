// FOU-135 (banc de test bout en bout, étages 1 et 2) : chaque scénario de tests/banc/scenarios.mjs est rejoué dans chaque variante
// d'écriture d'Instagram (tests/banc/instagram.mjs). Étage 1 : le VRAI lecteur (bloc LECTEUR-INSTAGRAM) lit les pages fabriquées.
// Étage 2 : ce qu'il a lu passe dans le VRAI cerveau de la coque (ExportProof, ReadyProof, bloc EXPORT-PROOF), compilé avec
// tests/banc/Banc.swift. Sans compilateur Swift (CI Linux), seul l'étage 1 tourne. Lancer : npm run test:banc (Mac pour l'étage 2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { liste, VARIANTES } from "./instagram.mjs";
import { SCENARIOS } from "./scenarios.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
const swift = readFileSync(root + "ios/Zieuton/WebViewController.swift", "utf8");
const COUNT = swift.match(/static let countScript = """\n([\s\S]*?)\n\s*"""/)[1].replace(/\\\n/g, "\n");
const READER = swift.match(/static let readerJS = #"""\n([\s\S]*?)\n\s*"""#/)[1]
  .replace("__START__", JSON.stringify(["commencer l'exportation", "start export"]))
  .replace("__CREATE__", JSON.stringify(["créer une exportation", "create export"]))
  .replace("__DL__", COUNT);

let browser, dir, brain = null, numero = 0;
before(async () => {
  browser = await chromium.launch();
  dir = mkdtempSync(join(tmpdir(), "banc-"));
  // Étage 2 : le bloc EXPORT-PROOF de la coque + Banc.swift, compilés une fois (Mac seulement).
  if (spawnSync("swiftc", ["--version"]).status === 0) {
    const block = swift.match(/\/\/ EXPORT-PROOF:BEGIN[\s\S]*?\/\/ EXPORT-PROOF:END/)[0];
    writeFileSync(join(dir, "ExportProof.swift"), "import Foundation\n" + block);
    writeFileSync(join(dir, "main.swift"), "import Foundation\n" + readFileSync(root + "tests/banc/Banc.swift", "utf8"));
    execFileSync("swiftc", ["-o", join(dir, "banc"), join(dir, "ExportProof.swift"), join(dir, "main.swift")]);
    brain = join(dir, "banc");
  }
});
after(async () => { await browser?.close(); if (dir) rmSync(dir, { recursive: true, force: true }); });

// Étage 1 : la page fabriquée, le lecteur posé comme dans l'app, le dernier état qu'il envoie.
async function lire(cartes, variante) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    window.__sent = [];
    const h = (n) => ({ postMessage: (b) => window.__sent.push({ n, b }) });
    window.webkit = { messageHandlers: { zyeutoState: h("state"), zyeutoTap: h("tap"), zyeutoRing: h("ring") } };
  });
  const f = join(dir, `page-${++numero}.html`);
  writeFileSync(f, liste(cartes, variante));
  await page.goto("file://" + f);
  await page.evaluate(READER);
  await page.waitForFunction(() => window.__sent.some((x) => x.n === "state"), null, { timeout: 3000 });
  const st = await page.evaluate(() => window.__sent.filter((x) => x.n === "state").pop().b);
  await page.close();
  return st;
}

// Ce que chaque carte doit donner à la lecture : une ligne « en attente » ou « prête », avec SA date.
function attendusLecture(cartes) {
  return { pending: cartes.filter((c) => c.etat !== "pret").map((c) => c.date), ready: cartes.filter((c) => c.etat === "pret").map((c) => c.date) };
}

const resultats = {};
for (const v of Object.keys(VARIANTES)) {
  for (const sc of SCENARIOS) {
    test(`${v} · ${sc.id} : ${sc.titre}`, async () => {
      const steps = [];
      for (const e of sc.etapes) {
        if (!e.cartes) { steps.push({ t: e.t, kind: e.kind }); continue; }
        const st = await lire(e.cartes, v);
        const pending = st.rows || [], ready = st.ready || [];
        // Étage 1 : chaque carte est lue, avec sa date, sans en inventer. Structure inconnue (V5) : seulement la prudence, plus bas.
        if (VARIANTES[v].inconnue) { steps.push({ t: e.t, kind: e.kind, pending, ready }); continue; }
        const att = attendusLecture(e.cartes);
        assert.equal(pending.length, att.pending.length, `${e.kind} t=${e.t} : ${att.pending.length} ligne(s) en attente attendue(s), lu ${JSON.stringify(pending)}`);
        assert.equal(ready.length, att.ready.length, `${e.kind} t=${e.t} : ${att.ready.length} fichier(s) prêt(s) attendu(s), lu ${JSON.stringify(ready)}`);
        att.pending.forEach((d, i) => assert.ok(pending[i].includes(d), `date ${d} lue sur la ligne en attente : ${pending[i]}`));
        att.ready.forEach((d, i) => assert.ok(ready[i].includes(d), `date ${d} lue sur le fichier prêt : ${ready[i]}`));
        steps.push({ t: e.t, kind: e.kind, pending, ready });
      }
      if (!brain) return; // CI Linux : l'étage 2 tourne sur le Mac.
      const out = JSON.parse(execFileSync(brain, { input: JSON.stringify([{ id: sc.id, start: "2026-11-30T12:00:00", dayKnown: sc.dayKnown, steps }]) }).toString());
      resultats[`${v}·${sc.id}`] = out;
      const a = sc.attendu;
      if (VARIANTES[v].inconnue) {
        // R2 : quand Instagram change d'écriture, Zieuton ne conclut rien à tort : jamais « prêt », jamais une date attribuée.
        assert.ok(!out.history.includes("ready"), `structure inconnue : jamais « prêt » (historique ${out.history})`);
        assert.equal(out.expiry ?? null, null, "structure inconnue : aucune date attribuée");
        if (sc.id === "E03") assert.notEqual(out.proof, "confirmed", "une ancienne ligne n'est jamais une demande prouvée");
        return;
      }
      for (const k of ["proof", "ready", "expiry", "baseline", "ambiguous", "alreadyPending", "pendingToday"]) {
        if (k in a) assert.deepEqual(out[k], a[k], `${k} : attendu ${JSON.stringify(a[k])}, obtenu ${JSON.stringify(out[k])} (historique ${out.history})`);
      }
      if (a.jamais) assert.ok(!out.history.includes(a.jamais), `jamais « ${a.jamais} » : historique ${out.history}`);
      if (a.historyStart) assert.equal(out.history[0], a.historyStart);
    });
  }
}

test("étage 2 : le cerveau de la coque a bien été compilé et utilisé (Mac)", () => {
  if (process.platform !== "darwin") return;
  assert.ok(brain, "swiftc introuvable sur ce Mac");
  assert.ok(Object.keys(resultats).length >= SCENARIOS.length, "les scénarios sont passés par l'étage 2");
});
