// Aiguillage de la racine de zieuton.com (Cloudflare Pages, mode « _worker.js »).
// L'app iPhone télécharge sa page à la racine (https://zieuton.com/?v=…, signée) : elle doit TOUJOURS la recevoir.
// Un navigateur qui ouvre zieuton.com voit le site vitrine (dossier site/).
// En cas de doute, on sert la page de l'app : c'est ce qui se passait avant.
// _routes.json limite ce script à la seule adresse « / » : tout le reste est servi tel quel.

export function veutLeSite(request) {
  const url = new URL(request.url);
  if (url.pathname !== "/") return false;
  if (url.searchParams.has("v") || url.searchParams.has("app")) return false; // mise à jour de l'app, ou page de l'app voulue
  const ua = request.headers.get("user-agent") || "";
  if (!/Mozilla\//.test(ua)) return false; // l'app (URLSession : « Zieuton/… CFNetwork/… »), robots, outils
  if (/\bZieuton\//.test(ua)) return false;
  return true;
}

export default {
  async fetch(request, env) {
    const site = veutLeSite(request);
    const target = site ? new Request(new URL("/site/", request.url), request) : request;
    const res = await env.ASSETS.fetch(target);
    const headers = new Headers(res.headers);
    headers.append("Vary", "User-Agent");
    headers.set("Cache-Control", "no-cache");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  },
};
