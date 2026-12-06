// Nuit du 6 déc. (build 36, simulateur) : avec Zieuton Plus actif, le rond autour de la photo de l'accueil restait rose.
// La règle « html.bbx .home-hero .ring » (rose) était plus forte que « .home-hero .ring.is-plus » (doré).
// Lancer : npm run test:lecteur.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = fileURLToPath(new URL("../..", import.meta.url));

test("le rond de l'accueil est doré avec Plus et rose sans Plus", async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto("file://" + root + "index.html");
    const bg = await page.evaluate(() => {
      document.documentElement.classList.add("bbx");
      const btn = document.getElementById("avatar-btn");
      btn.classList.remove("is-plus");
      const sans = getComputedStyle(btn).backgroundImage + "|" + getComputedStyle(btn).backgroundColor;
      btn.classList.add("is-plus");
      const avec = getComputedStyle(btn).backgroundImage;
      return { sans, avec };
    });
    assert.match(bg.avec, /linear-gradient/, "avec Plus : dégradé doré attendu");
    assert.match(bg.avec, /246, 201, 90/, "avec Plus : la couleur dorée #f6c95a doit être dans le dégradé");
    assert.doesNotMatch(bg.sans, /246, 201, 90/, "sans Plus : pas de doré");
  } finally { await browser.close(); }
});
