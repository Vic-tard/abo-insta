// Site vitrine sur zieuton.com : l'aiguillage de la racine ne doit jamais priver l'app de sa page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker, { veutLeSite } from "../_worker.js";

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const APP = "Zieuton/36 CFNetwork/1568.100.1 Darwin/24.0.0";
const req = (url, ua) => new Request(url, { headers: ua ? { "user-agent": ua } : {} });

test("un navigateur sur zieuton.com voit le site vitrine", () => {
  assert.equal(veutLeSite(req("https://zieuton.com/", SAFARI)), true);
});

test("l'app reçoit toujours sa page à la racine", () => {
  assert.equal(veutLeSite(req("https://zieuton.com/?v=1765090000", APP)), false);
  assert.equal(veutLeSite(req("https://zieuton.com/", APP)), false);
  assert.equal(veutLeSite(req("https://zieuton.com/?v=1765090000", SAFARI)), false); // même avec un navigateur, ?v= = mise à jour
  assert.equal(veutLeSite(req("https://zieuton.com/", "")), false);
  assert.equal(veutLeSite(req("https://zieuton.com/", "curl/8.5")), false);
});

test("la page de l'app reste joignable dans un navigateur avec ?app", () => {
  assert.equal(veutLeSite(req("https://zieuton.com/?app=1", SAFARI)), false);
});

test("les autres adresses ne sont jamais touchées", () => {
  for (const p of ["/index.html", "/aide.html", "/confidentialite.html", "/channel.json", "/index.html.sig", "/site/"]) {
    assert.equal(veutLeSite(req("https://zieuton.com" + p, SAFARI)), false, p);
  }
});

test("le script demande la bonne page à Cloudflare", async () => {
  const asked = [];
  const env = { ASSETS: { fetch: async (r) => { asked.push(new URL(r.url).pathname); return new Response("ok", { status: 200 }); } } };
  const a = await worker.fetch(req("https://zieuton.com/", SAFARI), env);
  const b = await worker.fetch(req("https://zieuton.com/?v=1", APP), env);
  assert.deepEqual(asked, ["/site/", "/"]);
  assert.match(a.headers.get("vary"), /User-Agent/);
  assert.equal(b.status, 200);
});

test("_routes.json limite le script à la racine", () => {
  const routes = JSON.parse(readFileSync(new URL("../_routes.json", import.meta.url), "utf8"));
  assert.deepEqual(routes.include, ["/"]);
});

test("le site vitrine respecte les promesses de l'app", () => {
  const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
  assert.match(html, /Non affilié à Instagram/);
  assert.doesNotMatch(html, /fonts\.googleapis|googletagmanager|analytics/i); // aucune requête vers un service tiers
  assert.doesNotMatch(html, /\bClaude\b|\bIA\b|intelligence artificielle/i);
  for (const p of ["/aide.html", "/confidentialite.html", "/conditions.html", "/mentions-legales.html"]) assert.ok(html.includes(`href="${p}"`), p);
});
