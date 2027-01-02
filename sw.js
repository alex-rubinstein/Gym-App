// VERSION est écrite par outils/version.mjs. À relancer avant chaque mise en ligne.
const VERSION = "bdf19b0961";
const FICHIERS = ["./", "./index.html", "./style.css", "./manifest.webmanifest", "./js/app.js", "./js/logique.js", "./js/donnees.js", "./js/dessins.js", "./js/scan.js", "./js/aliments.js", "./js/ciqual.json", "./js/sante.js", "./js/produits.js", "./js/sdk/anthropic.js", "./js/sdk/codes.js", "./js/sdk/zxing_reader.wasm", "./polices/archivo.woff2", "./icones/180.png", "./icones/192.png", "./icones/512.png", "./icones/masque.png"];
const NOM = "ma-seance-" + VERSION;
self.addEventListener("install", e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" }))))));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith("ma-seance-") && n != NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("message", e => { if (e.data == "maj") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  if (e.request.method != "GET" || new URL(e.request.url).origin != location.origin) return;
  e.respondWith(caches.open(NOM).then(async c => (await c.match(e.request.mode == "navigate" ? "./index.html" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
