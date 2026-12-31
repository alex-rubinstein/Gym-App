// Calculs purs, sans écran ni stockage. Testés dans tests/logique.test.mjs.
import { EX, SEANCES, SEMAINES, ING, RECETTES } from "./donnees.js";
export const VERSION_DONNEES = 1;
const H = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40], P = [1.1, 3.4, 5.7, 7.9, 10.2, 12.5, 14.7, 17], M = [5, 7, 9, 11, 14, 16, 18, 20, 23, 27, 32, 36, 41, 45, 50, 54, 59, 64, 68, 73, 77, 82, 86, 91];
const copie = o => JSON.parse(JSON.stringify(o));
export const neuf = () => ({
  v: VERSION_DONNEES, pret: false, prog: "pp", plan: copie(SEMAINES), ses: copie(SEANCES), perso: {}, regl: {},
  buts: { poids: null, pas: 10000, kcal: 2278, p: 131, g: 273, l: 73, repos: 90 }, jours: {}, hist: [], fav: [], run: null, sauve: null,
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
  const b = neuf(), r = { ...b, ...d, v: VERSION_DONNEES, buts: { ...b.buts, ...d.buts }, plan: { ...b.plan, ...d.plan }, ses: { ...b.ses, ...d.ses } };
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

// ---- Pas et sommeil envoyés par le raccourci iPhone. Une ligne par mesure : « pas ; début ; valeur » ou « dodo ; début ; fin ; valeur ».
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
// Le raccourci envoie des colonnes : un titre (PAS ou DODO), puis les listes séparées par « = ». Elles redeviennent des lignes.
function enLignes(texte) {
  const l = String(texte || "").split(/\r?\n/).map(x => x.trim()), sortie = []; let titre = null, cols = [], casse = "";
  const vider = () => { if (titre && cols.some(c => c.length)) { if (cols.length == (titre == "pas" ? 2 : 3) && cols.every(c => c.length == cols[0].length)) cols[0].forEach((_, i) => sortie.push([titre, ...cols.map(c => c[i])].join(" ; "))); else casse ||= `${titre} : ${cols.map(c => c.length).join(" / ")} valeurs. ${cols.find(c => c.length)[0]}`; } titre = null; };
  for (const x of l) { const t = nu(x); if (t == "pas" || t == "dodo") { vider(); titre = t; cols = [[]]; } else if (titre && /^=+$/.test(x)) cols.push([]); else if (titre && x && !/^(-{3,}|_generated)/i.test(x)) cols.at(-1).push(x); else if (!titre) sortie.push(x); }
  vider(); return { lignes: sortie, casse };
}
export function lireSante(texte) {
  const pas = {}, dodo = {}, jourDe = m => new Date(m * 60000).toISOString().slice(0, 10); const { lignes, casse } = enLignes(texte); let illisible = casse;
  for (const ligne of lignes) {
    const c = ligne.split(";").map(x => x.trim()), quoi = nu(c[0]); if (quoi != "pas" && quoi != "dodo") continue;
    const d = minutes(c[1] || "");
    if (quoi == "pas") { const n = lirePas(c[2] || ""); if (d == null || n == null) { illisible ||= ligne; continue; } const k = jourDe(d); pas[k] = (pas[k] || 0) + n; continue; }
    const f = minutes(c[2] || ""), v = nu(c[3] || ""); if (d == null || f == null || f < d || f - d > 1440 || !v) { illisible ||= ligne; continue; }
    if (/eveil|awake/.test(v)) continue;
    // Une nuit appartient au jour du réveil ; après 18 h, au lendemain.
    (dodo[jourDe(f + 360)] ||= []).push([d, f, /\blit\b|in ?bed/.test(v)]);
  }
  // Le jour le plus ancien est coupé par la période demandée : il est ignoré.
  const garde = o => { const l = Object.keys(o).sort(); return l.length > 1 ? l.slice(1) : l; }, nuits = {};
  for (const k of garde(dodo)) {
    const dort = dodo[k].filter(x => !x[2]), l = (dort.length ? dort : dodo[k]).sort((x, y) => x[0] - y[0]); let t = 0, fin = -Infinity;
    for (const [d, f] of l) { t += Math.max(0, f - Math.max(d, fin)); fin = Math.max(fin, f); } // deux applis qui mesurent la même nuit ne comptent pas double
    if (t && t <= 1440) nuits[k] = { min: t, lit: !dort.length };
  }
  return { pas: Object.fromEntries(garde(pas).filter(k => pas[k] <= 200000).map(k => [k, pas[k]])), nuits, illisible: illisible.slice(0, 120) };
}
export function noterSante(S, d) { for (const k in d.pas) (S.jours[k] ||= {}).pas = d.pas[k]; for (const k in d.nuits) (S.jours[k] ||= {}).nuit = d.nuits[k]; }
export const heures = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
