// Recherche dans la table Ciqual 2025 (Anses, Licence Ouverte 2.0). Un aliment : [nom, kcal, protéines, glucides, lipides] pour 100 g.
const VIDES = new Set("de du des la le les l d un une a au aux en et ou avec sans pour sur type".split(" "));
const CUIT = /^(cuit|grill|poel|roti|bouilli|vapeur|frit|saut|brais)/, CRU = /^cru$/, PIEGES = /^(sauc|salad|coco|gluten|purée|pure|poudr|fourr|panin|chips|beignet|gele|jus|sirop|nectar|lyophilis)/;
// Minuscules, sans accents ni accords : « Pâtes cuites » donne pat, cuit.
export const mots = t => t.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/blancs? de (poulet|dinde)/g, "filet $1").replace(/coca[- ]cola|\bcoca\b/g, "cola sucre").replace(/(\d)\s*%/g, "$1pc ").split(/[^a-z0-9]+/).filter(m => m && !VIDES.has(m)).map(m => m.length > 3 ? m.replace(/[sx]$/, "").replace(/e$/, "") : m);
const cuisson = m => { const c = m.some(x => CUIT.test(x)), r = m.some(x => CRU.test(x)); return c == r ? "" : c ? "cuit" : "cru"; }, contraire = (a, b) => a && b && a != b;
export function preparer(table) {
  const n = {}, l = table.map(a => { const m = [...new Set(mots(a[0]))]; for (const x of m) n[x] = (n[x] || 0) + 1; return { a, m }; });
  return { l, poids: m => Math.log(1 + table.length / (n[m] || .5)) };
}
// Note de 0 à 1 : d'abord les mots demandés, ensuite les noms courts et généraux.
export function chercher(q, base, combien = 30) {
  const d = [...new Set(mots(q))]; if (!d.length) return [];
  const p = d.map(base.poids), tout = p.reduce((x, y) => x + y, 0), cd = cuisson(d), r = [];
  for (const { a, m } of base.l) {
    let vu = 0, pris = 0; d.forEach((x, i) => { const j = m.includes(x) ? x : x.length > 2 && m.find(y => y.startsWith(x)) || CUIT.test(x) && m.find(y => CUIT.test(y)); if (j) { vu += p[i] * (j == x ? 1 : .8); pris += base.poids(j); } });
    if (!vu) continue; const large = m.reduce((s, x) => s + base.poids(x), 0);
    r.push({ a, m, note: .75 * vu / tout + .15 * pris / large + (m[0] == d[0] ? .13 : d.includes(m[0]) ? .1 : 0) + (/aliment moyen|standard/.test(a[0]) ? .04 : 0) - (m.some(x => PIEGES.test(x) && !d.includes(x)) ? .15 : 0) - (contraire(cd, cuisson(m)) ? .3 : 0) });
  }
  return r.sort((x, y) => y.note - x.note).slice(0, combien);
}
// Associe un aliment vu sur la photo à la table. v : ses valeurs estimées pour 100 g.
// Dans le doute, rien : une mauvaise association serait pire que l'estimation.
export function associer(nom, v, base) {
  const c = cuisson(mots(nom)); let mieux = null;
  for (const { a, m, note } of chercher(nom, base, 60)) {
    if (contraire(c, cuisson(m))) continue;
    const ref = Math.max(40, (a[1] + v.k) / 2), kcal = Math.abs(a[1] - v.k) / ref, macro = (4 * Math.abs(a[2] - v.p) + 4 * Math.abs(a[3] - v.g) + 9 * Math.abs(a[4] - v.l)) / ref, n = note - .25 * macro;
    if (note >= .55 && kcal <= .4 && macro <= .7 && (!mieux || n > mieux.n)) mieux = { a, n };
  }
  return mieux?.a || null;
}
let base; export const charger = () => base ||= fetch(new URL("./ciqual.json", import.meta.url)).then(r => r.json()).then(preparer).catch(e => { base = null; throw e; });
