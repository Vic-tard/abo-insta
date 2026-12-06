// FOU-135 (banc, étage 4) : un faux Instagram local pour l'app compilée en Debug, au simulateur.
// L'app est lancée avec ZY_BANC_INSTAGRAM=http://127.0.0.1:<port> (voir BancInstagram dans WebViewController.swift) :
// toute page d'instagram.com est demandée ici, et ce serveur rend la liste des exports de l'état courant (instagram.mjs).
// L'état se change pendant le test : POST /__etat avec { cartes, variante } (ou GET /__etat?json=...).
// Lancer : node tests/banc/serveur.mjs [port]
import { createServer } from "node:http";
import { liste } from "./instagram.mjs";

export function demarrer(port = 8765) {
  let etat = { cartes: [], variante: "V1" };
  const vus = [];
  const srv = createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    if (u.pathname === "/__etat") {
      if (req.method === "POST") {
        let b = ""; req.on("data", (d) => { b += d; });
        req.on("end", () => { etat = { variante: "V1", ...JSON.parse(b || "{}") }; res.end("ok"); });
        return;
      }
      if (u.searchParams.get("json")) etat = { variante: "V1", ...JSON.parse(u.searchParams.get("json")) };
      res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ etat, vus })); return;
    }
    vus.push(u.pathname);
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(liste(etat.cartes, etat.variante));
  });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => ok({ srv, set: (e) => { etat = { variante: "V1", ...e }; }, vus })));
}

if (process.argv[1] && process.argv[1].endsWith("serveur.mjs")) {
  const port = +(process.argv[2] || 8765);
  await demarrer(port);
  console.log(`Faux Instagram du banc sur http://127.0.0.1:${port}`);
}
