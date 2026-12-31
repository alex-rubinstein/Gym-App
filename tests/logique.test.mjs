import test from "node:test"; import assert from "node:assert/strict";
import * as L from "../js/logique.js"; import { EX, SEANCES, ING, RECETTES, PROGRAMMES, SEMAINES } from "../js/donnees.js"; import { readFileSync } from "node:fs"; import { preparer, chercher, associer } from "../js/aliments.js";
const etat = (hist = []) => ({ ...L.neuf(), hist });
const s = (...l) => l.map(([kg, r]) => ({ kg, r }));
const passe = (id, sets, v = 0) => ({ date: "2026-12-29", x: [{ id, v, sets }] });

test("première fois : charges des notes", () => { const p = L.prepare(etat(), "pull"); assert.deepEqual(p.sets.map(x => x.kg), [36, 43, 50]); assert.equal(p.info.type, "neuf"); });
test("12 reps partout : un cran de plus sur chaque série, reps à 8", () => { const p = L.prepare(etat([passe("fly", s([27, 12], [32, 12], [36, 12]))]), "fly"); assert.deepEqual(p.sets.map(x => x.kg), [32, 36, 41]); assert.ok(p.sets.every(x => x.r === 8)); assert.equal(p.info.type, "monte"); });
test("pas 12 partout : même charge et mêmes reps", () => { const p = L.prepare(etat([passe("fly", s([27, 12], [32, 11], [36, 9]))]), "fly"); assert.deepEqual(p.sets.map(x => [x.kg, x.r]), [[27, 12], [32, 11], [36, 9]]); });
test("séance incomplète : jamais de montée, 3 séries proposées", () => { const p = L.prepare(etat([passe("fly", s([27, 12], [32, 12]))]), "fly"); assert.equal(p.info.type, "garde"); assert.equal(p.sets.length, 3); });
test("traction assistée : progresser baisse l'aide", () => { const p = L.prepare(etat([passe("trac", s([20, 12], [20, 12], [20, 12]))]), "trac"); assert.deepEqual(p.sets.map(x => x.kg), [18, 18, 18]); });
test("abdos : le seuil est 15", () => assert.equal(L.prepare(etat([passe("crunch", s([11, 12], [13, 12], [15, 12]))]), "crunch").info.type, "garde"));
test("poids du corps : pas de charge", () => assert.ok(L.prepare(etat([passe("rev", s([0, 15], [0, 15], [0, 15]))]), "rev").sets.every(x => x.kg === 0)));
test("la dernière séance de la même position est préférée", () => { const e = etat([passe("chest", s([5.7, 9], [5.7, 9], [7.9, 9]), 1), { ...passe("chest", s([3.4, 8], [3.4, 8], [3.4, 8]), 0), date: "2026-12-30" }]); assert.equal(L.prepare(e, "chest", 1).sets[0].kg, 5.7); });
test("charge à trouver : + donne une valeur, extrêmes bornés", () => { assert.equal(L.cran(EX.squat, null, 1), 10); assert.equal(L.cran(EX.pull, 5, -1), 5); assert.equal(L.cran(EX.hautpec, 3.4, 1), 5.7); assert.equal(L.cran(EX.fly, 33, 1), 36); });
test("lecture des pas collés", () => { for (const [a, b] of [["8123", 8123], ["8 123", 8123], ["8\u202f123 pas", 8123], ["8123.4567", 8123], ["8,123", 8123], ["8123,5", 8124], ["", null], ["abc", null], ["12.345", 12345]]) assert.equal(L.lirePas(a), b, a); });
test("nombre à virgule", () => { assert.equal(L.nombre("74,5"), 74.5); assert.equal(L.nombre("x"), null); assert.equal(L.nombre("-3"), null); });
test("semaine du lundi au dimanche", () => { assert.equal(L.lundi(new Date(2026, 11, 30)), "2026-12-28"); assert.equal(L.lundi(new Date(2027, 0, 3, 23, 59)), "2026-12-28"); assert.equal(L.lundi(new Date(2027, 0, 4)), "2027-01-04"); });
test("fin de séance : ne garde que ce qui est validé", () => { const run = { k: "push1", debut: 0, x: [{ id: "fly", v: 0, sets: [{ kg: 27, r: 12, ok: true }, { kg: 32, r: 8 }] }, { id: "lat", v: 0, sets: [{ kg: 4, r: 9 }] }, { id: "walk", o: 1, done: true, sets: [] }] }; const h = L.bilan(etat(), run, new Date(2026, 11, 30, 18), 60e3 * 50); assert.deepEqual(h.x, [{ id: "fly", v: 0, sets: [{ kg: 27, r: 12 }] }, { id: "walk", min: 40 }]); assert.equal(h.min, 50); assert.equal(L.volume(etat(), h), 324); });
test("rien de validé : pas de séance", () => assert.equal(L.bilan(etat(), { k: "push1", debut: 0, x: [{ id: "fly", sets: [{ kg: 1, r: 1 }] }] }, new Date(), 1), null));
test("volume : l'aide ne compte pas, les haltères comptent double", () => { assert.equal(L.volume(etat(), passe("trac", s([20, 10]))), 0); assert.equal(L.volume(etat(), passe("lat", s([4, 10]))), 80); });
test("courbe : plus lourde charge, plus petite aide", () => { assert.deepEqual(L.courbe(etat([passe("fly", s([27, 9], [36, 8]))]), "fly").map(p => p.y), [36]); assert.deepEqual(L.courbe(etat([passe("trac", s([20, 9], [16, 8]))]), "trac").map(p => p.y), [16]); });
test("sauvegarde : aller-retour et rejets", () => { const e = L.neuf(); e.hist.push({ id: 1, k: "push1", n: "Push 1", min: 3, ...passe("fly", s([27, 12])) }); assert.deepEqual(L.importer(JSON.stringify(e)), e); for (const t of ["", "{}", "[]", '{"v":1}', '{"v":99,"jours":{},"hist":[]}', JSON.stringify({ ...e, hist: [{ x: 3 }] })]) assert.throws(() => L.importer(t)); });
test("import : une séance qui cite un exercice inconnu est nettoyée", () => { const e = L.neuf(); e.ses.push1.x.push("fantome"); e.hist.push({ id: 1, k: "push1", n: "P", min: 1, ...passe("fantome", s([1, 1])) }); const r = L.importer(JSON.stringify(e)); assert.ok(!r.ses.push1.x.includes("fantome")); assert.equal(r.hist.length, 0); });
test("données cohérentes", () => { for (const x of Object.values(SEANCES)) for (const i of x.x) assert.ok(EX[i], i); for (const p in SEMAINES) for (const k of Object.values(SEMAINES[p])) assert.ok(PROGRAMMES[p].includes(k)); });
test("ingrédients : les calories collent aux macros, fibres tolérées", () => { for (const [k, [, kcal, p, g, l]] of Object.entries(ING)) { const c = 4 * p + 4 * g + 9 * l; assert.ok(Math.abs(c - kcal) <= Math.max(16, kcal * .1), `${k} ${kcal} vs ${c}`); } });
test("recettes : ingrédients connus, repas à 30 g de protéines ou presque", () => { for (const r of RECETTES) { for (const i in r.i) assert.ok(ING[i], i); const m = L.macros(r); console.log(r.n, m); assert.ok(m.k > 200 && m.k < 900); assert.ok(m.p >= (r.m == "repas" ? 24 : 20), r.n); } });
test("suggestions : ce qui rentre d'abord", () => { const l = L.suggestions(600); const i = l.findIndex(r => L.macros(r).k > 600); assert.ok(i > 0 && l.slice(i).every(r => L.macros(r).k > 600)); assert.equal(l.length, RECETTES.length); });
test("scan : la réponse est nettoyée et suit les grammes corrigés", () => {
  const r = L.lireScan({ plat_visible: true, nom: " Poulet riz ", doute: "L'huile est supposée.", aliments: [
    { nom: "Riz cuit", grammes: 200, kcal: 260, proteines: 5, glucides: 56, lipides: 0.6 },
    { nom: "Poulet", grammes: 150, kcal: 0, proteines: 45, glucides: 0, lipides: 4 },
    { nom: "Vide", grammes: 0, kcal: 10, proteines: 0, glucides: 0, lipides: 0 },
    { nom: "Faux", grammes: "beaucoup", kcal: 10, proteines: 0, glucides: 0, lipides: 0 }] });
  assert.equal(r.n, "Poulet riz"); assert.equal(r.al.length, 2); assert.equal(r.al[1].k, 216);
  assert.deepEqual(L.totalScan(r.al), { k: 476, p: 50, g: 56, l: 5 });
  r.al[0].q = 100; assert.deepEqual(L.totalScan(r.al), { k: 346, p: 48, g: 28, l: 4 });
  r.al[0].q = 0; assert.equal(L.totalScan(r.al).k, 216);
});
test("scan : pas de plat ou réponse inutilisable", () => {
  for (const x of [null, {}, { plat_visible: false, nom: "", aliments: [], doute: "" }, { plat_visible: true, nom: "x", aliments: [], doute: "" }]) assert.throws(() => L.lireScan(x), /plat/);
  const r = L.lireScan({ plat_visible: true, nom: "", doute: null, aliments: [{ nom: "x".repeat(200), grammes: 99999, kcal: 100, proteines: -5, glucides: 1, lipides: 1 }] });
  assert.equal(r.n, "Plat scanné"); assert.equal(r.al[0].n.length, 60); assert.equal(r.al[0].q, 3000); assert.equal(r.al[0].p, 0); assert.equal(r.doute, "");
});
const CIQUAL = JSON.parse(readFileSync(new URL("../js/ciqual.json", import.meta.url))), base = preparer(CIQUAL);
test("Ciqual : table complète et plausible", () => { assert.ok(CIQUAL.length > 3300); for (const [n, ...v] of CIQUAL) assert.ok(n && v.length == 4 && v.every(x => x >= 0) && v[0] <= 905 && v[1] + v[2] + v[3] <= 103, n); });
test("Ciqual : les aliments courants trouvent le bon, avec la bonne cuisson", () => {
  for (const [n, k, p, g, l, attendu] of [["Riz blanc, cuit", 130, 2.7, 28, .3, /^Riz blanc, cuit/], ["Blanc de poulet grillé", 160, 30, 0, 3.5, /^Poulet, filet sans peau grillé/], ["Pâtes, cuites", 158, 5.8, 31, .9, /standard, cuites/], ["Noix", 680, 15, 7, 65, /cerneau/], ["Steak haché 5 % MG, cuit", 155, 26, 0, 5.5, /5% MG cuit/], ["Œuf au plat", 190, 13.6, .8, 15, /^Oeuf au plat/], ["Huile d'olive", 890, 0, 0, 99, /^Huile d'olive/], ["Avocat, cru", 160, 2, 2, 15, /^Avocat/]]) assert.match(associer(n, { k, p, g, l }, base)?.[0] || "rien", attendu, n);
});
test("Ciqual : dans le doute, pas d'association", () => { for (const [n, k, p, g, l] of [["Whey", 390, 78, 8, 6], ["Skyr nature", 60, 10.5, 4, .2], ["Riz blanc, cuit", 350, 7, 78, .6], ["zzz", 100, 1, 1, 1], ["", 1, 1, 1, 1]]) assert.equal(associer(n, { k, p, g, l }, base), null, n); assert.deepEqual(chercher("  ", base), []); });
test("scan : la table donne les valeurs, sauf plat composé ou étiquette", () => {
  const a = nature => ({ nom: "Riz blanc, cuit", nature, grammes: 200, kcal: 260, proteines: 5, glucides: 56, lipides: 1 }), t = (n, v) => (assert.equal(v.k, 130), ["Riz blanc, cuit, sans sel ajouté", 155, 3.3, 34, .5]), lit = x => L.lireScan({ plat_visible: true, nom: "Riz", doute: "", aliments: [a(x)] }, t);
  assert.equal(L.totalScan(lit("aliment").al).k, 310); assert.equal(lit("aliment").al[0].est.k, 260); for (const x of ["plat", "valeurs_donnees", undefined]) assert.equal(L.totalScan(lit(x).al).k, 260); assert.equal(L.totalScan(L.lireScan({ plat_visible: true, nom: "Riz", doute: "", aliments: [a("aliment")] }, () => null).al).k, 260);
});
test("Santé : tous les formats de date de l'iPhone", () => {
  const v = Date.UTC(2026, 11, 30, 8, 12) / 60000; for (const t of ["2026-12-30T08:12:00+01:00", "30/12/2026 08:12", "30/12/2026, 08:12:45", "30 déc. 2026 à 08:12", "30 décembre 2026 à 08:12", "30 déc. 2026, 08:12", "Dec 30, 2026 at 8:12\u202fAM", "30 Dec 2026 at 08:12"]) assert.equal(L.minutes(t), v, t);
  assert.equal(L.minutes("Dec 30, 2026 at 12:05 AM"), Date.UTC(2026, 11, 30, 0, 5) / 60000); assert.equal(L.minutes("1er août 2026 à 20:10"), Date.UTC(2026, 7, 1, 20, 10) / 60000); assert.equal(L.minutes("3 févr. 2027 à 07:00"), Date.UTC(2027, 1, 3, 7) / 60000); assert.equal(L.minutes("15 juil. 2027 à 07:00"), Date.UTC(2027, 6, 15, 7) / 60000); assert.equal(L.minutes("30 déc. 2026"), Date.UTC(2026, 11, 30) / 60000); for (const t of ["", "hier", "45/45/2026"]) assert.equal(L.minutes(t), null, t);
});
test("Santé : vrai envoi du raccourci, sommeil ignoré, premier jour coupé ignoré", () => {
  assert.deepEqual(L.lireSante("PAS\n28 Dec 2026 at 01:15\n29 Dec 2026 at 01:56\n30 Dec 2026 at 12:10\n=\n4000\n9,120\n1500\nDODO\n\n=\n\n=\n"), { pas: { "2026-12-29": 9120, "2026-12-30": 1500 }, illisible: "" });
  assert.deepEqual(L.lireSante("PAS\nDec 30, 2026 at 8:00\u202fAM\nDec 30, 2026 at 9:00\u202fAM\n=\n1200\n300 count\nDODO\n29 Dec 2026 at 23:00\n=\n30 Dec 2026 at 06:00\n=\nCore"), { pas: { "2026-12-30": 1500 }, illisible: "" });
  for (const t of ["", null, "En attente", "PAS\n\n=\n\nDODO\n\n=\n\n=\n", "PAS\n\n=\n"]) assert.deepEqual(L.lireSante(t), { pas: {}, illisible: "" });
  assert.equal(L.lireSante("PAS\n30 Dec 2026\n=\n1\n2").illisible, "1 dates pour 2 valeurs"); assert.match(L.lireSante("PAS\n[Start Date]\n=\n[Value]").illisible, /Start Date/);
  const S = L.neuf(); S.jours["2026-12-30"] = { poids: 80, pas: 10 }; L.noterSante(S, { pas: { "2026-12-30": 5000 } }); assert.deepEqual(S.jours["2026-12-30"], { poids: 80, pas: 5000 });
});
test("calories du jour : objectif fixe sans profil, sinon dépense moins déficit", () => {
  const S = L.neuf(), k = "2026-12-30"; S.jours[k] = { pas: 10000 }; assert.equal(L.kcalPas(S, k), 0); assert.deepEqual(L.budget(S, k), { k: 2278, p: 131, g: 273, l: 73, calcul: null }); assert.equal(L.manque(S, k).length, 4);
  S.jours["2026-12-31"] = { poids: 80 }; assert.equal(L.kcalPas(S, k), 300); S.jours["2026-12-01"] = { poids: 100 }; assert.equal(L.kcalPas(S, k), 375); delete S.jours["2026-12-01"];
  S.profil = { sexe: "h", cm: 180, ne: 1996, moins: 300 }; const trois = [1, 2, 3].map(() => ({ kg: 10, r: 10 })); S.hist = [{ date: k, min: 600, x: [{ id: "lat", sets: trois }, { id: "squat", sets: trois }, { id: "rev", sets: trois }, { id: "walk", min: 20 }] }]; assert.equal(L.kcalSeance(S, k), 250); // 20,4 + 32,64 + 16,32 + 180,8
  // 800 + 1125 - 150 + 5 = 1780
  assert.deepEqual(L.budget(S, k), { k: 2386, p: 131, g: 301, l: 73, calcul: { base: 2136, marche: 300, seance: 250, moins: 300, plancher: false } });
  assert.equal(L.budget({ ...S, profil: { ...S.profil, sexe: "f" } }, k).calcul.base, 1937);
  S.hist = []; S.jours[k].pas = 0; S.profil.moins = 1000; const b = L.budget(S, k); assert.equal(b.k, 1780); assert.equal(b.calcul.plancher, true);
  S.profil.ne = 2015; assert.deepEqual(L.manque(S, k), ["ton année de naissance"]); assert.deepEqual(L.importer(JSON.stringify({ ...S, profil: undefined })).profil, L.neuf().profil);
});
