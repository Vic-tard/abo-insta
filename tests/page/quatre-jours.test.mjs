// FOU-135 (30 nov.) : la page et la coque oublient une demande au même moment, après 4 jours.
// Avant, la page la gardait 5 jours : le 5e jour, elle affichait « Ton export se prépare » alors que la coque ne vérifiait
// plus rien (ExportWatcher.isWaiting) et refusait toute reprise (WatchSync.maxAge). Scénario E18 de docs/FOU-135-SUIVI-EXPORT.md.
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
  await page.addInitScript(([p, v]) => {
    window.__sent = [];
    window.ZYEUTO_APP = { version: v, embedded: true };
    window.webkit = { messageHandlers: { zyeuto: { postMessage: (m) => window.__sent.push(m) } } };
    localStorage.setItem("abo-prefs", JSON.stringify({ welcomed: true, ...p }));
  }, [prefs, version]);
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function");
  await page.evaluate(() => { window.zyeutoNotif({ status: "authorized" }); renderAll(); renderGuided(); });
  page.errors = errors;
  return page;
}
const resumes = (page) => page.evaluate(() => window.__sent.filter((m) => m.type === "exportResume"));
const lost = { waiting: false, ready: false, reminders: 0 };

test("3 jours et 23 h : la demande attend encore, et une coque qui l'a perdue la reprend", async () => {
  const page = await open({ requestedAt: ago(4 * 1440 - 60) });
  assert.equal(await page.evaluate(() => reqPending()), true);
  assert.equal(await page.evaluate(() => gfStep()), "get");
  await page.evaluate((w) => window.zyeutoWatchInfo(w), lost);
  assert.equal((await resumes(page)).length, 1);
  assert.deepEqual(page.errors, []);
  await page.close();
});

for (const [name, min] of [["4 jours et 1 h (avant : encore « se prépare »)", 4 * 1440 + 60], ["4 jours et 23 h", 5 * 1440 - 60]]) {
  test(`${name} : la page oublie la demande, comme la coque`, async () => {
    const page = await open({ requestedAt: ago(min) });
    assert.equal(await page.evaluate(() => reqPending()), false);
    assert.equal(await page.evaluate(() => gfStep()), "insta");
    await page.evaluate((w) => window.zyeutoWatchInfo(w), lost);
    assert.deepEqual(await resumes(page), [], "aucune reprise demandée : la coque la refuserait");
    assert.deepEqual(page.errors, []);
    await page.close();
  });
}

test("demande gardée après un ancien import : oubliée aussi après 4 jours", async () => {
  const req = ago(4 * 1440 + 60);
  const page = await open({ requestedAt: req, requestKept: req });
  assert.equal(await page.evaluate(() => reqPending()), false);
  await page.close();
});
