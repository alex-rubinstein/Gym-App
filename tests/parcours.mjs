// Parcours complet dans un navigateur, en taille iPhone. Demande Playwright.
import { createRequire } from "node:module"; import http from "node:http"; import { readFile } from "node:fs/promises"; import assert from "node:assert/strict";
const { chromium } = createRequire("/")("playwright"), base = new URL("../", import.meta.url), T = { html: "text/html", js: "text/javascript", css: "text/css", png: "image/png", woff2: "font/woff2", webmanifest: "application/manifest+json" };
let suffixe = "";
const srv = http.createServer(async (q, r) => { let u = q.url.replace(/^\/app\//, "").split("?")[0] || "index.html"; try { let b = await readFile(new URL(u, base)); if (u == "sw.js") b += suffixe; r.writeHead(200, { "content-type": T[u.split(".").pop()] || "text/plain" }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
const url = `http://localhost:${srv.address().port}/app/`, img = process.argv[2]; let nb = 0;
const b = await chromium.launch(), err = []; let cx, p;
const telephone = async () => { cx = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"], acceptDownloads: true }); p = await cx.newPage(); p.on("pageerror", e => err.push(e.message)); p.on("console", m => m.type() == "error" && err.push(m.text())); await p.goto(url); };
const a = (n, k, j) => p.click(`[data-a="${n}"]${k ? `[data-k="${k}"]` : ""}${j != null ? `[data-j="${j}"]` : ""}`), voir = t => p.waitForFunction(t => document.body.textContent.replace(/\s/g, " ").includes(t), t, { timeout: 3000 }), etat = () => p.evaluate(() => JSON.parse(localStorage["ma-seance"]));
const photo = async n => { assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + " déborde"); if (img) await p.screenshot({ path: `${img}/${String(++nb).padStart(2, "0")}-${n}.png`, fullPage: true }); };
await telephone(); await photo("bienvenue"); await p.fill("#b-p", "80"); await p.fill("#b-o", "75,5"); await a("pret"); assert.equal((await etat()).buts.poids, 75.5);
// pas : saisie puis appui direct ailleurs, et collage
await p.fill("#pas", "8 123"); await p.check('[data-h="dodo"]'); let e = await etat(), j = Object.keys(e.jours)[0]; assert.equal(e.jours[j].pas, 8123); assert.equal(e.jours[j].dodo, true);
await p.evaluate(() => navigator.clipboard.writeText("9500.4")); await a("coller"); await p.waitForFunction(() => document.querySelector("#pas").value == "9500"); await photo("seance");
assert.equal(await p.locator("#poids").count(), 0);
// séance push 1 le jour de push 1
await a("tab", "prog"); await p.click("summary"); for (let i = 0; i < 7; i++) await p.selectOption(`[data-plan="${i}"]`, "push1"); await a("tab", "jour"); await a("start", "push1"); await photo("halteres");
for (let i = 0; i < 3; i++) { while (await p.locator(".step .big").innerText() < 12) await a("rep", "", 1); await a("ok"); } await voir("Repos"); await a("aller", "", 1); await a("cran", "", 1); await a("var", "", 2); await p.fill("#note", "coudes hauts"); await photo("poulie");
await p.reload(); await voir("Haut de pecs"); assert.equal(await p.inputValue("#note"), "coudes hauts"); await a("quitter"); await a("pause"); await a("reprendre"); await a("aller", "", 1); await a("swap"); await a("swap-ok", "chestm"); await p.fill("#kg", "33"); await a("ok"); await photo("machine"); await a("quitter"); await a("finir"); await voir("Séance enregistrée"); await photo("bilan"); await a("fermer");
e = await etat(); assert.equal(e.hist.length, 1); assert.equal(e.hist[0].x.length, 2); assert.equal(e.hist[0].x[1].sets[0].kg, 33); assert.equal(e.regl.hautpec.crans[0], 5); assert.equal(e.run, null);
await a("start", "push1"); await voir("la charge monte"); assert.equal(await p.inputValue("#kg"), "16"); await a("quitter"); await a("jeter"); assert.equal((await etat()).hist.length, 1);
// superset
await a("tab", "prog"); await a("prog", "fb"); await photo("programme"); await p.click("summary"); for (let i = 0; i < 7; i++) await p.selectOption(`[data-plan="${i}"]`, "full"); await a("tab", "jour"); await a("start", "full"); for (let i = 0; i < 7; i++) await a("aller", "", 1); await voir("En superset"); await a("ok"); await voir("Triceps poulie"); assert.equal(await p.locator("#left").count(), 0); await a("ok"); await voir("Curl marteau"); await p.waitForSelector("#left"); await a("quitter"); await a("finir"); await a("fermer");
// exercice créé, texte hostile neutralisé
await a("tab", "prog"); await a("edit", "full"); await a("ajouter", "full"); await a("creer"); await p.fill("#n-n", '<img src=x onerror="window.pirate=1">Presse'); await p.selectOption("#n-g", "Jambes"); await a("creer-ok"); await voir("Presse"); assert.equal(await p.evaluate(() => window.pirate), undefined); await a("haut", "full", 9); await a("oter", "full", 0);
// nutrition
await a("tab", "nutri"); await a("recette", "chili"); await a("part", "", 1); await photo("recette"); await a("manger"); await voir("1 237"); await a("repas"); await p.fill("#r-n", "Sandwich"); await p.fill("#r-k", "500"); await p.fill("#r-p", "30"); await p.check("#r-f"); await a("repas-ok"); await a("repas"); await a("fav", "", 0); assert.equal((await etat()).jours[j].repas.length, 3); await a("filtre", "vege"); assert.equal(await p.locator(".rec", { hasText: "Poulet" }).count(), 0); await a("filtre", "tout"); await photo("nutrition");
// progrès
await a("tab", "stat"); await a("po", "", -1); assert.equal((await etat()).jours[j].poids, 79.9); await p.fill("#poids", "79,2"); await photo("progres"); await p.locator("details.card summary").first().click(); await a("x-hist"); await a("x-hist-ok"); assert.equal((await etat()).hist.length, 1);
// sauvegarde puis restauration
await a("tab", "jour"); await a("tab", "regl"); await photo("reglages"); const [d] = await Promise.all([p.waitForEvent("download"), a("exporter")]), chemin = await d.path(); const avant = JSON.parse(await readFile(chemin, "utf8"));
await telephone(); await voir("sauvegarde"); let fc = p.waitForEvent("filechooser"); await a("importer"); await (await fc).setFiles(chemin); await a("imp-ok"); assert.deepEqual((await etat()).hist, avant.hist);
// hors ligne, puis mise à jour
await p.waitForFunction(() => navigator.serviceWorker.controller); await cx.setOffline(true); srv.closeAllConnections?.(); await p.reload(); await voir("Aujourd'hui"); await photo("hors-ligne"); await cx.setOffline(false); suffixe = "\n// v2"; await p.reload(); await voir("Une nouvelle version"); await Promise.all([p.waitForNavigation(), a("maj")]); await voir("Aujourd'hui"); assert.equal((await etat()).hist.length, avant.hist.length);
for (const w of [320, 1024]) { await p.setViewportSize({ width: w, height: 700 }); for (const k of ["jour", "prog", "nutri", "stat"]) { await p.locator(`nav [data-k="${k}"]`).click(); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), k + " déborde à " + w); } }
await b.close();
// iPhone dans Safari : l'installation passe d'abord
const b2 = await chromium.launch(), q = await b2.newPage({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" }); await q.goto(url); assert.ok(await q.getByText("Installe l'appli d'abord").isVisible()); await b2.close(); srv.close(); srv.closeAllConnections?.();
assert.deepEqual(err, []); console.log("Parcours complet : OK");
