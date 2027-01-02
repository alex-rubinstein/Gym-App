// Calculs purs, sans écran ni stockage. Testés dans tests/logique.test.mjs.
import { EX, SEANCES, SEMAINES, PROGRAMMES, ZONES, ING, RECETTES, ACHAT, RAYONS } from "./donnees.js";
export const VERSION_DONNEES = 1;
const H = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40], P = [1.1, 3.4, 5.7, 7.9, 10.2, 12.5, 14.7, 17], M = [5, 7, 9, 11, 14, 16, 18, 20, 23, 27, 32, 36, 41, 45, 50, 54, 59, 64, 68, 73, 77, 82, 86, 91];
const copie = o => JSON.parse(JSON.stringify(o));
export const neuf = () => ({
  v: VERSION_DONNEES, pret: false, prog: "pp", plan: copie(SEMAINES), ses: copie(SEANCES), perso: {}, regl: {},
  buts: { poids: null, pas: 10000, kcal: 2278, p: 131, g: 273, l: 73, repos: 90 }, profil: { sexe: null, cm: null, ne: null, rythme: "regulier", moins: 300 }, jours: {}, hist: [], fav: [], favr: [], menu: {}, courses: {}, frigo: [], idees: [], run: null, sauve: null,
});
export const ex = (S, id) => S.perso[id] || EX[id];
export const tous = S => ({ ...EX, ...S.perso });
export const cle = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const date = k => { const [a, m, j] = k.split("-").map(Number); return new Date(a, m - 1, j); };
export const lundi = d => cle(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7));
export const nombre = t => { const n = parseFloat(String(t).replace(/\s/g, "").replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
export function lirePas(t) {
  const m = String(t).replace(/(\d)\s+(?=\d)/g, "$1").match(/\d+(?:[.,]\d+)*/); if (!m) return null;
  // « 8,123 » ou « 12.345 » : séparateur de milliers. « 8123.45 » : décimales.
  const n = /^\d{1,3}([.,]\d{3})+$/.test(m[0]) ? m[0].replace(/[.,]/g, "") : m[0].replace(",", ".");
  return Math.round(parseFloat(n));
}
export const echelle = e => { const b = e.t == "halteres" ? H : e.t == "poulie" && !(e.kg[0] >= 10) ? P : M; return [...new Set([...b, ...e.kg.filter(k => k)])].sort((a, b) => a - b); };
export function cran(e, kg, sens) {
  if (kg == null) return e.t == "poulie" ? 3.4 : 10;
  const l = echelle(e); return (sens > 0 ? l.find(x => x > kg) : l.findLast(x => x < kg)) ?? kg;
}
export const seuil = e => e.r || 12;
export function derniere(S, id, v) {
  const l = S.hist.flatMap(h => h.x.filter(x => x.id == id && x.sets?.length));
  return (v == null ? null : l.findLast(x => x.v == v)) || l.at(-1) || null;
}
// Prépare les séries : charges de la dernière fois, un cran de plus si toutes les séries ont atteint le seuil.
export function prepare(S, id, v = 0) {
  const e = ex(S, id); if (e.t == "cardio") return { sets: [], info: { type: "cardio" } };
  const d = derniere(S, id, v), top = seuil(e);
  if (!d) return { sets: e.kg.map((kg, i) => ({ kg, r: [12, 10, 8][i] ?? 8, ok: false })), info: { type: e.kg[0] == null ? "chercher" : "neuf" } };
  const n = Math.max(e.kg.length, d.sets.length), plein = d.sets.length >= e.kg.length && d.sets.every(s => s.r >= top), monte = plein && e.t != "corps";
  const sets = Array.from({ length: n }, (_, i) => { const s = d.sets[i] || d.sets.at(-1); return { kg: monte ? cran(e, s.kg, e.assist ? -1 : 1) : s.kg, r: monte ? 8 : s.r, ok: false }; });
  return { sets, info: { type: monte ? "monte" : "garde", avant: d.sets } };
}
export const lancer = (S, k, maintenant) => ({ k, i: 0, repos: 0, debut: maintenant, x: S.ses[k].x.map(id => element(S, id)) });
export function element(S, id) { const v = S.regl[id]?.v || 0, e = ex(S, id); return { id, v, cur: 0, done: false, o: e.t == "cardio" ? Math.min(S.regl[id]?.o ?? (id == "walk" ? 1 : 0), e.o.length - 1) : 0, ...prepare(S, id, v) }; }
// Mini-séance d'environ 30 min : 3 exercices du muscle, d'abord ceux déjà faits ou au programme. Cardio : 30 min de marche inclinée.
export function mini(S, z) {
  if (z == "cardio") return ["walk"]; const connus = new Set([...PROGRAMMES[S.prog].flatMap(k => S.ses[k].x), ...S.hist.flatMap(h => h.x.map(x => x.id))]);
  return Object.keys(tous(S)).filter(i => ex(S, i).g == ZONES[z]).sort((i, j) => connus.has(j) - connus.has(i)).slice(0, 3);
}
export function lancerMini(S, z, maintenant) {
  const x = mini(S, z).map(id => element(S, id)); if (z == "cardio") x[0].o = ex(S, "walk").o.findIndex(o => o[0] == 30);
  return { k: "mini", n: "Mini-séance " + ZONES[z].toLowerCase(), i: 0, repos: 0, debut: maintenant, x };
}
// Muscles, le moins travaillé de la semaine d'abord. Ceux qui ont au moins 2 exercices prévus le lendemain passent après, le cardio reste en dernier.
export function zones(S, k) {
  const l = lundi(date(k)), d = date(k); d.setDate(d.getDate() + 1); const prevu = S.ses[S.plan[S.prog][d.getDay()]]?.x || [], sem = S.hist.filter(h => h.date >= l && h.date <= k).flatMap(h => h.x);
  return Object.entries(ZONES).map(([z, nom]) => { const c = z == "cardio"; return { z, nom, fait: sem.filter(x => ex(S, x.id)?.g == nom).reduce((a, x) => a + (c ? x.min || 0 : x.sets?.length || 0), 0), demain: !c && prevu.filter(i => ex(S, i)?.g == nom).length > 1 }; })
    .sort((a, b) => (a.z == "cardio") - (b.z == "cardio") || a.demain - b.demain || a.fait - b.fait);
}
export const fini = (S, o) => ex(S, o.id).t == "cardio" ? o.done : o.sets.length > 0 && o.sets.every(s => s.ok);
export function bilan(S, run, jour, maintenant) {
  const x = run.x.flatMap(o => {
    const e = ex(S, o.id); if (e.t == "cardio") return o.done ? [{ id: o.id, min: e.o[o.o][0] }] : [];
    const sets = o.sets.filter(s => s.ok).map(s => ({ kg: s.kg || 0, r: s.r })); return sets.length ? [{ id: o.id, v: o.v || 0, sets }] : [];
  });
  return x.length ? { id: maintenant, date: cle(jour), k: run.k, n: run.n || S.ses[run.k]?.n || "Séance", min: Math.max(1, Math.round((maintenant - run.debut) / 60000)), x } : null;
}
export const volume = (S, h) => h.x.reduce((t, x) => { const e = ex(S, x.id); return t + (!x.sets || !e || e.assist ? 0 : x.sets.reduce((a, s) => a + s.kg * s.r, 0) * (e.t == "halteres" ? 2 : 1)); }, 0);
export const duree = (S, ids) => ids.reduce((a, i) => { const e = ex(S, i); return a + (e.t == "cardio" ? e.o[element(S, i).o][0] : e.kg.length * 3); }, 0);
export function courbe(S, id) {
  const e = ex(S, id), par = {};
  for (const h of S.hist) for (const x of h.x) if (x.id == id && x.sets) { const y = Math[e.assist ? "min" : "max"](...x.sets.map(s => s.kg)); par[h.date] = h.date in par ? Math[e.assist ? "min" : "max"](par[h.date], y) : y; }
  return Object.keys(par).sort().map(d => ({ d, y: par[d] }));
}
export const poids = S => Object.keys(S.jours).filter(d => S.jours[d].poids).sort().map(d => ({ d, y: S.jours[d].poids }));
export const macros = r => { const t = { k: 0, p: 0, g: 0, l: 0 }; for (const i in r.i) ["k", "p", "g", "l"].forEach((c, j) => t[c] += ING[i][j + 1] * r.i[i] / 100); for (const c in t) t[c] = Math.round(t[c]); return t; };
export const total = l => l.reduce((t, r) => ({ k: t.k + r.k, p: t.p + r.p, g: t.g + r.g, l: t.l + r.l }), { k: 0, p: 0, g: 0, l: 0 });
// Prix des ingrédients d'une portion, en dollars. Une estimation : on achète des paquets entiers.
export const prix = r => Object.entries(r.i).reduce((t, [i, g]) => t + ING[i][6] * g / 100, 0);
// Ce qui rentre dans les calories restantes d'abord, puis ce qui va avec l'heure. L'ordre change chaque jour pour varier.
export const suggestions = (reste, k = "", heure = "") => { const x = r => { let n = 7; for (const c of k + r.id) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0; return Math.imul(n ^ n >>> 15, 2654435761) >>> 0; }; return [...RECETTES].sort((a, b) => (macros(a).k > reste) - (macros(b).k > reste) || ((a.m == "collation") - (b.m == "collation")) * (heure == "matin" ? -1 : 1) || (heure == "soir" && (a.min > 15) - (b.min > 15)) || x(a) - x(b)); };

// ---- Cuisine : plats prévus (menu), courses, portions déjà cuisinées (frigo) ----
const recette = id => RECETTES.find(r => r.id == id);
export const prevus = S => Object.keys(S.menu).map(id => ({ r: recette(id), q: S.menu[id] }));
// Liste de courses : tout est additionné, puis arrondi aux paquets entiers. Un peu de marge évite d'ouvrir une boîte pour quelques grammes.
export function courses(S) {
  const t = {}; for (const { r, q } of prevus(S)) for (const i in r.i) t[i] = (t[i] || 0) + r.i[i] * q;
  return Object.keys(RAYONS).map(k => ({ n: RAYONS[k], l: Object.keys(t).filter(i => ACHAT[i][0] == k).map(i => {
    const g = Math.round(t[i]), [, pq, nom] = ACHAT[i], nb = pq ? Math.max(1, Math.ceil(g / pq - .12)) : Math.ceil(g / 453.6 * 4 - .2) / 4;
    return { i, g, nb, nom: nom || "lb", prix: ING[i][6] / 100 * nb * (pq || 453.6), fait: S.courses[i] >= g };
  }).sort((a, b) => ING[a.i][0].localeCompare(ING[b.i][0], "fr")) })).filter(x => x.l.length);
}
export function prevoir(S, id, n) {
  const q = Math.min(10, Math.max(0, (S.menu[id] || 0) + n)); if (q) S.menu[id] = q; else { delete S.menu[id]; S.idees = S.idees.filter(x => x != id); }
  const utiles = new Set(prevus(S).flatMap(x => Object.keys(x.r.i))); for (const i in S.courses) if (!utiles.has(i)) delete S.courses[i];
}
// Plats à cuisiner d'avance : les favoris d'abord, des protéines différentes, un seul au plus qui se congèle mal.
// garder : plats qui restent dans la semaine. vus : plats déjà proposés, dans l'ordre ; le plus ancien revient en premier. non : pas cette fois.
const base = r => ["poulet", "cuisse"].some(i => i in r.i) ? "poulet" : ["dinde", "boeuf", "thon", "tofu", "oeuf"].find(i => i in r.i) || "legumes";
export function proposer(S, k, { n = 3, garder = [], vus = [], non = [] } = {}) {
  const l = suggestions(Infinity, k).filter(r => r.c && r.m == "repas" && !garder.includes(r.id) && !non.includes(r.id)).sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id) || S.favr.includes(b.id) - S.favr.includes(a.id)), fixes = garder.map(recette), out = [];
  const passe = test => { for (const r of l) if (out.length < n && !out.includes(r) && test(r)) out.push(r); }, tous = () => [...fixes, ...out];
  const varie = r => !tous().some(x => base(x) == base(r)) && (r.c == 2 || !tous().some(x => x.c == 1));
  passe(varie); passe(() => true); return out;
}
// Change tous les plats proposés, ou un seul. Les plats choisis à la main restent. Les portions sont reprises.
export function changer(S, k, vus, id) {
  const sort = id ? [id] : S.idees.filter(x => x in S.menu), q = sort.map(x => S.menu[x]), l = proposer(S, k, { n: sort.length, garder: Object.keys(S.menu).filter(x => !sort.includes(x)), vus, non: sort });
  sort.forEach((x, i) => { if (l[i]) { prevoir(S, x, -10); prevoir(S, l[i].id, q[i]); S.idees.push(l[i].id); } }); return l;
}
export const JOURS_FRIGO = 3; // l'USDA donne 3 à 4 jours : on garde le plus prudent
export function cuisine(S, id, k) {
  const r = recette(id), q = S.menu[id]; if (!q) return null; const m = macros(r), lot = { id: Date.now().toString(36) + id, r: id, n: r.n, ...m, c: r.c || 0, d: k, q, z: 0 };
  S.frigo = S.frigo.filter(x => x.q + x.z > 0); S.frigo.push(lot); prevoir(S, id, -q); return lot;
}
export const finir = lot => { const d = date(lot.d); d.setDate(d.getDate() + JOURS_FRIGO); return cle(d); };
export const prets = S => S.frigo.filter(x => x.q + x.z > 0).sort((a, b) => !a.q - !b.q || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
// Le frigo d'abord, puis le congélateur.
export function mangerLot(S, id, m) { const x = S.frigo.find(x => x.id == id); if (!x || !(x.q + x.z)) return null; const gele = !x.q; if (gele) x.z--; else x.q--; return { n: x.n, k: x.k, p: x.p, g: x.g, l: x.l, m, lot: id, ...(gele && { gele }) }; }
export function rendreLot(S, repas) { const x = repas.lot && S.frigo.find(x => x.id == repas.lot); if (x) repas.gele ? x.z++ : x.q++; }

const objet = o => o && typeof o == "object" && !Array.isArray(o), num = n => typeof n == "number" && Number.isFinite(n) && n >= 0;
export function importer(texte) {
  let d; try { d = JSON.parse(texte); } catch { throw new Error("Ce fichier n'est pas une sauvegarde de l'appli."); }
  if (!objet(d) || !objet(d.jours) || !Array.isArray(d.hist) || !objet(d.ses)) throw new Error("Ce fichier n'est pas une sauvegarde de l'appli.");
  if (d.v > VERSION_DONNEES) throw new Error("Cette sauvegarde vient d'une version plus récente. Mets d'abord l'appli à jour.");
  const b = neuf(), r = { ...b, ...d, v: VERSION_DONNEES, buts: { ...b.buts, ...d.buts }, profil: { ...b.profil, ...d.profil }, plan: { ...b.plan, ...d.plan }, ses: { ...b.ses, ...d.ses } };
  for (const id in r.perso) { const e = r.perso[id]; if (!objet(e) || typeof e.n != "string" || !["machine", "halteres", "corps"].includes(e.t) || !Array.isArray(e.kg) || !Array.isArray(e.c)) delete r.perso[id]; }
  for (const h of r.hist) if (!objet(h) || !/^\d{4}-\d\d-\d\d$/.test(h.date) || !Array.isArray(h.x) || h.x.some(x => x.sets ? !x.sets.every(s => num(s.kg) && num(s.r)) : !num(x.min))) throw new Error("L'historique de ce fichier est abîmé.");
  const entier = n => Number.isInteger(n) && n >= 0;
  r.menu = Object.fromEntries(Object.entries(objet(r.menu) ? r.menu : {}).filter(([id, q]) => recette(id) && entier(q) && q)); r.courses = Object.fromEntries(Object.entries(objet(r.courses) ? r.courses : {}).filter(([i, g]) => i in ING && num(g)));
  r.idees = (Array.isArray(r.idees) ? r.idees : []).filter(id => id in r.menu);
  r.frigo = (Array.isArray(r.frigo) ? r.frigo : []).filter(x => objet(x) && typeof x.id == "string" && typeof x.n == "string" && /^\d{4}-\d\d-\d\d$/.test(x.d) && entier(x.q) && entier(x.z) && [x.k, x.p, x.g, x.l].every(num));
  const ok = i => !!ex(r, i);
  r.hist = r.hist.map(h => ({ ...h, x: h.x.filter(x => ok(x.id)) })).filter(h => h.x.length);
  for (const k in r.ses) r.ses[k] = { ...r.ses[k], x: r.ses[k].x.filter(ok) };
  if (r.run && !(Array.isArray(r.run.x) && r.run.x.length && r.run.x.every(o => ok(o.id)))) r.run = null;
  return r;
}

// ---- Scan d'un plat ----
// Un aliment : n nom, q grammes affichés, b grammes estimés au départ, puis k p g l pour b grammes.
const positif = x => typeof x == "number" && Number.isFinite(x) ? Math.max(0, x) : 0, texteCourt = (x, n) => typeof x == "string" ? x.trim().slice(0, n) : "";
// trouver(nom, valeurs pour 100 g) rend un aliment de la table Ciqual ou rien. L'IA donne alors le poids, la table donne les valeurs.
export const garnir = (o, a) => Object.assign(o, { t: a[0], b: 100, k: a[1], p: a[2], g: a[3], l: a[4] });
export function lireScan(r, trouver) {
  const al = (r?.plat_visible && Array.isArray(r.aliments) ? r.aliments : []).slice(0, 15).map(a => {
    const p = positif(a?.proteines), g = positif(a?.glucides), l = positif(a?.lipides), q = Math.round(Math.min(3000, positif(a?.grammes)));
    const o = { n: texteCourt(a?.nom, 60), q, b: q, k: positif(a?.kcal) || 4 * p + 4 * g + 9 * l, p, g, l }, c = x => x * 100 / q;
    const t = q && a?.nature == "aliment" && trouver?.(o.n, { k: c(o.k), p: c(p), g: c(g), l: c(l) }); return t ? garnir({ ...o, est: { b: q, k: o.k, p, g, l } }, t) : o;
  }).filter(a => a.n && a.q);
  if (!al.length) throw new Error("Aucun plat reconnu sur cette photo.");
  return { n: texteCourt(r.nom, 60) || "Plat scanné", doute: texteCourt(r.doute, 200), al };
}
export const totalScan = al => Object.fromEntries(["k", "p", "g", "l"].map(c => [c, Math.round(al.reduce((s, a) => s + a[c] * a.q / a.b, 0))]));
// Nom d'un repas composé à la main : « Riz blanc, Poulet ».
export const nomRepas = al => al.map(a => a.n.split(/[,(]/)[0].trim()).join(", ").slice(0, 60) || "Repas";

// ---- Repas des 30 derniers jours, sans doublon et avec les valeurs les plus récentes.
// D'abord ceux du même moment de la journée, puis les plus fréquents, puis les derniers mangés. Ceux déjà notés ce jour-là sont écartés.
export function recents(S, k, m) {
  const d = date(k); d.setDate(d.getDate() - 30); const debut = cle(d), vus = new Map(), nom = r => r.n.toLowerCase().trim(), deja = new Set((S.jours[k]?.repas || []).map(nom));
  for (const j of Object.keys(S.jours).filter(j => j >= debut && j < k).sort()) for (const r of S.jours[j].repas || []) { const v = vus.get(nom(r)); vus.set(nom(r), { r, j, n: (v?.n || 0) + 1, m: (v?.m || 0) + (r.m == m) }); }
  return [...vus].filter(([n]) => !deja.has(n)).map(x => x[1]).sort((a, b) => (b.m > 0) - (a.m > 0) || b.n - a.n || (a.j < b.j ? 1 : a.j > b.j ? -1 : 0)).map(({ r }) => ({ n: r.n, k: r.k, p: r.p, g: r.g, l: r.l }));
}

// ---- Produit lu par code-barres (Open Food Facts). Valeurs pour 100 g, poids proposés en boutons.
// Dernier chiffre : clé de contrôle des codes EAN et UPC.
export function codeValide(t) { const c = String(t).replace(/\s/g, ""); if (!/^(\d{8}|\d{12,13})$/.test(c)) return null; const s = [...c].reverse().reduce((a, x, i) => a + x * (i % 2 ? 3 : 1), 0); return s % 10 ? null : c; }
export function lireProduit(r) {
  const u = r?.nutriments || {}, v = x => x == null || x === "" ? null : nombre(x), p = v(u.proteins_100g), g = v(u.carbohydrates_100g), l = v(u.fat_100g), kj = v(u.energy_100g), calc = 4 * (p || 0) + 4 * (g || 0) + 9 * (l || 0), k = v(u["energy-kcal_100g"]) ?? (kj == null ? null : kj / 4.184) ?? (p == null || g == null || l == null ? null : calc);
  if (k == null || k > 950 || [p, g, l].some(x => x > 100) || (p || 0) + (g || 0) + (l || 0) > 110) return null;
  const nom = texteCourt(r.product_name_fr, 60) || texteCourt(r.product_name, 60), marque = texteCourt(String(r.brands || "").split(",")[0], 30), n = (nom && marque && !nom.toLowerCase().includes(marque.toLowerCase()) ? `${nom} ${marque}` : nom || marque || "Produit scanné").slice(0, 60);
  const poids = [["Portion", v(r.serving_quantity)], ["Paquet", v(r.product_quantity)]].filter(x => x[1] >= 1 && x[1] <= 3000).map(x => [x[0], Math.round(x[1])]), portion = poids.find(x => x[0] == "Portion"), paquet = poids.find(x => x[0] == "Paquet" && x[1] <= 250);
  const trous = [p == null && "protéines", g == null && "glucides", l == null && "lipides"].filter(Boolean), fibres = v(u.fiber_100g) || 0, polyols = v(u.polyols_100g) || 0;
  const doute = trous.length ? `Valeur absente de la base, comptée à 0 : ${trous.join(", ")}.` : Math.abs(calc + 2 * fibres - 2 * polyols - k) > Math.max(25, k * .25) ? "Les calories et les macros ne vont pas ensemble : compare avec l'étiquette." : "Rempli par des utilisateurs : compare une fois avec l'étiquette.";
  return { n, doute, poids: poids.filter((x, i) => poids.findIndex(y => y[1] == x[1]) == i), al: [{ n, off: true, q: (portion || paquet)?.[1] || 100, b: 100, k: Math.round(k), p: p || 0, g: g || 0, l: l || 0 }] };
}

// ---- Pas envoyés par le raccourci iPhone
const MOIS = ["jan", "fev", "mar", "avr", "mai", "juin", "juil", "aou", "sep", "oct", "nov", "dec"], MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const nu = t => t.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
// Heure du téléphone telle qu'écrite, en minutes. Accepte ISO, 30/12/2026 08:12, 30 déc. 2026 à 08:12, Dec 30, 2026 at 8:12 AM.
export function minutes(t) {
  const x = nu(t); let a, m, j, r;
  if (r = x.match(/(\d{4})-(\d\d)-(\d\d)/)) [, a, m, j] = r; else if (r = x.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4})/)) [, j, m, a] = r;
  else if (r = x.match(/(\d{1,2})(?:er)? ([a-z]{3,})\.? (\d{4})/) || x.match(/([a-z]{3,})\.? (\d{1,2}),? (\d{4})/)) { const mot = /^\d/.test(r[1]) ? r[2] : r[1]; j = mot == r[2] ? r[1] : r[2]; a = r[3]; m = 1 + [MOIS, MONTHS].map(l => l.findIndex(k => mot.startsWith(k))).find(i => i >= 0); }
  if (!(m >= 1 && m <= 12 && j >= 1 && j <= 31)) return null;
  const h = x.slice(r.index + r[0].length).match(/(\d{1,2})[:h](\d\d)(?::\d\d)?(?:[.,]\d+)? ?(am|pm)?/), H = h ? h[3] ? h[1] % 12 + (h[3] == "pm" ? 12 : 0) : +h[1] : 0;
  return Date.UTC(a, m - 1, j, H, h ? +h[2] : 0) / 60000;
}
// Texte reçu : « PAS », les dates, « = », les valeurs. Une partie « DODO » (premiers raccourcis) est ignorée.
export function lireSante(texte) {
  const cols = [[]], pas = {}; let dedans = false, illisible = "";
  for (const x of String(texte || "").split(/\r?\n/).map(x => x.trim())) { const t = nu(x); if (t == "pas" || t == "dodo") dedans = t == "pas"; else if (!dedans || !x) continue; else if (/^=+$/.test(x)) cols.push([]); else cols.at(-1).push(x); }
  const [dates, valeurs = []] = cols; if (dates.length != valeurs.length) return { pas, illisible: `${dates.length} dates pour ${valeurs.length} valeurs` };
  dates.forEach((x, i) => { const d = minutes(x), n = lirePas(valeurs[i]); if (d == null || n == null) { illisible ||= `${x} ; ${valeurs[i]}`; return; } const k = new Date(d * 60000).toISOString().slice(0, 10); pas[k] = (pas[k] || 0) + n; });
  // Le jour le plus ancien est coupé par la période demandée : il est ignoré.
  const l = Object.keys(pas).sort(); return { pas: Object.fromEntries((l.length > 1 ? l.slice(1) : l).filter(k => pas[k] <= 200000).map(k => [k, pas[k]])), illisible: illisible.slice(0, 120) };
}
export function noterSante(S, d) { for (const k in d.pas) (S.jours[k] ||= {}).pas = d.pas[k]; }

// ---- Dépense et calories du jour
const ecartJours = (a, b) => Math.round((date(b) - date(a)) / 864e5);
// Poids lissé : l'eau fait bouger la balance de plus d'un kilo d'un jour à l'autre. Avant la première pesée, celle-ci sert.
export function tendance(S, k) {
  const p = poids(S); if (!p.length) return null; let t = p[0].y;
  for (let i = 1; i < p.length && p[i].d <= k; i++) t += (p[i].y - t) * (1 - .9 ** ecartJours(p[i - 1].d, p[i].d)); return t;
}
// Marche, en plus du repos : environ 0,5 kcal par kg et par km (équation de l'ACSM), pas de 75 cm.
export function kcalPas(S, k) { const kg = tendance(S, k), n = S.jours[k]?.pas; return kg && n ? Math.round(n * .00075 * .5 * kg) : 0; }
// Séances, en plus du repos. Une série avec sa récupération : 0,085 kcal par kg (Lytle 2019 et Compendium 2024 concordent).
// Jambes × 1,6 (squat et soulevé de terre : 5 MET au lieu de 3,5), poids du corps × 0,8 (3 MET).
export function kcalSeance(S, k) {
  const kg = tendance(S, k), par = x => { const e = ex(S, x.id); return !e ? 0 : x.sets ? x.sets.length * .085 * (e.g == "Jambes" ? 1.6 : e.t == "corps" ? .8 : 1) : e.o?.find(o => o[0] == x.min)?.[2] || 0; };
  return kg ? Math.round(kg * S.hist.filter(h => h.date == k).reduce((t, h) => t + h.x.reduce((a, x) => a + par(x), 0), 0)) : 0;
}
export function manque(S, k) {
  const { sexe, cm, ne } = S.profil, age = +k.slice(0, 4) - ne, l = [];
  if (sexe != "h" && sexe != "f") l.push("ton sexe"); if (!(cm >= 120 && cm <= 230)) l.push("ta taille"); if (!(ne && age >= 18 && age <= 100)) l.push("ton année de naissance"); if (!tendance(S, k)) l.push("ton poids"); return l;
}
// Rythme en part du poids par semaine. 0,5 à 1 % garde le muscle (Helms 2014), 500 kcal au plus (Murphy et Koehler 2022). Prise : moitié moins vite.
export const RYTHMES = { doux: .003, regulier: .005, rapide: .007 };
const KG = 7700, IMC_MIN = 18.5;
// Kilos à perdre cette semaine (négatif : à prendre). Le pas diminue près de l'objectif, puis passe en maintien.
function pas7(kg, but, r) { const reste = kg - but; return Math.abs(reste) <= .3 ? 0 : reste > 0 ? Math.min(kg * r, reste / 2, 3500 / KG) : -Math.min(kg * r / 2, -reste / 2); }
export function programme(S, k) {
  const kg = tendance(S, k), but = S.buts.poids, { cm, rythme, moins } = S.profil; if (rythme == "manuel") return { etat: "manuel", moins };
  if (!but) return { etat: "sans", moins: 0 }; if (but < IMC_MIN * (cm / 100) ** 2 && but < kg) return { etat: "bas", moins: 0, mini: Math.ceil(IMC_MIN * (cm / 100) ** 2) };
  const r = RYTHMES[rythme] || RYTHMES.regulier, sem = pas7(kg, but, r); if (!sem) return { etat: "atteint", moins: 0 };
  let x = kg, n = 0; for (let d; n < 260 && (d = pas7(x, but, r)); n++) x -= d;
  const fin = date(k); fin.setDate(fin.getDate() + 7 * n); return { etat: sem > 0 ? "perte" : "prise", sem: Math.abs(sem), moins: Math.round(sem * KG / 70) * 10, fin: cle(fin) };
}
// Repos : équation de Mifflin-St Jeor. × 1,4 pour la vie courante sans marche : 1,2 est la valeur de quelqu'un qui reste assis ou alité.
// Avec les pas et la séance, le total reste un peu sous les dépenses mesurées (équations DRI 2023) : voir le test.
const VIE = 1.4;
const repos = (S, k) => 10 * tendance(S, k) + 6.25 * S.profil.cm - 5 * (k.slice(0, 4) - S.profil.ne) + (S.profil.sexe == "h" ? 5 : -161);
const formule = (S, k) => Math.round(repos(S, k) * VIE) + kcalPas(S, k) + kcalSeance(S, k);
// Dépense réelle = calories mangées − variation du poids, sur les 4 semaines avant ce lundi. Rend l'écart avec la formule, ou null s'il manque des données.
// Plus les pesées sont dispersées, moins l'écart compte. 300 kcal au plus.
export function ajustement(S, k) {
  const fin = date(lundi(date(k))), jours = Array.from({ length: 28 }, (_, i) => { const d = new Date(fin); d.setDate(d.getDate() - 28 + i); return cle(d); });
  const mange = d => total(S.jours[d]?.repas || []).k, debut = jours.findIndex(mange); if (debut < 0) return null;
  const vus = jours.slice(debut), pleins = vus.filter(d => mange(d) >= repos(S, d) * .6), P = vus.flatMap((d, i) => S.jours[d]?.poids ? [[i, S.jours[d].poids]] : []);
  if (pleins.length < 12 || pleins.length < vus.length * .7 || P.length < 6 || P.at(-1)[0] - P[0][0] < 12) return null;
  const moy = l => l.reduce((a, b) => a + b, 0) / l.length, mx = moy(P.map(q => q[0])), my = moy(P.map(q => q[1])), sxx = P.reduce((a, [x]) => a + (x - mx) ** 2, 0), pente = P.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / sxx;
  const bruit = Math.max(.4, Math.sqrt(P.reduce((a, [x, y]) => a + (y - my - pente * (x - mx)) ** 2, 0) / (P.length - 2))), doute = bruit / Math.sqrt(sxx) * KG;
  const e = moy(pleins.map(d => mange(d) - formule(S, d))) - pente * KG; return Math.round(Math.max(-300, Math.min(300, e * 200 ** 2 / (200 ** 2 + doute ** 2))) / 10) * 10;
}
// À manger une fois l'objectif de pas atteint, ou rien s'il l'est déjà.
export function prevu(S, k) { const pas = S.buts.pas, j = S.jours[k] || {}; return (j.pas || 0) >= pas || manque(S, k).length ? null : budget({ ...S, jours: { ...S.jours, [k]: { ...j, pas } } }, k).k; }
// Le total à manger ne descend jamais sous le repos seul. Protéines : 1,9 g par kg en perte, 1,6 sinon. L'activité s'ajoute en glucides.
export function budget(S, k) {
  const b = S.buts; if (manque(S, k).length) return { k: b.kcal, p: b.p, g: b.g, l: b.l, calcul: null };
  const mb = repos(S, k), base = Math.round(mb * VIE), marche = kcalPas(S, k), seance = kcalSeance(S, k), { etat, moins } = programme(S, k), ajuste = ajustement(S, k);
  const voulu = base + marche + seance + (ajuste || 0) - moins, total = Math.max(Math.round(mb), voulu), main = etat == "manuel";
  const p = main ? b.p : Math.round(tendance(S, k) * (moins > 0 ? 1.9 : 1.6)), l = main ? b.l : Math.round(Math.max(mb, base + (ajuste || 0) - moins) * .3 / 9);
  return { k: total, p, g: Math.max(0, Math.round((total - 4 * p - 9 * l) / 4)), l, calcul: { base, marche, seance, ajuste, moins, plancher: total > voulu } };
}
