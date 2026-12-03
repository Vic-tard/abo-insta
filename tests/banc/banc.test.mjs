// FOU-135 (banc de test bout en bout, étages 1 et 2) : chaque scénario de tests/banc/scenarios.mjs est rejoué dans chaque variante
// d'écriture d'Instagram (tests/banc/instagram.mjs). Étage 1 : le VRAI lecteur (bloc LECTEUR-INSTAGRAM) lit les pages fabriquées.
// Étage 2 : ce qu'il a lu passe dans le VRAI cerveau de la coque (ExportProof, ReadyProof, bloc EXPORT-PROOF), compilé avec
// tests/banc/Banc.swift. Étage 3 : la VRAIE page (index.html) reçoit, d'une fausse coque, les messages que la vraie coque enverrait
// pour ces décisions (zyeutoMeta, zyeutoWatch), et on lit la carte d'export de l'accueil. Sans compilateur Swift (CI Linux),
// seul l'étage 1 tourne. Lancer : npm run test:banc (Mac pour l'étage 2).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { liste, connexion, VARIANTES } from "./instagram.mjs";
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
async function lire(cartes, variante, html = null) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    window.__sent = [];
    const h = (n) => ({ postMessage: (b) => window.__sent.push({ n, b }) });
    window.webkit = { messageHandlers: { zyeutoState: h("state"), zyeutoTap: h("tap"), zyeutoRing: h("ring") } };
  });
  const f = join(dir, `page-${++numero}.html`);
  writeFileSync(f, html || liste(cartes, variante));
  await page.goto("file://" + f);
  await page.evaluate(READER);
  await page.waitForFunction(() => window.__sent.some((x) => x.n === "state"), null, { timeout: 3000 });
  const st = await page.evaluate(() => window.__sent.filter((x) => x.n === "state").pop().b);
  await page.close();
  return st;
}

// Étage 3 : ce que la coque enverrait à la page pour ces décisions (mêmes messages que WebViewController / ExportWatcher) :
// demande prouvée → zyeutoMeta('requested') ; demande déjà en cours → 'requested' avec existing ; ligne d'un autre jour → 'unsure' ;
// chaque vérification → zyeutoWatch({ state }) ; fichier prêt → zyeutoMeta('ready'). On rend le titre de la carte de l'accueil.
async function carte(sc, out) {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, locale: "fr-FR", reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.ZYEUTO_APP = { version: 13, embedded: true };
    window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true }));
  });
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  const msgs = [];
  if (out.alreadyPending) msgs.push(["meta", "requested", { existing: true, today: !!out.pendingToday }]);
  else if (out.proof === "toCheck") msgs.push(["meta", "unsure", { today: false }]);
  else if (out.proof === "confirmed" || sc.dayKnown) msgs.push(["meta", "requested", { existing: false, today: false }]);
  if (out.confirmedAt != null) msgs.push(["meta", "confirmed"]);
  for (const st of out.history || []) msgs.push(["watch", st]);
  if ((out.history || []).includes("ready")) msgs.push(["meta", "ready"]);
  await page.evaluate((msgs) => {
    for (const m of msgs) {
      if (m[0] === "meta") window.zyeutoMeta(m[1], m[2]);
      else window.zyeutoWatch({ state: m[1], at: new Date().toISOString() });
    }
    render();
  }, msgs);
  const r = await page.evaluate(() => ({
    titre: document.getElementById("weekly-title").textContent.trim(),
    ligne: (document.querySelector("#wk-state span") || {}).textContent || "",
    bouton: document.getElementById("wk-state-go") ? document.getElementById("wk-state-go").textContent.trim() : null,
  }));
  await page.close();
  assert.deepEqual(errors, [], "aucune erreur dans la page");
  return r;
}

// Ce que chaque carte doit donner à la lecture : une ligne « en attente » ou « prête », avec SA date.
function attendusLecture(cartes) {
  return { pending: cartes.filter((c) => c.etat !== "pret").map((c) => c.date), ready: cartes.filter((c) => c.etat === "pret").map((c) => c.date) };
}

const resultats = {};
for (const v of Object.keys(VARIANTES)) {
  for (const sc of SCENARIOS) {
    const lim = VARIANTES[v].limite;
    const todo = lim && lim.ids.includes(sc.id) ? lim.raison : undefined;
    test(`${v} · ${sc.id} : ${sc.titre}`, { todo }, async () => {
      const steps = [];
      for (const e of sc.etapes) {
        if (e.horsLigne) { steps.push({ t: e.t, kind: e.kind, offline: true }); continue; }
        if (e.ecran === "connexion") {
          const st = await lire([], v, connexion(v));
          assert.equal(st.login, true, "l'écran de connexion d'Instagram est reconnu");
          assert.equal(st.rows, null, "aucune liste lue sur l'écran de connexion");
          steps.push({ t: e.t, kind: e.kind, login: true });
          continue;
        }
        if (!e.cartes) { steps.push({ t: e.t, kind: e.kind }); continue; }
        const st = await lire(e.cartes, v);
        const pending = st.rows || [], ready = st.ready || [];
        // Étage 1 : chaque carte est lue, avec sa date, sans en inventer. Structure inconnue (V5) : seulement la prudence, plus bas.
        if (VARIANTES[v].inconnue) { steps.push({ t: e.t, kind: e.kind, pending, ready }); continue; }
        const att = attendusLecture(e.cartes);
        assert.equal(pending.length, att.pending.length, `${e.kind} t=${e.t} : ${att.pending.length} ligne(s) en attente attendue(s), lu ${JSON.stringify(pending)}`);
        assert.equal(ready.length, att.ready.length, `${e.kind} t=${e.t} : ${att.ready.length} fichier(s) prêt(s) attendu(s), lu ${JSON.stringify(ready)}`);
        const ecrite = (d) => VARIANTES[v].lettres ? `${+d.split("/")[0]} ` : d;
        att.pending.forEach((d, i) => assert.ok(pending[i].includes(ecrite(d)), `date ${d} lue sur la ligne en attente : ${pending[i]}`));
        att.ready.forEach((d, i) => assert.ok(ready[i].includes(ecrite(d)), `date ${d} lue sur le fichier prêt : ${ready[i]}`));
        steps.push({ t: e.t, kind: e.kind, pending, ready });
      }
      if (!brain) return; // CI Linux : l'étage 2 tourne sur le Mac.
      const out = JSON.parse(execFileSync(brain, { input: JSON.stringify([{ id: sc.id, start: "2026-11-30T12:00:00", dayKnown: sc.dayKnown, steps }]) }).toString());
      resultats[`${v}·${sc.id}`] = out;
      if (process.env.BANC_TRACE) console.log(v, sc.id, JSON.stringify(steps.map((x) => [x.kind, x.pending, x.ready])), JSON.stringify(out));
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
      if ("confirme" in a) assert.equal(out.confirmedAt != null, a.confirme, `demande à vérifier confirmée par la coque : ${JSON.stringify(out)}`);
      if (a.carte && v === "V1") {
        const c = await carte(sc, out);
        assert.equal(c.titre, a.carte, `étage 3 : carte de l'accueil (décisions ${JSON.stringify(out)})`);
        if (a.ligne) assert.match(c.ligne, new RegExp(a.ligne), "étage 3 : ligne d'état de la carte");
        if ("bouton" in a) assert.equal(c.bouton, a.bouton, "étage 3 : bouton de la carte");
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
