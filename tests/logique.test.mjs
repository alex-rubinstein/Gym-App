import test from "node:test"; import assert from "node:assert/strict";
import * as L from "../js/logique.js"; import { EX, SEANCES, ING, RECETTES, PROGRAMMES, SEMAINES, ACHAT, RAYONS } from "../js/donnees.js"; import { readFileSync } from "node:fs"; import { preparer, chercher, associer } from "../js/aliments.js";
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
const adulte = (kg, but, rythme = "regulier") => { const S = L.neuf(); S.profil = { ...S.profil, sexe: "h", cm: 180, ne: 1996, rythme }; S.buts.poids = but; S.jours["2026-12-01"] = { poids: kg }; return S; };
test("calories du jour : objectif fixe sans profil, réglage à la main, plancher", () => {
  const S = L.neuf(), k = "2026-12-30"; S.jours[k] = { pas: 10000 }; assert.equal(L.kcalPas(S, k), 0); assert.deepEqual(L.budget(S, k), { k: 2278, p: 131, g: 273, l: 73, calcul: null }); assert.equal(L.manque(S, k).length, 4);
  S.jours["2026-12-31"] = { poids: 80 }; assert.equal(L.kcalPas(S, k), 300);
  S.profil = { sexe: "h", cm: 180, ne: 1996, rythme: "manuel", moins: 300 }; const trois = [1, 2, 3].map(() => ({ kg: 10, r: 10 })); S.hist = [{ date: k, min: 600, x: [{ id: "lat", sets: trois }, { id: "squat", sets: trois }, { id: "rev", sets: trois }, { id: "walk", min: 20 }] }]; assert.equal(L.kcalSeance(S, k), 250); // 20,4 + 32,64 + 16,32 + 180,8
  assert.deepEqual(L.budget(S, k), { k: 2742, p: 131, g: 390, l: 73, calcul: { base: 2492, marche: 300, seance: 250, ajuste: null, moins: 300, plancher: false } }); // 800 + 1125 - 150 + 5 = 1780
  assert.equal(L.budget({ ...S, profil: { ...S.profil, sexe: "f" } }, k).calcul.base, 2260);
  S.hist = []; S.jours[k].pas = 0; S.profil.moins = 1000; const b = L.budget(S, k); assert.equal(b.k, 1780); assert.equal(b.calcul.plancher, true);
  S.profil.ne = 2015; assert.deepEqual(L.manque(S, k), ["ton année de naissance"]); assert.deepEqual(L.importer(JSON.stringify({ ...S, profil: undefined })).profil, L.neuf().profil); assert.equal(L.importer(JSON.stringify({ ...S, profil: { cm: 180, moins: 300 } })).profil.rythme, "regulier");
});
test("programme : le déficit suit l'objectif, le rythme et le poids", () => {
  const k = "2026-12-01", g = (...a) => L.programme(adulte(...a), k);
  assert.deepEqual(g(80, 70), { etat: "perte", sem: .4, moins: 440, fin: g(80, 70).fin }); assert.equal(g(80, 70, "doux").moins, 260); assert.equal(g(80, 70, "rapide").moins, 500); assert.equal(g(140, 100, "rapide").moins, 500);
  assert.ok(g(80, 70).fin < g(80, 68).fin && g(80, 70, "rapide").fin < g(80, 70).fin); assert.match(g(80, 70).fin, /^2027-0[56]/);
  assert.equal(g(70.6, 70).moins, 330); assert.equal(g(70.3, 70).etat, "atteint"); assert.equal(g(69.8, 70).moins, 0); assert.equal(g(70, 75).moins, -190); assert.equal(g(70, 75).etat, "prise"); assert.equal(g(80, null).etat, "sans");
  const bas = g(65, 55); assert.equal(bas.etat, "bas"); assert.equal(bas.mini, 60); assert.equal(bas.moins, 0);
  const A = adulte(80, 70); assert.equal(L.budget(A, k).k, 2492 - 440); assert.equal(L.prevu(A, k), 2492 + 300 - 440); A.jours[k].pas = 10000; assert.equal(L.prevu(A, k), null); assert.equal(L.prevu(L.neuf(), k), null); const b = L.budget(A, k); assert.equal(b.p, 152); assert.equal(b.k, 2492 + 300 - 440); assert.ok(Math.abs(4 * b.p + 4 * b.g + 9 * b.l - b.k) <= 8); assert.ok(b.l * 9 / b.k > .2); assert.equal(L.budget(adulte(80, 80), k).p, 128);
});
test("poids lissé : une pesée isolée compte peu, une vraie baisse finit par compter", () => {
  const S = adulte(80, 70); S.jours["2026-12-02"] = { poids: 82 }; assert.ok(Math.abs(L.tendance(S, "2026-12-02") - 80.2) < .001); assert.equal(L.tendance(S, "2026-11-01"), 80); S.jours["2027-02-01"] = { poids: 76 }; assert.ok(L.tendance(S, "2027-02-01") < 76.1); assert.equal(L.tendance(L.neuf(), "2026-12-02"), null);
});
// Personne simulée : dépense réelle connue, repas notés, balance bruitée. L'ajustement doit s'en rapprocher.
const simule = (vrai, { jours = 28, noter = () => 1, peser = () => 1, bruit = .6, graine = 1 } = {}) => {
  const S = adulte(80, 70); S.jours = {}; let x = graine, kg = 80; const alea = () => (x = x * 16807 % 2147483647) / 2147483647 - .5, d0 = L.date("2026-12-28"); d0.setDate(d0.getDate() - jours);
  for (let i = 0; i < jours; i++) { const d = new Date(d0); d.setDate(d.getDate() + i); const j = S.jours[L.cle(d)] = {}; if (peser(i)) j.poids = Math.round((kg + (alea() + alea() + alea()) * 2 * bruit) * 10) / 10; if (noter(i)) j.repas = [{ k: 1900, p: 1, g: 1, l: 1 }]; kg += (1900 - vrai) / 7700; } return S;
};
test("ajustement au poids réel : bon sens, borné, et rien sans données suffisantes", () => {
  const k = "2026-12-30", l = v => Array.from({ length: 40 }, (_, g) => L.ajustement(simule(v, { graine: 1000 + g * 7919 }), k)), moy = a => a.reduce((x, y) => x + y, 0) / a.length; // formule : environ 2 490
  const haut = moy(l(2740)), juste = moy(l(2490)), bas = moy(l(2240)); assert.ok(haut > 120 && haut <= 250, "haut " + haut); assert.ok(Math.abs(juste) < 50, "juste " + juste); assert.ok(bas < -120 && bas >= -250, "bas " + bas);
  assert.equal(L.ajustement(simule(4000), k), 300); assert.equal(L.ajustement(simule(2400, { jours: 10 }), k), null); assert.equal(L.ajustement(simule(2400, { noter: i => i % 2 }), k), null); assert.equal(L.ajustement(simule(2400, { peser: i => i % 7 == 0 }), k), null); assert.equal(L.ajustement(L.neuf(), k), null);
  const S = simule(2400); assert.equal(L.ajustement(S, "2026-12-28"), L.ajustement(S, "2027-01-03")); assert.equal(L.budget(S, k).calcul.ajuste, L.ajustement(S, k));
});
test("mini-séance : un muscle à la fois, exercices connus d'abord, cardio", () => {
  const S = L.neuf(), k = "2026-12-31"; // jeudi. Vendredi : push 2
  assert.deepEqual(L.mini(S, "biceps").sort(), ["cross", "curl", "hammer"]); assert.equal(L.mini(S, "triceps")[0], "tri"); assert.deepEqual(L.mini(S, "jambes"), ["squat", "rdl", "presse"]);
  for (const z of L.zones(S, k)) { if (z.z != "cardio") assert.ok(L.duree(S, L.mini(S, z.z)) == 27 && L.mini(S, z.z).every(i => L.ex(S, i).g == z.nom) && L.mini(S, z.z).length == 3); }
  S.prog = "fb"; assert.equal(L.mini(S, "epaules")[0], "lat"); S.hist = [{ id: 1, date: "2026-12-29", k: "full", x: [{ id: "rearp", v: 0, sets: [{ kg: 5, r: 10 }] }] }]; assert.deepEqual(L.mini(S, "epaules").slice(0, 2), ["lat", "rearp"]); S.prog = "pp";
  S.hist = [{ id: 1, date: "2026-12-29", k: "push1", x: [{ id: "tri", sets: [{ kg: 14, r: 10 }, { kg: 14, r: 10 }] }] }, { id: 2, date: "2026-12-20", k: "push1", x: [{ id: "squat", sets: [{ kg: 14, r: 10 }] }] }, { id: 3, date: "2026-12-30", k: "pull1", x: [{ id: "row", sets: [{ kg: 14, r: 10 }] }, { id: "hiit", min: 15 }] }];
  const z = L.zones(S, k); assert.deepEqual(z.at(-1), { z: "cardio", nom: "Cardio", fait: 15, demain: false }); assert.deepEqual(z.at(-2), { z: "pecs", nom: "Pecs", fait: 0, demain: true }); assert.deepEqual(z.slice(-4, -2).map(x => [x.z, x.fait]), [["dos", 1], ["triceps", 2]]);
  const r = L.lancerMini(S, "biceps", 1000); r.x[0].sets[0].ok = true; const b = L.bilan(S, r, new Date(2026, 11, 31), 61000); assert.equal(b.n, "Mini-séance biceps"); assert.equal(b.k, "mini"); assert.equal(b.x.length, 1);
  const c = L.lancerMini(S, "cardio", 1000); c.x[0].done = true; S.jours[k] = { poids: 80 }; S.hist = [L.bilan(S, c, new Date(2026, 11, 31), 61000)]; assert.deepEqual(S.hist[0].x, [{ id: "walk", min: 30 }]); assert.equal(L.kcalSeance(S, k), 229); assert.equal(L.element(S, "walk").o, 1);
  S.run = r; assert.equal(L.importer(JSON.stringify(S)).run.n, "Mini-séance biceps");
});
test("dépense : proche des équations officielles DRI 2023 (eau doublement marquée), homme de 24 ans", () => {
  for (const cm of [168, 178, 190]) for (const kg of [65, 75, 90]) {
    const S = L.neuf(), k = "2027-01-02", total = pas => { S.jours = { [k]: { poids: kg, pas } }; const c = L.budget(S, k).calcul; return c.base + c.marche; }; Object.assign(S.profil, { sexe: "h", cm, ne: 2003 }); S.buts.poids = null;
    const inactif = 753.07 - 10.83 * 24 + 6.5 * cm + 14.1 * kg, peu = 581.47 - 10.83 * 24 + 8.3 * cm + 14.94 * kg, e1 = total(4000) / inactif - 1, e2 = (total(10000) + 100) / peu - 1; assert.ok(Math.abs(e1) < .09 && Math.abs(e2) < .09, `${cm} cm ${kg} kg : ${e1.toFixed(3)} ${e2.toFixed(3)}`);
  }
});
test("programme : suit chaque changement de poids, d'objectif et de rythme", () => {
  const k = "2027-01-02", x = (kg, but, rythme = "regulier") => { const S = adulte(kg, but, rythme); S.jours = { [k]: { poids: kg, pas: 10000 } }; return { ...L.budget(S, k), ...L.programme(S, k) }; };
  const l = [80, 78, 76, 74, 72].map(kg => x(kg, 70)); for (let i = 1; i < l.length; i++) { assert.ok(l[i].k < l[i - 1].k && l[i].p < l[i - 1].p && l[i].moins <= l[i - 1].moins && l[i].fin < l[i - 1].fin, "étape " + i); }
  assert.ok(x(70, 70).k > x(72, 70).k); assert.equal(x(70, 68).etat, "perte"); assert.ok(x(75, 70, "doux").k > x(75, 70).k && x(75, 70).k > x(75, 70, "rapide").k);
});
test("code-barres : clé de contrôle", () => { assert.equal(L.codeValide("3017620422003"), "3017620422003"); assert.equal(L.codeValide(" 3 017620 422003 "), "3017620422003"); assert.equal(L.codeValide("96385074"), "96385074"); assert.equal(L.codeValide("036000291452"), "036000291452"); for (const t of ["3017620422004", "301762042200", "", "abc", "12345"]) assert.equal(L.codeValide(t), null, t); });
test("code-barres : lecture d'un produit", () => {
  const N = { "energy-kcal_100g": 57, proteins_100g: 10, carbohydrates_100g: 4, fat_100g: 0 }, r = (o, n = {}) => L.lireProduit({ product_name: "Skyr nature", brands: "Marque,Autre", nutriments: { ...N, ...n }, ...o });
  const a = r({ serving_quantity: "100", product_quantity: 400 }); assert.equal(a.n, "Skyr nature Marque"); assert.deepEqual(a.al[0], { n: "Skyr nature Marque", off: true, q: 100, b: 100, k: 57, p: 10, g: 4, l: 0 }); assert.deepEqual(a.poids, [["Portion", 100], ["Paquet", 400]]); assert.match(a.doute, /compare une fois/);
  assert.equal(r({ product_quantity: "145" }).al[0].q, 145); assert.equal(r({ product_quantity: 1000 }).al[0].q, 100); assert.deepEqual(r({ serving_quantity: 145, product_quantity: 145 }).poids, [["Portion", 145]]);
  assert.equal(r({}, { "energy-kcal_100g": undefined, energy_100g: 2255 }).al[0].k, 539); assert.equal(r({}, { "energy-kcal_100g": "" }).al[0].k, 56); assert.match(r({}, { proteins_100g: undefined }).doute, /protéines/); assert.match(r({}, { "energy-kcal_100g": 400 }).doute, /ne vont pas ensemble/);
  for (const x of [null, {}, { nutriments: {} }, { nutriments: { "energy-kcal_100g": 5000 } }, { nutriments: { ...N, proteins_100g: 300 } }]) assert.equal(L.lireProduit(x), null); assert.equal(L.lireProduit({ nutriments: N }).n, "Produit scanné");
});
test("repas récents : même moment d'abord, sans doublon, valeurs les plus récentes", () => {
  const S = L.neuf(), k = "2027-01-02", r = (n, m, c = 100) => ({ n, m, k: c, p: 1, g: 1, l: 1 }); assert.deepEqual(L.recents(S, k, "Dîner"), []);
  S.jours = { "2026-11-01": { repas: [r("Vieux", "Dîner")] }, "2026-12-29": { repas: [r("Skyr", "Collation", 57), r("Riz", "Dîner")] }, "2026-12-30": { repas: [r("skyr ", "Collation", 80), r("Pâtes", "Dîner")] }, "2026-12-31": { poids: 75, repas: [r("Skyr", "Collation", 86), r("Banane", "Collation")] }, [k]: { repas: [r("banane", "Déjeuner")] }, "2027-01-03": { repas: [r("Demain", "Dîner")] } };
  assert.deepEqual(L.recents(S, k, "Dîner").map(x => x.n), ["Pâtes", "Riz", "Skyr"]); assert.deepEqual(L.recents(S, k, "Collation")[0], { n: "Skyr", k: 86, p: 1, g: 1, l: 1 });
});
test("recettes : variées, complètes et sous 7 $", () => {
  assert.equal(new Set(RECETTES.map(r => r.id)).size, RECETTES.length); assert.equal(new Set(RECETTES.map(r => r.n)).size, RECETTES.length);
  for (const i in ING) { const x = ING[i]; assert.equal(x.length, 8, i); assert.ok(x[6] > 0 && x[6] < 5 && /^[a-z0-9]/.test(x[7]), i); assert.ok(RECETTES.some(r => i in r.i), i + " ne sert pas"); assert.ok(Math.abs(4 * x[2] + 4 * x[3] + 9 * x[4] - x[1]) < Math.max(12, .18 * x[1]), i + " : calories et macros"); }
  for (const r of RECETTES) { assert.ok(r.min > 0 && r.e.length && r.e.every(e => e.length > 10), r.n); const d = L.prix(r); assert.ok(d > 1 && d < 7, r.n + " " + d); }
  assert.ok(RECETTES.filter(r => L.prix(r) < 3).length >= 15); assert.ok(Math.abs(L.prix({ i: { riz: 100, oeuf: 50 } }) - (ING.riz[6] + ING.oeuf[6] / 2)) < 1e-9);
});
test("suggestions : changent chaque jour, selon l'heure", () => {
  const n = (k, matin) => L.suggestions(5000, k, matin).map(r => r.id); assert.deepEqual(n("2027-01-02"), n("2027-01-02")); assert.notDeepEqual(n("2027-01-02").slice(0, 8), n("2027-01-03").slice(0, 8));
  assert.ok(L.suggestions(5000, "2027-01-02").slice(0, 8).every(r => r.m == "repas")); assert.ok(L.suggestions(5000, "2027-01-02", "matin").slice(0, 8).every(r => r.m == "collation"));
  assert.ok(L.suggestions(5000, "2027-01-02", "soir").slice(0, 8).every(r => r.m == "repas" && r.min <= 15)); const vus = new Set(); for (let j = 1; j < 15; j++) n("2027-01-" + String(j).padStart(2, "0")).slice(0, 8).forEach(x => vus.add(x)); assert.ok(vus.size >= 25, "deux semaines : " + vus.size); assert.deepEqual(L.importer(JSON.stringify({ ...L.neuf(), favr: undefined })).favr, []);
});
test("courses : quantités additionnées, paquets entiers, coches", () => {
  assert.deepEqual(Object.keys(ACHAT).sort(), Object.keys(ING).sort()); for (const i in ACHAT) assert.ok(ACHAT[i][0] in RAYONS && (ACHAT[i].length == 1 || (ACHAT[i].length == 3 && ACHAT[i][1] >= 90)), i);
  const S = L.neuf(), x = i => L.courses(S).flatMap(r => r.l).find(x => x.i == i); assert.deepEqual(L.courses(S), []); L.prevoir(S, "chili", 4); L.prevoir(S, "curry-coco", 4);
  assert.equal(x("riz").g, 4 * 60 + 4 * 70); assert.equal(x("riz").nb, 1); assert.equal(x("haricot").g, 600); assert.equal(x("haricot").nb, 3); assert.equal(x("cuisse").nb, 1.5); assert.ok(Math.abs(x("haricot").prix - 3 * 250 * .0045) < 1e-9);
  S.courses = { riz: x("riz").g, coco: x("coco").g }; assert.ok(x("riz").fait); L.prevoir(S, "chili", 1); assert.ok(!x("riz").fait); L.prevoir(S, "curry-coco", -4); assert.ok(!("curry-coco" in S.menu) && !("coco" in S.courses) && "riz" in S.courses); L.prevoir(S, "chili", 50); assert.equal(S.menu.chili, 10);
});
test("cuisine d'avance : trois plats différents, portions suivies du frigo à l'assiette", () => {
  for (let j = 1; j < 29; j++) { const l = L.proposer(L.neuf(), "2027-01-" + String(j).padStart(2, "0")); assert.equal(l.length, 3); assert.ok(l.every(r => r.c && r.m == "repas") && l.filter(r => r.c == 2).length >= 2); }
  const F = L.neuf(); F.favr = ["fajitas"]; assert.equal(L.proposer(F, "2027-01-02")[0].id, "fajitas");
  const S = L.neuf(), k = "2027-01-02"; assert.equal(L.cuisine(S, "chili", k), null); L.prevoir(S, "chili", 2); const lot = L.cuisine(S, "chili", k); assert.deepEqual(S.menu, {}); assert.equal(L.finir(lot), "2027-01-05"); assert.equal(lot.k, L.macros(RECETTES.find(r => r.id == "chili")).k); lot.q--; lot.z++;
  const a = L.mangerLot(S, lot.id, "Dîner"), b = L.mangerLot(S, lot.id, "Dîner"); assert.ok(!a.gele && b.gele); assert.equal(L.mangerLot(S, lot.id, "Dîner"), null); assert.deepEqual(L.prets(S), []); L.rendreLot(S, b); assert.deepEqual([lot.q, lot.z], [0, 1]); L.rendreLot(S, { n: "Autre" }); L.rendreLot(S, a); assert.equal(lot.q, 1);
  const R = L.importer(JSON.stringify({ ...S, menu: { chili: 2, inconnu: 3, dahl: -1 }, courses: { riz: 5, x: 1 }, frigo: [...S.frigo, { id: 1 }, null] })); assert.deepEqual([R.menu, R.courses, R.frigo.length], [{ chili: 2 }, { riz: 5 }, 1]); const V = { ...L.neuf() }; delete V.menu; delete V.courses; delete V.frigo; const W = L.importer(JSON.stringify(V)); assert.deepEqual([W.menu, W.courses, W.frigo], [{}, {}, []]);
});
test("écran : chaque bouton a son action, sans doublon", () => {
  const s = readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), i = s.indexOf("const A = {"), t = s.slice(i, s.indexOf("\n};", i)), l = [...t.matchAll(/(?:^\s*|[,{}]\s*)(?:async )?(?:"([\w-]+)"|([a-zA-Z]\w*))\([a-zA-Z, ]*\) \{/gm)].map(m => m[1] || m[2]).filter(k => !["if", "for", "while", "switch", "catch"].includes(k));
  assert.ok(l.length > 70); assert.deepEqual(l.filter((k, j) => l.indexOf(k) != j), []); for (const m of s.matchAll(/data-a="([\w-]+)"/g)) assert.ok(l.includes(m[1]), "sans action : " + m[1]);
});
test("autres propositions : toujours différentes, sans toucher aux plats choisis à la main", () => {
  for (let j = 1; j < 29; j++) {
    const k = "2027-02-" + String(j).padStart(2, "0"), S = L.neuf(); let vus = L.proposer(S, k).map(r => r.id); for (const id of vus) { L.prevoir(S, id, 4); S.idees.push(id); }
    const main = RECETTES.find(r => r.c && r.m == "repas" && !vus.includes(r.id)).id; L.prevoir(S, main, 2); L.prevoir(S, vus[0], 1); const tous = new Set(vus);
    for (let t = 0; t < 12; t++) { const avant = [...S.idees], l = L.changer(S, k, vus).map(r => r.id); assert.equal(l.length, 3); assert.ok(l.every(x => !avant.includes(x) && x != main)); assert.equal(S.menu[main], 2); assert.deepEqual(Object.keys(S.menu).sort(), [main, ...l].sort()); assert.deepEqual([...S.idees].sort(), [...l].sort()); assert.equal(Object.values(S.menu).reduce((a, b) => a + b), 15); assert.ok(l.map(x => RECETTES.find(r => r.id == x)).filter(r => r.c == 1).length <= 1); vus = [...vus, ...l]; l.forEach(x => tous.add(x)); }
    assert.ok(tous.size >= 8, k + " : " + tous.size); const un = S.idees[0], autres = S.idees.slice(1), q = S.menu[un], [r] = L.changer(S, k, vus, un); assert.ok(!(un in S.menu) && S.menu[r.id] == q && autres.every(x => x in S.menu)); L.changer(S, k, vus, main); assert.ok(!(main in S.menu));
  }
  // sans plat choisi à la main : 7 appuis de suite montrent au moins 13 plats différents
  for (let j = 1; j < 29; j++) { const k = "2027-03-" + String(j).padStart(2, "0"), S = L.neuf(), vus = L.proposer(S, k).map(r => r.id); for (const id of vus) { L.prevoir(S, id, 4); S.idees.push(id); } for (let t = 0; t < 7; t++) vus.push(...L.changer(S, k, vus).map(r => r.id)); assert.ok(new Set(vus).size >= 13, k + " : " + new Set(vus).size); }
  assert.deepEqual(L.importer(JSON.stringify({ ...L.neuf(), menu: { chili: 4 }, idees: ["chili", "dahl", 3] })).idees, ["chili"]);
});
