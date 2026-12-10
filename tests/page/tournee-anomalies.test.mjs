// Tournée d'anomalies du 7 déc. (navigateur, iPhone SE 375 × 667, clair et sombre) : petits défauts de la page.
// 1. Mes records : le podium blanc était invisible sur le rond rose pâle.
// 2. « C'est ton départ ! » : « Qui ne me suit pas en retour ? » touchait les bords du bouton.
// 3. « Import impossible » : ancienne police, et message technique (« fichier JSON valide »).
// 4. Mes imports : « Supprimer le dernier import » restait proposé alors qu'il n'y avait plus d'import.
// 5. Apparence : « Automatique » avait la même lune que « Sombre ».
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

async function open(colorScheme = "light") {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, locale: "fr-FR", colorScheme, reducedMotion: "reduce" });
  await page.addInitScript(() => {
    window.ZYEUTO_APP = { version: 13, embedded: true };
    window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } };
  });
  await page.goto("file://" + root + "index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  return page;
}

for (const scheme of ["light", "dark"]) {
  test(`Mes records : le podium se voit sur le rond (${scheme})`, async () => {
    const page = await open(scheme);
    const fills = await page.evaluate(() => {
      openRecords();
      return [...document.querySelectorAll("#rec-hero .rec-ring svg rect")].map((r) => getComputedStyle(r).fill);
    });
    assert.ok(fills.length >= 3);
    for (const f of fills) assert.notEqual(f, "rgb(255, 255, 255)", "podium blanc sur fond rose pâle");
    await page.close();
  });
}

test("« Qui ne me suit pas en retour ? » tient dans son bouton sur un iPhone SE", async () => {
  const page = await open();
  const r = await page.evaluate(() => {
    openFirst(12); $("first-notback").hidden = false;
    const b = $("first-notback"), range = document.createRange(); range.selectNodeContents(b);
    const t = range.getBoundingClientRect(), box = b.getBoundingClientRect(), pad = parseFloat(getComputedStyle(b).paddingLeft);
    return { left: t.left - box.left, right: box.right - t.right, pad };
  });
  assert.ok(r.left >= r.pad - 1 && r.right >= r.pad - 1, `le texte touche le bord : ${JSON.stringify(r)}`);
  await page.close();
});

test("Mauvais fichier : titre « Import impossible » en police de titre, message sans jargon", async () => {
  const page = await open();
  await page.setInputFiles("#file", [root + "tests/fixtures/pas-du-json.txt"]);
  await page.waitForFunction(() => $("pv-count").textContent === "Import impossible");
  const r = await page.evaluate(() => ({ font: getComputedStyle($("pv-count")).fontFamily, err: $("pv-err").textContent }));
  assert.match(r.font, /Zt Titan/);
  assert.doesNotMatch(r.err, /JSON/);
  assert.match(r.err, /n'est pas un fichier d'export Instagram/);
  await page.close();
});

test("Mes imports : rien à supprimer quand il n'y a aucun import", async () => {
  const page = await open();
  await page.setInputFiles("#file", [root + "tests/fixtures/petit-compte/followers_1.json"]);
  await page.waitForFunction(() => state.snapshots.length === 1);
  await page.evaluate(() => openStPage("imports-page"));
  assert.equal(await page.evaluate(() => $("drop-row").hidden), false, "avec un import : on peut le supprimer");
  await page.evaluate(async () => { $("drop-last").click(); $("drop-yes").click(); });
  await page.waitForFunction(() => state.snapshots.length === 0);
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => $("drop-row").hidden), true, "plus d'import : plus de bouton Supprimer");
  await page.close();
});

test("Apparence : Automatique n'a pas la même icône que Sombre", async () => {
  const page = await open();
  const [auto, dark] = await page.evaluate(() => ["auto", "dark"].map((k) => document.querySelector(`[data-theme-pick="${k}"] svg`).innerHTML));
  assert.notEqual(auto, dark);
  await page.close();
});

// Tournée 2 (7 déc.) : gros comptes. À 48 026 abonnés, « DÉPARTS » et « ARRIVÉES » se touchaient ;
// avec 1 250 départs, les chiffres se collaient et sortaient de la carte. Les chiffres rétrécissent pour garder de l'air.
for (const width of [375, 393]) {
  test(`accueil, gros compte : les trois chiffres tiennent dans la carte avec de l'air (${width} px)`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 667 }, locale: "fr-FR", reducedMotion: "reduce" });
    await page.addInitScript(() => { window.ZYEUTO_APP = { version: 13, embedded: true }; window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } }; });
    await page.goto("file://" + root + "index.html");
    await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
    await page.setInputFiles("#file", [root + "tests/fixtures/petit-compte/followers_1.json"]);
    await page.waitForFunction(() => state.snapshots.length === 1);
    await page.evaluate(() => document.querySelectorAll(".fullpage:not([hidden]),#first:not([hidden])").forEach((e) => e.hidden = true));
    await page.evaluate(() => document.fonts.ready);
    for (const [c, d, u] of [[1252, 11, 17], [48026, 25, 51], [48026, 1250, 980], [148026, 25, 51], [1480260, 25600, 31200]]) {
      const r = await page.evaluate(([c, d, u]) => {
        $("st-count").textContent = nfk(c); $("st-down").textContent = nfk(d); $("st-up").textContent = nfk(u); fitStats();
        const box = document.querySelector(".home-hero .stats"), right = box.getBoundingClientRect().right;
        const rect = (el) => { const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect(); };
        const cols = [...box.querySelectorAll(".stat")].map((s) => [rect(s.querySelector("b")), rect(s.querySelector("span"))]);
        return {
          out: cols.some(([b, s]) => Math.max(b.right, s.right) > right + 1),
          gap: Math.min(...[1, 2].flatMap((i) => [cols[i][0].left - cols[i - 1][0].right, cols[i][1].left - cols[i - 1][1].right])),
          k: box.style.getPropertyValue("--st-k"),
        };
      }, [c, d, u]);
      assert.equal(r.out, false, `${c}/${d}/${u} : un chiffre sort de la carte`);
      assert.ok(r.gap >= 7, `${c}/${d}/${u} : colonnes collées (${r.gap.toFixed(1)} px)`);
      // Compte normal : taille inchangée, ou à peine réduite selon les polices de la machine.
      if (c === 1252) assert.ok(r.k === "" || +r.k >= 0.9, `compte normal trop réduit (${r.k})`);
    }
    await page.close();
  });
}

// Victor (7 déc.) : sur la carte de l'accueil, les gros nombres s'écrivent en court, comme sur Instagram.
test("accueil : 48K, 12,5K, 1,4M au lieu du chiffre exact", async () => {
  const page = await open();
  const out = await page.evaluate(() => [1252, 9999, 10000, 12560, 48026, 148026, 1480260].map(nfk));
  assert.deepEqual(out, ["1\u202f252", "9\u202f999", "10K", "12,5K", "48K", "148K", "1,4M"]);
  await page.setInputFiles("#file", [root + "tests/fixtures/petit-compte/followers_1.json"]);
  await page.waitForFunction(() => state.snapshots.length === 1);
  const shown = await page.evaluate(() => { state.snapshots.at(-1).count = 48026; render(); return [$("st-count").textContent, $("st-count").getAttribute("aria-label")]; });
  assert.equal(shown[0], "48K");
  assert.equal(shown[1], (48026).toLocaleString("fr-FR"), "VoiceOver lit le chiffre exact");
  await page.close();
});

// Tournée 3 (7 déc.) : « Mes pronostics » restait lilas clair en mode sombre, alors que la roue passe en prune.
test("Mes pronostics suit le mode sombre (et reste lilas en clair)", async () => {
  const bg = async (scheme) => {
    const page = await open(scheme);
    const r = await page.evaluate(() => { enterDemo(); openProno(); return getComputedStyle($("prono-page")).backgroundImage; });
    await page.close();
    return r;
  };
  assert.match(await bg("light"), /238, 232, 253/, "clair : dégradé lilac inchangé");
  const dark = await bg("dark");
  assert.doesNotMatch(dark, /238, 232, 253/, "sombre : plus de fond lilas clair");
  assert.match(dark, /46, 33, 71/);
});

// Tournée 4 (7 déc.) : carte d'attente de l'export.
// « Demandé il y a 83 h » → « il y a 3 j » (les heures restent jusqu'à 48 h) ; « Récupérer mon export » tient sur une ligne sur iPhone SE.
test("attente de l'export : heures puis jours, et « Récupérer mon export » sur une ligne", async () => {
  const page = await open();
  assert.deepEqual(await page.evaluate(() => [5, 59, 60, 119, 1560, 2820, 2880, 5000].map(reqAgo)), ["5 min", "59 min", "1 h", "2 h", "26 h", "47 h", "2 j", "3 j"]);
  await page.setInputFiles("#file", [root + "tests/fixtures/petit-compte/followers_1.json"]);
  await page.waitForFunction(() => state.snapshots.length === 1);
  const set = (mins, ready) => page.evaluate(([mins, ready]) => {
    document.querySelectorAll("#first:not([hidden])").forEach((e) => e.hidden = true);
    prefs.lastImportAt = new Date(Date.now() - 10 * 864e5).toISOString(); state.snapshots.at(-1).takenAt = prefs.lastImportAt;
    prefs.requestedAt = new Date(Date.now() - mins * 6e4).toISOString(); prefs.igOpened = true;
    if (ready) prefs.readyAt = new Date().toISOString(); else delete prefs.readyAt;
    render();
    const b = $("wk-go"), t = $("wk-go-t");
    return { due: document.querySelector(".weekly .due, #wk-due")?.textContent || document.querySelector(".weekly").textContent, lines: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight || 20)), h: t.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(b).fontSize) };
  }, [mins, ready]);
  const wait = await set(5000, false);
  assert.match(wait.due, /Demandé il y a 3 j/);
  const ready = await set(600, true);
  assert.ok(ready.h < ready.fs * 1.6, `« Récupérer mon export » sur deux lignes (${ready.h} px pour ${ready.fs} px)`);
  await page.close();
});

test("les boutons dorés Plus (« Continuer avec l'année », « Trop bien ») gardent la police des titres", async () => {
  const page = await open();
  const fams = await page.evaluate(() => { openGoat("year"); return ["plus-buy", "goat-ok"].map((id) => getComputedStyle(document.getElementById(id)).fontFamily); });
  for (const f of fams) assert.match(f, /Zt Titan/);
  await page.close();
});

test("« Passe par l'app » sur iPhone SE : « C'est fait, la suite » reste à l'écran à chaque étape", async () => {
  const page = await open();
  const bottoms = await page.evaluate(() => {
    const out = [];
    for (let s = 1; s < VA_LAST; s++) { prefs.viaApp = { at: Date.now(), step: s }; openViaApp(); out.push([s, $("va-next").getBoundingClientRect().bottom]); closeViaApp(); }
    return out;
  });
  for (const [s, b] of bottoms) assert.ok(b <= 667, `étape ${s} : bouton à ${Math.round(b)} px (écran 667)`);
  await page.close();
});

for (const [w, h] of [[375, 667], [375, 812], [390, 844]]) {
  test(`« Zieuton en haut » : note « ville au hasard » + schéma « Pourquoi ? », boutons à l'écran (${w}×${h})`, async () => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, locale: "fr-FR", reducedMotion: "reduce" });
    await page.addInitScript(() => { window.ZYEUTO_APP = { version: 13, embedded: true }; window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } }; });
    await page.goto("file://" + root + "index.html");
    await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
    const intro = await page.evaluate(() => { prefs.welcomed = true; gfIntro = true; render(); renderGuided(); return [$("gf-via").getBoundingClientRect().bottom, document.querySelector(".bb-rap-note").textContent]; });
    assert.ok(intro[0] <= h, `« Ça coince ? » à ${Math.round(intro[0])} px`);
    assert.match(intro[1], /C'était moi/);
    await page.click("#gf-why");
    const why = await page.evaluate(() => [$("gf-why-ok").getBoundingClientRect().bottom, document.querySelector(".vz").textContent]);
    assert.ok(why[0] <= h, `« Compris » à ${Math.round(why[0])} px`);
    assert.match(why[1], /porte de ton opérateur/);
    assert.match(why[1], /Rien ne passe par Zieuton/);
    assert.doesNotMatch(why[1], /serveur/i);
    await page.click("#gf-why-ok");
    assert.ok(await page.evaluate(() => !!$("gf-meta") && !gfWhy));
    await page.close();
  });
}

// Tournée 10 (plusieurs comptes) : sur iPhone SE, la pastille « Compte 2 · … » en haut à droite cachait la bulle du zieuteur.
// Petit écran : la pastille ne garde que l'initiale et les flèches.
test("plusieurs comptes sur iPhone SE : la pastille du compte ne cache pas la bulle du zieuteur", async () => {
  const page = await open();
  await page.evaluate(async () => { prefs.me = { name: "Marie" }; savePrefs(); await addAccount(); prefs.me = { name: "Jean-Baptiste" }; savePrefs(); renderAll(); });
  const states = [
    () => { prefs.welcomed = false; gfIntro = false; },
    () => { prefs.welcomed = true; gfIntro = false; },
    () => { prefs.requestedAt = new Date(Date.now() - 2 * 3600e3).toISOString(); prefs.igOpened = true; },
  ];
  for (const s of states) {
    const r = await page.evaluate(`(${s})(); savePrefs(); render(); renderGuided();
      (() => { const a = $("gf-acct").getBoundingClientRect(), b = document.querySelector("#gf .bb-hero .bb-bub").getBoundingClientRect(), go = document.querySelector("#gf .bb-go").getBoundingClientRect();
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return { cover: Math.round(Math.max(0, w) * Math.max(0, h)), go: Math.round(go.bottom) }; })()`);
    assert.ok(r.cover < 150, `la pastille recouvre la bulle (${r.cover} px²)`);
    assert.ok(r.go <= 667, `bouton principal à l'écran (${r.go})`);
  }
  await page.close();
});

// Tournée 9 (sauvegardes) : « Restaurer une copie » remplaçait sans prévenir un historique plus récent
// (et la sauvegarde iCloud suivait). Il faut maintenant confirmer, et l'historique remplacé est gardé à part.
test("restaurer une vieille copie demande confirmation et garde l'historique remplacé", async () => {
  const page = await open();
  const file = await page.evaluate(async () => {
    const mk = (n) => { const f = {}; for (let i = 0; i < n; i++) f["ami" + i] = 1600000000 - i; return f; };
    await recordSnapshot(mk(100), null, "2026-11-01T10:00:00Z", "a.zip");
    const old = JSON.parse(JSON.stringify(state));
    await recordSnapshot(mk(98), null, "2026-11-15T10:00:00Z", "b.zip");
    await recordSnapshot(mk(97), null, "2026-12-01T10:00:00Z", "c.zip");
    await save(); render();
    const body = { state: old, avatar: undefined, zy: prefs.zy, games: prefs.games };
    return JSON.stringify({ app: "zieuton", kind: "sauvegarde", version: 2, savedAt: "2026-11-02T10:00:00Z", seal: backupSeal(body), ...body });
  });
  const pick = () => page.setInputFiles("#restore-file", { name: "zieuton-sauvegarde-2026-11-02.zieuton", mimeType: "application/json", buffer: Buffer.from(file) });
  await pick();
  await page.waitForSelector("#restore-ask");
  assert.match(await page.textContent("#restore-ask"), /3 imports, cette copie en a 1/);
  await page.click("#ra-no");
  assert.equal(await page.evaluate(() => state.snapshots.length), 3, "« Garder mon historique » ne touche à rien");
  await pick();
  await page.click("#ra-yes");
  await page.waitForFunction(() => state.snapshots.length === 1);
  const kept = await page.evaluate(() => new Promise((res) => { const r = store.db.transaction("kv").objectStore("kv").getAllKeys(); r.onsuccess = () => res(r.result.filter((k) => String(k).startsWith("kept:remplace:"))); }));
  assert.equal(kept.length, 1, "historique remplacé gardé à part");
  await page.close();
});

// Tournée 12 : l'app coupée pile pendant un changement de compte laissait l'historique d'un compte sous le nom d'un
// autre ; au changement suivant, il écrasait la copie rangée de l'autre compte (imports perdus).
test("app coupée pendant un changement de compte : chaque historique retrouve son compte au démarrage", async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, locale: "fr-FR", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.ZYEUTO_APP = { version: 13, embedded: true }; window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } }; });
  await page.route("http://zieuton.test/**", (r) => r.fulfill({ path: root + "index.html", contentType: "text/html" }));
  await page.goto("http://zieuton.test/index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await page.evaluate(async () => {
    const mk = (b, n) => { const f = {}; for (let i = 0; i < n; i++) f[b + i] = 1600000000 - i; return f; };
    prefs.welcomed = true; prefs.me = { name: "Marie" };
    await recordSnapshot(mk("m", 120), null, "2026-11-01T10:00:00Z", "a"); await recordSnapshot(mk("m", 118), null, "2026-11-20T10:00:00Z", "b");
    rememberAccount(Object.keys(mk("m", 118))); await save(); savePrefs();
    await addAccount(); prefs.me = { name: "Jean" }; savePrefs();
    await recordSnapshot(mk("j", 60), null, "2026-11-05T10:00:00Z", "c"); rememberAccount(Object.keys(mk("j", 60))); await save();
    // Retour sur Marie, mais l'app est « coupée » juste après l'écriture des réglages : l'historique principal reste celui de Jean.
    await parkState("a2", state);
    const to = accts().find((a) => a.id === "a1"); swapPersonal(curAcct(), to); prefs.acctCur = "a1"; savePrefs();
  });
  await page.reload();
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  const r = await page.evaluate(async () => {
    const shown = { cur: prefs.acctCur, me: prefs.me.name, n: state.snapshots.length, first: Object.keys(state.followers)[0] };
    await goAccount("a2");
    return { shown, other: { me: prefs.me.name, n: state.snapshots.length, first: Object.keys(state.followers)[0] } };
  });
  assert.deepEqual(r.shown, { cur: "a1", me: "Marie", n: 2, first: "m0" });
  assert.deepEqual(r.other, { me: "Jean", n: 1, first: "j0" });
  await ctx.close();
});

test("stockage plein pendant un import : Zieuton prévient au lieu de faire croire que l'import est enregistré", async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, locale: "fr-FR", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.ZYEUTO_APP = { version: 13, embedded: true }; window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } }; });
  await page.route("http://zieuton.test/**", (r) => r.fulfill({ path: root + "index.html", contentType: "text/html" }));
  await page.goto("http://zieuton.test/index.html");
  await page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  const r = await page.evaluate(async () => {
    const mk = (n) => { const f = {}; for (let i = 0; i < n; i++) f["v" + i] = 1600000000 - i; return f; };
    prefs.welcomed = true; savePrefs();
    await recordSnapshot(mk(120), null, "2026-11-01T10:00:00Z", "a"); await save();
    const before = !$("storage-banner").hidden;
    // Plus de place : IndexedDB et la copie refusent d'écrire. L'ancienne copie (1 import) est toujours là.
    store.set = async () => { throw new DOMException("plein", "QuotaExceededError"); };
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k.startsWith("abo-state")) throw new DOMException("plein", "QuotaExceededError"); return set.call(this, k, v); };
    await recordSnapshot(mk(118), null, "2026-11-20T10:00:00Z", "b"); await save();
    return { before, after: !$("storage-banner").hidden, text: $("storage-banner").textContent };
  });
  assert.equal(r.before, false);
  assert.equal(r.after, true, "le bandeau prévient que rien n'est enregistré");
  assert.match(r.text, /n'arrive pas à enregistrer/);
  await ctx.close();
});

test("date de l'export dans le futur (faute de frappe) : refusée, sinon elle bloquait tous les imports suivants", async () => {
  const page = await open();
  const r = await page.evaluate(async () => {
    const mk = (n) => { const f = {}; for (let i = 0; i < n; i++) f["v" + i] = 1600000000 - i; return f; };
    const wait = () => new Promise((res) => setTimeout(res, 300));
    pending = { followers: mk(200), following: null, date: new Date(Date.now() - 10 * 864e5), dated: true, exact: true, source: "a.zip" };
    $("sheet").hidden = false;
    $("pv-date").value = toDateInput(new Date(Date.now() + 365 * 864e5));
    $("save").click(); await wait();
    const refused = { n: state.snapshots.length, err: $("pv-err").hidden ? "" : $("pv-err").textContent };
    // Aujourd'hui, choisi le matin : jamais plus tard que maintenant (sinon l'export du jour même serait « avant »).
    $("pv-date").value = toDateInput(new Date());
    $("save").click(); await wait();
    const at = Date.parse(state.snapshots.at(-1).takenAt);
    pending = { followers: mk(198), following: null, date: new Date(), dated: true, exact: true, source: "b.zip" };
    $("sheet").hidden = false; $("pv-date").value = toDateInput(pending.date);
    $("save").click(); await wait();
    return { refused, notFuture: at <= Date.now(), n: state.snapshots.length };
  });
  assert.equal(r.refused.n, 0);
  assert.match(r.refused.err, /dans le futur/);
  assert.equal(r.notFuture, true);
  assert.equal(r.n, 2, "l'export suivant s'importe normalement");
  await page.close();
});

test("gros compte : une lecture IndexedDB ratée au démarrage n'écrase plus l'historique complet par la copie légère", async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, locale: "fr-FR", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.ZYEUTO_APP = { version: 13, embedded: true }; window.webkit = { messageHandlers: { zyeuto: { postMessage: () => {} } } }; });
  await page.route("http://zieuton.test/**", (r) => r.fulfill({ path: root + "index.html", contentType: "text/html" }));
  const ready = () => page.waitForFunction(() => typeof renderGuided === "function" && !loading);
  await page.goto("http://zieuton.test/index.html"); await ready();
  // 6 imports de 40 000 abonnés : trop gros pour la copie complète, localStorage n'a que la copie légère (dernier import).
  await page.evaluate(async () => {
    prefs.welcomed = true; savePrefs();
    const mk = (n, off) => { const f = {}; for (let i = 0; i < n; i++) f["compte_assez_long_" + (i + off)] = 1600000000 - i; return f; };
    for (let k = 0; k < 6; k++) await recordSnapshot(mk(40000, k * 400), null, new Date(Date.UTC(2026, 5 + k, 1)).toISOString(), "e" + k);
    await save();
  });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("abo-state")).lite), true);
  const idbState = () => page.evaluate(() => new Promise((res) => {
    const r = store.db.transaction("kv").objectStore("kv").openCursor(IDBKeyRange.only("state"));
    r.onsuccess = () => res(r.result ? r.result.value.snapshots.length : null);
  }));
  // Lecture de « state » ratée N fois à chaque lancement (erreur passagère de WebKit).
  await page.addInitScript(() => {
    let left = Number(sessionStorage.getItem("fails") || 0); const g = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (k) { if (k === "state" && left-- > 0) throw new DOMException("Connection to Indexed Database server lost", "UnknownError"); return g.call(this, k); };
  });
  // Une seule fois : Zieuton réessaie et retrouve les 6 imports.
  await page.evaluate(() => sessionStorage.setItem("fails", "1"));
  await page.reload(); await ready();
  assert.equal(await page.evaluate(() => state.snapshots.length), 6);
  // Tout le lancement : il montre la copie légère et prévient, mais n'écrase rien, même après un import.
  await page.evaluate(() => sessionStorage.setItem("fails", "99"));
  await page.reload(); await ready();
  const r = await page.evaluate(async () => {
    const f = {}; for (let i = 0; i < 39990; i++) f["compte_assez_long_" + (i + 2400)] = 1600000000 - i;
    await recordSnapshot(f, null, "2026-12-01T10:00:00Z", "e6"); await save();
    return { banner: $("storage-banner").hidden ? "" : $("storage-banner").textContent };
  });
  assert.match(r.banner, /n'a pas pu lire tout ton historique/);
  assert.equal(await idbState(), 6, "l'historique complet est intact dans IndexedDB");
  await page.evaluate(() => sessionStorage.setItem("fails", "0"));
  await page.reload(); await ready();
  assert.equal(await page.evaluate(() => state.snapshots.length), 6);
  await ctx.close();
});

test("deux imports à la même date : « Supprimer le dernier import » ne touche pas à l'import d'avant", async () => {
  const page = await open();
  const r = await page.evaluate(async () => {
    const mk = (from, to) => { const f = {}; for (let i = from; i < to; i++) f["v" + i] = 1600000000 - i; return f; };
    await recordSnapshot(mk(0, 100), null, "2026-11-01T10:00:00Z", "a");
    await recordSnapshot(mk(3, 105), null, "2026-11-20T12:00:00.000Z", "b"); // 3 départs, 5 arrivées
    const norm = (f) => JSON.stringify(Object.entries(f).sort(([a], [b]) => a.localeCompare(b)));
    const before = { followers: norm(state.followers), events: state.events.length };
    await recordSnapshot(mk(5, 106), null, "2026-11-20T12:00:00.000Z", "c"); // même date choisie à la main
    await dropLastImport();
    return { snaps: state.snapshots.length, events: state.events.length, before, same: norm(state.followers) === before.followers };
  });
  assert.equal(r.snaps, 2);
  assert.equal(r.events, r.before.events, "les départs et arrivées de l'import d'avant restent");
  assert.equal(r.same, true, "la liste revient exactement à celle de l'import d'avant");
  await page.close();
});

// FOU-181 : une vraie grosse baisse (abonnés retirés à la main) bloquait tous les imports suivants, pour toujours.
test("grosse baisse réelle : bouton « Oui, importer quand même », puis import fait", async () => {
  const page = await open();
  await page.evaluate(async () => {
    const mk = (n) => { const f = {}; for (let i = 0; i < n; i++) f["g" + i] = 1600000000 - i; return f; };
    // 1er import par le vrai chemin : l'empreinte du compte est enregistrée (verrou « un compte par téléphone » de l'app).
    pending = { followers: mk(100), following: null, date: new Date("2026-11-01T10:00:00Z"), source: "a.zip" };
    await commit("2026-11-01T10:00:00.000Z");
    pending = { followers: mk(30), following: null, date: new Date("2026-11-20T10:00:00Z"), source: "b.zip" };
    await commit("2026-11-20T10:00:00.000Z");
  });
  const r1 = await page.evaluate(() => ({ force: !$("pv-force").hidden, err: $("pv-err").textContent, snaps: state.snapshots.length }));
  assert.equal(r1.force, true, "bouton de confirmation affiché");
  assert.match(r1.err, /plus de la moitié en moins/);
  assert.equal(r1.snaps, 1, "rien d'enregistré avant la confirmation");
  await page.click("#pv-force");
  await page.waitForFunction(() => state.snapshots.length === 2);
  const r2 = await page.evaluate(() => ({ unf: state.snapshots[1].unfollows, force: $("pv-force").hidden }));
  assert.equal(r2.unf, 70, "importé dans le même compte (pas pris pour un autre compte Instagram)");
  assert.equal(r2.force, true, "bouton caché après l'import");
  await page.close();
});

// FOU-182 : un compte qui triple ses abonnés était pris pour un autre compte Instagram, à chaque export, pour toujours.
test("compte qui grandit vite : 2e import accepté par le vrai chemin de l'app", async () => {
  const page = await open();
  const r = await page.evaluate(async () => {
    const mk = (n) => { const f = {}; for (let i = 0; i < n; i++) f["user_" + i] = 1600000000 - i; return f; };
    pending = { followers: mk(200), following: null, date: new Date("2026-11-01T10:00:00Z"), source: "a.zip" };
    await commit("2026-11-01T10:00:00.000Z");
    pending = { followers: mk(1000), following: null, date: new Date("2026-11-20T10:00:00Z"), source: "b.zip" };
    await commit("2026-11-20T10:00:00.000Z");
    return { snaps: state.snapshots.length, follows: state.snapshots.at(-1).follows };
  });
  assert.equal(r.snaps, 2, "pas pris pour un autre compte");
  assert.equal(r.follows, 800);
  await page.close();
});

// FOU-182 : l'export d'un autre compte du téléphone qui a grandi proposait « Ajouter ce compte » (son propre compte en double,
// avec un 2e Plus) au lieu de « Passer sur ce compte ».
test("export d'un compte du téléphone qui a grandi : « Passer sur ce compte », puis import", async () => {
  const page = await open();
  const r = await page.evaluate(async () => {
    const mk = (p, n) => { const f = {}; for (let i = 0; i < n; i++) f[p + i] = 1600000000 - i; return f; };
    pending = { followers: mk("v", 200), following: null, date: new Date("2026-11-01T10:00:00Z"), source: "a.zip" };
    await commit("2026-11-01T10:00:00.000Z");
    await addAccount();
    prefs.plusSlots = { "2": "fr.zyeuto.plus2.an" };
    pending = { followers: mk("m", 100), following: null, date: new Date("2026-11-02T10:00:00Z"), source: "m.zip" };
    await commit("2026-11-02T10:00:00.000Z");
    pending = { followers: mk("v", 1000), following: null, date: new Date("2026-11-20T10:00:00Z"), source: "b.zip" };
    await commit("2026-11-20T10:00:00.000Z");
    return { btn: $("pv-add").hidden ? "" : $("pv-add").textContent, known: $("pv-add").dataset.known };
  });
  assert.equal(r.btn, "Passer sur ce compte");
  assert.equal(r.known, "a1");
  await page.click("#pv-add");
  await page.waitForFunction(() => prefs.acctCur === "a1" && state.snapshots.length === 2);
  await page.close();
});

// FOU-183 : deux appuis rapides sur « Enregistrer » : le 2e import, parti de l'historique d'avant le 1er, échouait et remettait
// cet ancien historique en place. L'import annoncé « Importé : … » était perdu.
test("deux appuis rapides sur « Enregistrer » : l'import est gardé, une seule fois", async () => {
  const page = await open();
  const r = await page.evaluate(async () => {
    const mk = (a, n) => { const f = {}; for (let i = a; i < n; i++) f["u" + i] = 1600000000 - i; return f; };
    pending = { followers: mk(0, 100), following: null, date: new Date("2026-11-01T10:00:00Z"), source: "a.zip" };
    await commit("2026-11-01T10:00:00.000Z");
    pending = { followers: mk(5, 110), following: null, date: new Date("2026-11-20T10:00:00Z"), source: "b.zip" };
    openSheet("confirm"); $("save").disabled = false;
    $("save").click(); $("save").click();
    await new Promise((res) => setTimeout(res, 1500));
    return { snaps: state.snapshots.length, unf: state.snapshots.at(-1).unfollows };
  });
  assert.equal(r.snaps, 2, "l'import est gardé, une seule fois");
  assert.equal(r.unf, 5);
  await page.close();
});

// FOU-184 : supprimer un compte ajouté dont la demande d'export était en cours : l'app la suivait encore (rappels, « ton
// export est prêt ») pendant 4 jours, pour un compte qui n'existe plus.
test("supprimer un compte avec une demande d'export en cours : l'app arrête de la suivre", async () => {
  const page = await open();
  const r = await page.evaluate(async () => {
    window.__sent = [];
    window.webkit.messageHandlers.zyeuto.postMessage = (m) => window.__sent.push(m);
    const mk = (p, n) => { const f = {}; for (let i = 0; i < n; i++) f[p + i] = 1600000000 - i; return f; };
    pending = { followers: mk("v", 200), following: null, date: new Date("2026-11-01T10:00:00Z"), source: "a" };
    await commit("2026-11-01T10:00:00.000Z");
    await addAccount(); prefs.plusSlots = { "2": "fr.zyeuto.plus2.an" };
    pending = { followers: mk("m", 100), following: null, date: new Date("2026-11-02T10:00:00Z"), source: "m" };
    await commit("2026-11-02T10:00:00.000Z");
    prefs.requestedAt = new Date(Date.now() - 3600e3).toISOString(); prefs.requestAcct = prefs.acctCur; savePrefs();
    prefs.plusSlots = {};
    await deleteAccount();
    return { req: prefs.requestedAt || "", acct: prefs.requestAcct || "", ended: window.__sent.filter((m) => m.type === "exportEnded" && m.reason === "cleared" && m.acct === "a2").length };
  });
  assert.equal(r.ended, 1, "l'app est prévenue : plus de rappels pour ce compte");
  assert.equal(r.req, "");
  assert.equal(r.acct, "");
  await page.close();
});

// Chasse au simulateur (10 déc.) : 1er import d'un vieil export, et toast après « Plus tard » quand la limite est atteinte.
test("1er import d'un vieil export : « au 1 nov. », pas « aujourd'hui »", async () => {
  const page = await open();
  const t = await page.evaluate(() => {
    state.snapshots = [{ takenAt: "2026-11-01T10:00:00.000Z", count: 30 }];
    openFirst(30); const old = $("first-n").textContent;
    state.snapshots = [{ takenAt: new Date().toISOString(), count: 30 }];
    openFirst(30); return [old, $("first-n").textContent];
  });
  assert.equal(t[0], "30 abonnés enregistrés, au 1 nov. 2026.");
  assert.equal(t[1], "30 abonnés enregistrés aujourd'hui.");
  await page.close();
});

test("« Plus tard » à la limite gratuite : le toast dit dans combien de jours, pas « bientôt »", async () => {
  const page = await open();
  const msg = await page.evaluate(() => {
    prefs.lastFreeAt = new Date().toISOString(); savePrefs();
    plusWaiting = { pending: {}, takenAt: new Date().toISOString() };
    $("plus").hidden = false; closePlus();
    return document.querySelector(".toast, #toast")?.textContent || document.body.innerText.match(/Pas d'import[^\n]*/)?.[0];
  });
  assert.match(msg, /Ta prochaine mise à jour gratuite : dans 3[01] jours\./);
  assert.doesNotMatch(msg, /bientôt/);
  await page.close();
});
