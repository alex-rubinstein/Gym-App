// Calculs purs, sans écran ni stockage. Testés dans tests/logique.test.mjs.
import { EX, SEANCES, SEMAINES, ING, RECETTES } from "./donnees.js";
export const VERSION_DONNEES = 1;
const H = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40], P = [1.1, 3.4, 5.7, 7.9, 10.2, 12.5, 14.7, 17], M = [5, 7, 9, 11, 14, 16, 18, 20, 23, 27, 32, 36, 41, 45, 50, 54, 59, 64, 68, 73, 77, 82, 86, 91];
const copie = o => JSON.parse(JSON.stringify(o));
export const neuf = () => ({
  v: VERSION_DONNEES, pret: false, prog: "pp", plan: copie(SEMAINES), ses: copie(SEANCES), perso: {}, regl: {},
  buts: { poids: null, pas: 10000, kcal: 2278, p: 131, g: 273, l: 73, repos: 90 }, profil: { sexe: null, cm: null, ne: null, moins: 300 }, jours: {}, hist: [], fav: [], run: null, sauve: null,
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
export const fini = (S, o) => ex(S, o.id).t == "cardio" ? o.done : o.sets.length > 0 && o.sets.every(s => s.ok);
export function bilan(S, run, jour, maintenant) {
  const x = run.x.flatMap(o => {
    const e = ex(S, o.id); if (e.t == "cardio") return o.done ? [{ id: o.id, min: e.o[o.o][0] }] : [];
    const sets = o.sets.filter(s => s.ok).map(s => ({ kg: s.kg || 0, r: s.r })); return sets.length ? [{ id: o.id, v: o.v || 0, sets }] : [];
  });
  return x.length ? { id: maintenant, date: cle(jour), k: run.k, n: S.ses[run.k]?.n || "Séance", min: Math.max(1, Math.round((maintenant - run.debut) / 60000)), x } : null;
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
export const suggestions = reste => RECETTES.map(r => ({ r, m: macros(r) })).sort((a, b) => (a.m.k > reste) - (b.m.k > reste) || (a.r.m == "collation") - (b.r.m == "collation") || b.m.p / b.m.k - a.m.p / a.m.k).map(x => x.r);

const objet = o => o && typeof o == "object" && !Array.isArray(o), num = n => typeof n == "number" && Number.isFinite(n) && n >= 0;
export function importer(texte) {
  let d; try { d = JSON.parse(texte); } catch { throw new Error("Ce fichier n'est pas une sauvegarde de l'appli."); }
  if (!objet(d) || !objet(d.jours) || !Array.isArray(d.hist) || !objet(d.ses)) throw new Error("Ce fichier n'est pas une sauvegarde de l'appli.");
  if (d.v > VERSION_DONNEES) throw new Error("Cette sauvegarde vient d'une version plus récente. Mets d'abord l'appli à jour.");
  const b = neuf(), r = { ...b, ...d, v: VERSION_DONNEES, buts: { ...b.buts, ...d.buts }, profil: { ...b.profil, ...d.profil }, plan: { ...b.plan, ...d.plan }, ses: { ...b.ses, ...d.ses } };
  for (const id in r.perso) { const e = r.perso[id]; if (!objet(e) || typeof e.n != "string" || !["machine", "halteres", "corps"].includes(e.t) || !Array.isArray(e.kg) || !Array.isArray(e.c)) delete r.perso[id]; }
  for (const h of r.hist) if (!objet(h) || !/^\d{4}-\d\d-\d\d$/.test(h.date) || !Array.isArray(h.x) || h.x.some(x => x.sets ? !x.sets.every(s => num(s.kg) && num(s.r)) : !num(x.min))) throw new Error("L'historique de ce fichier est abîmé.");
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
// Pesée du jour, sinon la dernière avant, sinon la première.
const pesee = (S, k) => { const p = poids(S); return (p.findLast(x => x.d <= k) || p[0])?.y; };
// Marche, en plus du repos : environ 0,5 kcal par kg et par km (équation de l'ACSM), pas de 75 cm.
export function kcalPas(S, k) { const kg = pesee(S, k), n = S.jours[k]?.pas; return kg && n ? Math.round(n * .00075 * .5 * kg) : 0; }
// Séances, en plus du repos. Une série avec sa récupération : 0,085 kcal par kg (Lytle 2019 et Compendium 2024 concordent).
// Jambes × 1,6 (squat et soulevé de terre : 5 MET au lieu de 3,5), poids du corps × 0,8 (3 MET).
export function kcalSeance(S, k) {
  const kg = pesee(S, k), par = x => { const e = ex(S, x.id); return !e ? 0 : x.sets ? x.sets.length * .085 * (e.g == "Jambes" ? 1.6 : e.t == "corps" ? .8 : 1) : e.o?.find(o => o[0] == x.min)?.[2] || 0; };
  return kg ? Math.round(kg * S.hist.filter(h => h.date == k).reduce((t, h) => t + h.x.reduce((a, x) => a + par(x), 0), 0)) : 0;
}
export function manque(S, k) {
  const { sexe, cm, ne } = S.profil, age = +k.slice(0, 4) - ne, l = [];
  if (sexe != "h" && sexe != "f") l.push("ton sexe"); if (!(cm >= 120 && cm <= 230)) l.push("ta taille"); if (!(ne && age >= 18 && age <= 100)) l.push("ton année de naissance"); if (!pesee(S, k)) l.push("ton poids"); return l;
}
// Repos : équation de Mifflin-St Jeor, × 1,2 pour la vie courante sans marche. Le total à manger ne descend jamais sous le repos seul.
export function budget(S, k) {
  const { kcal, p, g, l } = S.buts; if (manque(S, k).length) return { k: kcal, p, g, l, calcul: null };
  const { sexe, cm, ne, moins } = S.profil, mb = 10 * pesee(S, k) + 6.25 * cm - 5 * (k.slice(0, 4) - ne) + (sexe == "h" ? 5 : -161);
  const base = Math.round(mb * 1.2), marche = kcalPas(S, k), seance = kcalSeance(S, k), voulu = base + marche + seance - moins, total = Math.max(Math.round(mb), voulu);
  return { k: total, p, g: Math.max(0, Math.round((total - 4 * p - 9 * l) / 4)), l, calcul: { base, marche, seance, moins, plancher: total > voulu } };
}
