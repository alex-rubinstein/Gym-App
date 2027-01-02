// Code-barres : lecture avec l'appareil photo, puis recherche du produit dans Open Food Facts (base libre, sans compte).
// Seul le numéro du code est envoyé. Safari ne lit pas les codes-barres lui-même : zxing-wasm s'en charge, sur le téléphone.
let pret; const moteur = () => pret ||= import("./sdk/codes.js").then(z => { z.prepareZXingModule({ overrides: { locateFile: f => new URL("./sdk/" + f, import.meta.url).href } }); return z; }).catch(() => { pret = null; throw new Error("Le lecteur n'a pas pu se charger. Vérifie ta connexion."); });
const lire = async image => { const r = await (await moteur()).readBarcodes(image, { formats: ["EAN13", "EAN8", "UPCA", "UPCE"], maxNumberOfSymbols: 1, tryHarder: true }); return r.find(x => x.isValid)?.text || null; };
export async function lirePhoto(fichier) { return lire(fichier); }
// Filme dans video et rend le premier code lu. S'arrête avec signal.
export async function filmer(video, signal) {
  let flux; const z = moteur();
  try { flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } }); } catch { throw new Error("L'appareil photo n'est pas disponible. Prends le code en photo ou tape ses chiffres."); }
  const fin = () => flux.getTracks().forEach(t => t.stop()); if (signal.aborted) return fin(), null; signal.addEventListener("abort", fin);
  try {
    video.srcObject = flux; await video.play().catch(() => { }); await z; const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    while (!signal.aborted) {
      const w = video.videoWidth, h = video.videoHeight; if (w && h) { c.width = w; c.height = h; x.drawImage(video, 0, 0); const code = await lire(x.getImageData(0, 0, w, h)); if (code) return signal.aborted ? null : code; }
      await new Promise(r => setTimeout(r, 120));
    }
    return null;
  } finally { fin(); }
}
export async function chercher(code, signal) {
  let r; const stop = AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : signal;
  try { r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_fr,brands,nutriments,serving_quantity,product_quantity`, { signal: stop, credentials: "omit" }); } catch (e) { if (signal.aborted) throw e; throw new Error("La base de produits est injoignable. Réessaie dans un instant."); }
  if (r.status == 404) return null; if (!r.ok) throw new Error("La base de produits est surchargée. Réessaie dans une minute.");
  const d = await r.json().catch(() => null); if (!d) throw new Error("La base de produits a mal répondu. Réessaie."); return d.status === 0 ? null : d.product || null;
}
