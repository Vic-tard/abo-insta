// FOU-137 (relecture de Victor, 30 nov.) : les étapes que la page donne au bandeau de l'app. « Avertir » (adresse e-mail d'Instagram)
// et son « Enregistrer » ne déclenchent jamais d'alerte et ne font jamais avancer le guide ; « HTML » et « Enregistrer » sans le bon
// choix déclenchent toujours l'alerte prévue. La fonction tap() reprend l'ordre de MetaViewController.tapped (WebViewController.swift) :
// d'abord les boutons qui terminent une étape (wait), puis les touches permises (ok), puis les mauvais choix (bad), sur l'étape en cours
// et les deux suivantes. Si cet ordre change côté coque, ce test doit changer aussi.
// Lancer : npm run test:lecteur.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));
let steps;
before(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + root + "index.html");
  steps = await page.evaluate(() => IG_SHOTS.map(metaStep));
  await browser.close();
});

const norm = (s) => s.replace(/’/g, "'").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
function tap(index, text, pickedAt = -1) {
  const t = norm(text), lines = t.split("\n").map((x) => x.trim());
  const has = (l) => l.some((w) => w && t.includes(norm(w)));
  const hit = (l) => l.some((w) => { const n = norm(w); return n && (t.startsWith(n) || lines.includes(n)); });
  const last = Math.min(steps.length - 1, index + 2);
  for (let i = index; i <= last; i++) {
    const s = steps[i];
    if (!hit(s.wait)) continue;
    if (s.pick && pickedAt !== i && s.redo >= 0) return { warn: "réglage", index: s.redo };
    return { index: s.final ? i : Math.min(steps.length - 1, i + 1) };
  }
  for (let i = index; i <= last; i++) if (has(steps[i].ok || [])) return { index: i };
  for (let i = index; i <= last; i++) if (has(steps[i].bad)) return { warn: "choix", index: i };
  return { warn: "bouton", index };
}
const at = (target) => steps.findIndex((s) => s.target === target);
const AVERTIR = "Avertir\nVeuillez choisir un mode de livraison";

test("« Avertir » touché sur le résumé : ni alerte ni saut, quelle que soit l'étape du résumé", () => {
  for (const name of ["Personnaliser les informations", "Période", "Format", "Commencer l'exportation"]) {
    assert.deepEqual(tap(at(name), AVERTIR), { index: at(name) }, name);
  }
});

test("« Enregistrer » de la fenêtre « Avertir », à la dernière étape : ni alerte ni saut", () => {
  const last = at("Commencer l'exportation");
  assert.deepEqual(tap(last, "Enregistrer"), { index: last });
});

test("format HTML : l'alerte prévue part toujours", () => {
  const json = at("JSON");
  assert.equal(tap(json, "HTML\nCe format vous permet de consulter facilement vos données").warn, "choix");
  // « Enregistrer » sans avoir choisi JSON : retour à « Format », avec l'alerte « pas le bon réglage ».
  assert.deepEqual(tap(json, "Enregistrer"), { warn: "réglage", index: at("Format") });
  // Avec JSON choisi : on passe à « Commencer l'exportation ».
  assert.deepEqual(tap(json, "Enregistrer", json), { index: at("Commencer l'exportation") });
});

test("période : « Enregistrer » sans « Depuis le début » renvoie toujours à « Période »", () => {
  assert.deepEqual(tap(at("Depuis le début"), "Enregistrer"), { warn: "réglage", index: at("Période") });
});
