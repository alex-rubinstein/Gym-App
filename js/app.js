import { SUPERSETS, PROGRAMMES, ING, RECETTES } from "./donnees.js";
import * as L from "./logique.js";
import * as scan from "./scan.js";
import * as aliments from "./aliments.js";
import * as sante from "./sante.js";
import * as produits from "./produits.js";
import { f, ic, disque, poulie, haltere, pile, intervalles, jauge, tracer } from "./dessins.js";
const CLE = "ma-seance", $ = i => document.getElementById(i), app = $("app"), dlg = $("dlg");
const J = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"], SEM = [1, 2, 3, 4, 5, 6, 0];
const h = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // tout texte saisi passe par ici
const auj = () => L.cle(new Date()), plus = (k, n) => { const d = L.date(k); d.setDate(d.getDate() + n); return L.cle(d); };
const U = { tab: "jour", date: auj(), vu: auj(), edit: null, bilan: null, pick: null, filtre: "tout", plus: false, navig: false }; // écran, non sauvegardé
let S = L.neuf(), T; // T : ce qu'une fenêtre est en train de faire

// ---- Stockage ----
let souci = null;
try { const t = localStorage.getItem(CLE); if (t) try { S = L.importer(t); } catch { localStorage.setItem(CLE + "-copie", t); souci = "Tes données n'ont pas pu être lues. Une copie est gardée. Restaure ta dernière sauvegarde dans les réglages."; } } catch { souci = "Le stockage est bloqué dans ce navigateur : rien ne sera gardé."; }
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { dire("Enregistrement impossible. Exporte une sauvegarde dans les réglages."); } };
const jour = k => S.jours[k] ||= {}, lire = k => S.jours[k] || {};
let tt; function dire(m, b, act) { const t = $("toast"); t.innerHTML = `<span>${h(m)}</span>${b ? `<button data-a="${act}">${h(b)}</button>` : ""}`; t.className = "on"; clearTimeout(tt); if (act != "maj") tt = setTimeout(() => t.className = "", 6000); }

// ---- Petits morceaux ----
const E = id => L.ex(S, id), seg = (l, on, a) => l.map(([k, t]) => `<button data-a="${a}" data-k="${k}" aria-pressed="${k == on}">${t}</button>`).join("");
const barre = (a, b) => `<div class="bar"><i style="width:${Math.min(100, b ? a / b * 100 : 0)}%"></i></div>`;
const nomJour = k => k == auj() ? "Aujourd'hui" : k == plus(auj(), -1) ? "Hier" : `${J[L.date(k).getDay()]} ${L.date(k).getDate()}`;
const court = k => k.slice(8) + "/" + k.slice(5, 7);
const dateNav = () => `<div class="row pad" style="margin-top:14px"><h2 style="margin:0">${nomJour(U.date)}</h2><button data-a="date" data-j="-1" aria-label="Jour précédent">‹</button><button data-a="date" data-j="1" aria-label="Jour suivant" ${U.date >= auj() ? "disabled" : ""}>›</button></div>`;
const serie = (e, s) => (e.t == "corps" ? "" : f(s.kg) + " × ") + s.r;
const ios = /iPhone|iPad/.test(navigator.userAgent), installee = window.top !== window || matchMedia("(display-mode: standalone)").matches || navigator.standalone;

// ---- Accueil ----
function vBienvenue() {
  if (ios && !installee && !U.navig) return `<div class="hero">${disque()}<h1>Installe l'appli d'abord</h1><p>Tes données restent dans l'appli installée, pas dans Safari.</p></div><div class="card" style="margin-top:16px"><ol class="cue"><li>Touche le bouton Partager de Safari</li><li>Choisis « Sur l'écran d'accueil »</li><li>Ouvre « Ma séance » depuis son icône</li></ol></div><div class="pad"><button class="wide ghost" data-a="navig">Continuer dans Safari quand même</button></div>`;
  return `<div class="hero">${disque()}<h1>Ma séance</h1><p>Ton poids sert à suivre ta progression. Tu peux le laisser vide.</p></div><div class="card" style="margin-top:16px"><label class="row"><span>Poids actuel (kg)</span><input class="nb" id="b-p" inputmode="decimal"></label><label class="row" style="margin-top:12px"><span>Poids visé (kg)</span><input class="nb" id="b-o" inputmode="decimal"></label></div><div class="pad"><button class="go wide" data-a="pret">C'est parti</button></div><div class="pad"><button class="wide ghost" data-a="importer">J'ai déjà une sauvegarde</button></div>`;
}
const quand = t => { const d = new Date(t), k = L.cle(d); return (k == auj() ? "" : court(k) + " à ") + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); };
function vJour() {
  const pl = S.plan[S.prog], dj = L.date(U.date).getDay(), k = pl[dj], s = S.ses[k], lun = L.lundi(L.date(U.date)), fait = S.hist.filter(x => x.date == U.date && x.k != "mini"), r = S.run;
  let d = 1; while (d < 8 && !pl[(dj + d) % 7]) d++; const pr = pl[(dj + d) % 7];
  const bas = r ? `<button class="wide" data-a="reprendre">Reprendre ${h(r.n || S.ses[r.k]?.n)}</button>` : s ? `<button class="wide" data-a="start" data-k="${k}">${fait.length ? "Refaire" : "Commencer"} · environ ${L.duree(S, s.x)} min</button>` : pr ? `<button class="wide" data-a="start" data-k="${pr}">Faire ${h(S.ses[pr].n)} maintenant</button>` : "";
  const vieux = S.hist.length > 2 && (!S.sauve || Date.now() - S.sauve > 14 * 864e5);
  return `<div class="accueil"><div class="hero ${s ? "" : "off"}">${disque(!s)}<button class="gear" data-a="tab" data-k="regl" aria-label="Réglages">${ic("regl")}</button><p class="date">${nomJour(U.date)}</p>
  ${s ? `<h1>${h(s.n)}</h1><p>${fait.length ? `Faite, ${fait.at(-1).min} min` : h(s.d)}</p>` : `<h1>Repos</h1><p>Marche tes ${S.buts.pas.toLocaleString("fr-FR")} pas.${pr ? `<br>Prochaine séance : ${J[(dj + d) % 7].toLowerCase()}.` : ""}</p>`}${bas}${!r && U.date == auj() ? `<button class="wide court" data-a="mini">Peu de temps ?</button>` : ""}</div>
  <div class="week">${SEM.map((j, i) => { const kd = plus(lun, i), ok = S.hist.some(x => x.date == kd && x.k != "mini"); return `<button data-a="jour" data-k="${kd}" aria-pressed="${kd == U.date}" class="${ok ? "fait" : ""}" aria-label="${J[j]}${ok ? ", séance faite" : ""}"><b>${J[j].slice(0, 3)}</b>${ok ? "Fait" : pl[j] ? h(S.ses[pl[j]].court) : "Repos"}</button>`; }).join("")}</div>
  ${vieux ? `<div class="card" style="margin-top:14px"><div class="row"><span>Pense à sauvegarder tes données.</span><button data-a="exporter">Sauvegarder</button></div></div>` : ""}</div>`;
}
const ecart = (p, b) => !b ? "Choisis ton poids visé" : !p ? `Objectif ${f(b)} kg` : Math.abs(p - b) < .05 ? "Objectif atteint" : `Objectif ${f(b)} kg, encore ${f(Math.abs(p - b))} kg`;

// ---- Séance en cours ----
const cr = (id, v) => S.regl[id]?.crans?.[v] ?? E(id).v[v][1];
const paire = R => { const p = SUPERSETS[R.k]; if (!p) return null; const id = R.x[R.i].id, a = p.indexOf(id); if (a < 0) return null; const j = R.i + (a ? -1 : 1); return R.x[j]?.id == p[1 - a] ? { a, j } : null; };
function vRun() {
  const R = S.run, o = R.x[R.i], e = E(o.id), car = e.t == "cardio", s = o.sets[o.cur], top = L.seuil(e), fin = R.i == R.x.length - 1, I = o.info, v = e.v?.[o.v], p = paire(R), n = S.regl[o.id]?.note || "";
  const img = v ? poulie(cr(o.id, o.v), v[2], v[3], v[4]) : e.t == "machine" ? pile(e, s.kg) : e.t == "halteres" ? haltere(s.kg) : o.id == "hiit" ? intervalles(e.o[o.o][0]) : "";
  const choix = car ? e.o.map((x, j) => [x[0], j]).sort((a, b) => a[0] - b[0]).map(([m, j]) => `<button data-a="opt" data-j="${j}" aria-pressed="${j == o.o}">${m} min</button>`).join("") : v ? e.v.map((x, j) => `<button data-a="var" data-j="${j}" aria-pressed="${j == o.v}">${x[0]}</button>`).join("") : (e.s || []).map(x => `<span>${x}</span>`).join("");
  const conseil = { monte: `${top} reps partout la dernière fois : ${e.assist ? "l'aide baisse" : "la charge monte"} d'un cran.`, garde: e.t == "corps" ? `Vise ${top} reps, puis durcis le mouvement.` : `Vise 8 à ${top} reps. À ${top} partout, ${e.assist ? "l'aide baissera" : "tu monteras"} d'un cran.`, neuf: "Première fois ici : je pars des charges de tes notes.", chercher: "Première fois : trouve une charge dure mais propre." }[I.type];
  return `<div id="rest"></div><div class="head"><div class="row"><small>${h(R.n || S.ses[R.k]?.n)} · ${R.i + 1} sur ${R.x.length}</small><button class="ghost" data-a="quitter">Quitter</button></div><h1 style="font-size:28px">${h(e.n)}</h1><div class="dots">${R.x.map((x, j) => `<i class="${L.fini(S, x) ? "d" : j == R.i ? "c" : ""}"></i>`).join("")}</div></div>
  ${img || choix ? `<div class="scene">${img}${choix ? `<div class="chips">${choix}</div>` : ""}${v ? `<div class="mini"><span>Cran de la poulie</span><button data-a="cran" data-j="-1" aria-label="Descendre la poulie">−</button><b>${cr(o.id, o.v)}</b><button data-a="cran" data-j="1" aria-label="Monter la poulie">+</button></div>` : ""}${car ? `<p><b>${e.o[o.o][0]} min</b> · ${e.o[o.o][1]}</p>` : ""}</div>` : ""}
  ${car ? `<div class="pad"><button class="${o.done ? "" : "go "}wide" data-a="car">${o.done ? "Fait. Annuler ?" : "Marquer comme fait"}</button></div>` : `
  <div class="card" style="padding:12px">${e.t == "corps" ? "" : `<div class="step"><button data-a="kg" data-j="-1" aria-label="Moins de kilos">−</button><div><input id="kg" inputmode="decimal" aria-label="Kilos" placeholder="–" value="${s.kg == null ? "" : f(s.kg)}"> kg${e.assist ? " d'aide" : ""}</div><button data-a="kg" data-j="1" aria-label="Plus de kilos">+</button></div>`}
  <div class="step"><button data-a="rep" data-j="-1" aria-label="Une rep de moins">−</button><div><span class="big">${s.r}</span> reps</div><button data-a="rep" data-j="1" aria-label="Une rep de plus">+</button></div>
  <button class="go wide" data-a="ok">${s.ok ? "Corriger" : "Valider"} la série ${o.cur + 1}</button><p style="margin:10px 4px 0"><small>${p ? `En superset avec ${h(E(R.x[p.j].id).n)} : enchaîne sans repos. ` : ""}${conseil}${I.avant ? `<br>Dernière fois : ${I.avant.map(x => serie(e, x)).join(", ")}` : ""}</small></p></div>
  <div class="sets">${o.sets.map((x, j) => `<button class="${x.ok ? "ok" : ""}" data-a="set" data-j="${j}" aria-pressed="${j == o.cur}"><span>Série ${j + 1}</span><span>${e.t == "corps" ? "" : f(x.kg) + " kg × "}${x.r} reps</span><small>${x.ok ? "Faite" : ""}</small></button>`).join("")}</div>
  <div class="duo" style="margin-top:6px"><button class="ghost" data-a="moins" ${o.sets.length > 1 && !o.sets.at(-1).ok ? "" : "disabled"}>Retirer une série</button><button class="ghost" data-a="plus">Ajouter une série</button></div>`}
  <div class="duo"><button data-a="aller" data-j="-1" ${R.i ? "" : "disabled"}>Précédent</button><button class="${L.fini(S, o) ? "go" : ""}" data-a="${fin ? "finir" : "aller"}" data-j="1">${fin ? "Terminer" : "Suivant"}</button></div>
  <h2>Exécution</h2><div class="card"><ul class="cue">${e.c.map(c => `<li>${h(c)}</li>`).join("")}</ul><label class="lab"><small>Ma note</small><textarea id="note" placeholder="Réglages, sensations, siège…">${h(n)}</textarea></label></div>
  <div class="pad"><button class="wide" data-a="swap">Machine prise ? Remplacer</button></div>`;
}
function vBilan() {
  const b = U.bilan, av = S.hist.filter(x => x.id < b.id), rec = b.x.filter(x => { if (!x.sets || E(x.id).t == "corps") return false; const c = L.courbe({ ...S, hist: av }, x.id), a = E(x.id).assist, m = Math[a ? "min" : "max"](...x.sets.map(s => s.kg)); return c.length && (a ? m < Math.min(...c.map(p => p.y)) : m > Math.max(...c.map(p => p.y))); });
  return `<div class="hero">${disque()}<p>${h(b.n)}</p><h1>Séance enregistrée</h1><p>${b.min} min</p></div><h2>Bilan</h2><div class="card list">${b.x.some(x => x.sets) ? `<div class="row"><span>Séries validées</span><b>${b.x.reduce((a, x) => a + (x.sets?.length || 0), 0)}</b></div><div class="row"><span>Volume soulevé</span><b>${Math.round(L.volume(S, b)).toLocaleString("fr-FR")} kg</b></div>` : ""}${b.x.filter(x => !x.sets).map(x => `<div class="row"><span>${h(E(x.id).n)}</span><b>${x.min} min</b></div>`).join("")}${rec.map(x => `<div class="row"><span>Record : ${h(E(x.id).n)}</span><b>${f(Math[E(x.id).assist ? "min" : "max"](...x.sets.map(s => s.kg)))} kg</b></div>`).join("")}</div><div class="pad"><button class="go wide" data-a="fermer">Retour à l'accueil</button></div>`;
}
// ---- Programme ----
function vProg() {
  const pl = S.plan[S.prog], ks = PROGRAMMES[S.prog];
  return `<div class="head"><h1>Programme</h1></div><div class="seg">${seg([["fb", "2-3 séances<br><small>Full body</small>"], ["pp", "4-5 séances<br><small>Push / Pull</small>"]], S.prog, "prog")}</div>
  <details class="card"><summary><h3>Ma semaine</h3></summary>${SEM.map(j => `<label class="row" style="margin-top:8px"><span>${J[j]}</span><select style="flex:1.4" data-plan="${j}"><option value="">Repos</option>${ks.map(k => `<option value="${k}" ${pl[j] == k ? "selected" : ""}>${h(S.ses[k].n)}</option>`).join("")}</select></label>`).join("")}</details>
  ${ks.map(k => { const s = S.ses[k], ed = U.edit == k; return `<div class="card"><div class="row"><div><h3>${h(s.n)}</h3><small>${SEM.filter(j => pl[j] == k).map(j => J[j]).join(", ") || "Pas dans la semaine"} · ${L.duree(S, s.x)} min</small></div><button class="ghost" data-a="edit" data-k="${k}">${ed ? "Fini" : "Modifier"}</button></div><div class="list" style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px">${s.x.map((i, j) => { const e = E(i), p = L.element(S, i); return `<div class="row"><span>${h(e.n)}<br><small>${e.t == "cardio" ? e.o[p.o][0] + " min" : `${p.sets.length} × 8-${L.seuil(e)}${e.t == "corps" ? "" : p.sets[0].kg == null ? " · charge à trouver" : " · " + [...new Set(p.sets.map(x => x.kg))].map(f).join(" / ") + " kg"}`}</small></span>${ed ? `<span class="edit"><button data-a="haut" data-k="${k}" data-j="${j}" aria-label="Monter ${h(e.n)}" ${j ? "" : "disabled"}>↑</button><button data-a="oter" data-k="${k}" data-j="${j}" aria-label="Retirer ${h(e.n)}" ${s.x.length > 1 ? "" : "disabled"}>×</button></span>` : ""}</div>`; }).join("")}</div>${ed ? `<button class="wide" style="margin-top:14px" data-a="ajouter" data-k="${k}">Ajouter un exercice</button>` : ""}</div>`; }).join("")}`;
}
// ---- Nutrition ----
const plat = r => { let a = 0; const t = Object.values(r.i).reduce((x, y) => x + y, 0); return `<div class="plat" aria-hidden="true" style="background:conic-gradient(${Object.entries(r.i).map(([i, g]) => { const d = a; a += g / t * 100; return `${ING[i][5]} ${d}% ${a}%`; }).join(",")})"></div>`; };
const VIANDE = ["poulet", "cuisse", "dinde", "boeuf", "saumon", "cabillaud", "crevette", "thon", "sardine"], FILTRES = { tout: ["Toutes", () => 1], favr: ["Favoris", r => S.favr.includes(r.id)], budget: ["Moins de 3 $", r => Math.round(L.prix(r) * 10) < 30], matin: ["Matin et collation", r => r.m == "collation"], vite: ["12 min ou moins", r => r.min <= 12], vege: ["Végétarien", r => !VIANDE.some(v => v in r.i)], prot: ["40 g de protéines", r => L.macros(r).p >= 40] };
const kc = n => n.toLocaleString("fr-FR") + " kcal";
const signe = n => (n < 0 ? "− " : "+ ") + kc(Math.abs(n));
const liste2 = m => m.length > 1 ? m.slice(0, -1).join(", ") + " et " + m.at(-1) : m[0];
function calcul() {
  const c = L.budget(S, U.date).calcul; if (!c) { const m = L.manque(S, U.date), p = m.length == 1 && m[0] == "ton poids"; return `<div class="row" style="margin-top:12px"><small>Pour que tes pas comptent dans tes calories, il manque ${liste2(m)}.</small><button data-a="${p ? "tab" : "voir-cal"}" ${p ? 'data-k="stat"' : ""}>Compléter</button></div>`; }
  const li = (t, n) => `<div class="row"><span>${t}</span><b>${n}</b></div>`;
  return `<div class="calc">${li("Repos et vie courante", kc(c.base))}${li("Marche", "+ " + kc(c.marche))}${c.seance ? li("Séance", "+ " + kc(c.seance)) : ""}${c.ajuste ? li("Ajusté à ton poids réel", signe(c.ajuste)) : ""}${c.moins ? li(c.moins > 0 ? "Déficit" : "Surplus", signe(-c.moins)) : ""}${li("À manger", kc(L.budget(S, U.date).k))}</div>${U.date == auj() && L.prevu(S, U.date) ? `<p style="margin-top:8px"><small>Avec tes ${S.buts.pas.toLocaleString("fr-FR")} pas : ${kc(L.prevu(S, U.date))}</small></p>` : ""}${c.plancher ? `<small>Limité à ce que ton corps dépense au repos.</small>` : ""}`;
}
function cDepense() {
  const D = lire(U.date), e = sante.lire(), but = S.buts.pas.toLocaleString("fr-FR");
  return `<div class="card"><div class="row"><h3>Pas</h3>${e.cle ? `<b>${D.pas == null ? "–" : D.pas.toLocaleString("fr-FR")} <small>/ ${but}</small></b>` : `<button data-a="voir-sante">Automatiser</button><input class="nb" style="width:92px" id="pas" inputmode="numeric" placeholder="0" aria-label="Nombre de pas, objectif ${but}" value="${D.pas ?? ""}">`}</div><div style="margin-top:10px" id="pas-b">${barre(D.pas || 0, S.buts.pas)}</div><div id="calc">${calcul()}</div>${!e.cle ? "" : e.souci || !e.recu ? `<div class="row" style="margin-top:12px"><small>${h(e.souci || "Rien reçu de Santé pour l'instant.")}</small><button data-a="voir-sante">Voir</button></div>` : Date.now() - new Date(e.recu) > 864e5 ? `<p><small>Dernier envoi : ${quand(e.recu)}</small></p>` : ""}</div>`;
}
const cJauge = () => { const t = L.total(lire(U.date).repas || []), b = L.budget(S, U.date); return `${jauge(t.k, b.k)}<div class="macro">${[["Protéines", t.p, b.p], ["Glucides", t.g, b.g], ["Lipides", t.l, b.l]].map(m => `<div><small>${m[0]}</small>${barre(m[1], m[2])}<b>${m[1]} / ${m[2]} g</b></div>`).join("")}</div>`; };
const recents = l => l.length ? `<div class="recents" role="group" aria-label="Repas récents">${l.map(r => `<button data-a="encore" data-k="${h(r.n)}" aria-label="Ajouter ${h(r.n)}, ${r.k} kcal"><b>${h(r.n)}</b><small>+ ${r.k} kcal</small></button>`).join("")}</div>` : "";
const dollars = n => "≈ " + (Math.round(n * 10) / 10).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $";
function vRecettes(reste) {
  const tout = L.suggestions(reste, U.date, ["Petit-déjeuner", "Collation"].includes(moment())).filter(FILTRES[U.filtre][1]), l = U.plus ? tout : tout.slice(0, 8);
  if (!l.length) return `<p class="dim">${U.filtre == "favr" ? "Touche le cœur d'une recette pour la retrouver ici." : "Aucune recette ici."}</p>`;
  return l.map((r, i) => { const m = L.macros(r), sep = m.k > reste && !(i && L.macros(l[i - 1]).k > reste), on = S.favr.includes(r.id); return `${sep ? `<p class="dim" style="margin:14px 0 8px">Au-dessus de ce qu'il te reste aujourd'hui</p>` : ""}<div class="rec"><button data-a="recette" data-k="${r.id}">${plat(r)}<span><b>${r.n}</b><small>${m.k} kcal · ${m.p} g de protéines<br>${r.min} min · ${dollars(L.prix(r))}</small></span></button><button class="coeur" data-a="coeur" data-k="${r.id}" aria-pressed="${on}" aria-label="${r.n} en favori">${ic("coeur")}</button></div>`; }).join("") + (tout.length > l.length ? `<button class="wide" data-a="plus-rec">Voir les ${tout.length - l.length} autres</button>` : "");
}
function vNutri() {
  const l = lire(U.date).repas || [], reste = L.budget(S, U.date).k - L.total(l).k;
  return `<div class="head"><h1>Nutrition</h1></div>${dateNav()}<div class="card" id="jauge">${cJauge()}</div>${cDepense()}
  <div class="duo"><button class="go" data-a="scan">Scanner un plat</button><button class="go" data-a="code">Code-barres</button><button data-a="repas">Ajouter à la main</button></div>${recents(L.recents(S, U.date, moment()).slice(0, 6))}
  ${l.length ? `<div class="card list">${l.map((r, j) => `<div class="row"><div><h3>${h(r.n)}</h3><small>${h(r.m)} · ${r.k} kcal · ${r.p} g de protéines</small></div><button data-a="x-repas" data-j="${j}" aria-label="Retirer ${h(r.n)}">×</button></div>`).join("")}</div>` : ""}
  <h2>Recettes faciles</h2><div class="pad chips">${Object.entries(FILTRES).map(([k, x]) => `<button data-a="filtre" data-k="${k}" aria-pressed="${k == U.filtre}">${x[0]}</button>`).join("")}</div>
  <div class="pad">${vRecettes(reste)}</div><p class="note">Par portion, à partir de moyennes par ingrédient. Prix estimés pour New York, sans compter sel, épices, ail et citron.</p>`;
}
const MOM = ["Petit-déjeuner", "Déjeuner", "Collation", "Dîner"], moment = () => { const x = new Date().getHours(); return MOM[x < 11 ? 0 : x < 15 ? 1 : x < 18 ? 2 : 3]; };
const momSel = (v = moment()) => `<label class="lab"><small>Moment</small><select id="mom">${MOM.map(m => `<option ${m == v ? "selected" : ""}>${m}</option>`).join("")}</select></label>`;
// ---- Progrès ----
const dateLongue = k => L.date(k).toLocaleDateString("fr-FR", { day: "numeric", month: "long", ...(k.slice(0, 4) != auj().slice(0, 4) && { year: "numeric" }) });
function programme() {
  const m = L.manque(S, auj()); if (m.length) return m.length == 1 && m[0] == "ton poids" ? `<small>Note ton poids pour calculer tes calories.</small>` : `<div class="row"><small>Pour adapter tes calories à cet objectif, il manque ${liste2(m)}.</small><button data-a="voir-cal">Compléter</button></div>`;
  const g = L.programme(S, auj()), t = { manuel: "Déficit et macros réglés à la main, dans les réglages.", sans: "Sans poids visé, tes calories restent en maintien.", bas: `Cet objectif est trop bas pour ta taille : vise ${g.mini} kg ou plus. En attendant, tes calories restent en maintien.`, atteint: "Objectif atteint : tes calories passent en maintien. Change ton poids visé pour continuer." }[g.etat] || `Environ ${f(Math.round(g.sem * 10) / 10)} kg par semaine, avec ${kc(Math.abs(g.moins))} de ${g.moins > 0 ? "déficit" : "surplus"} par jour. ${f(S.buts.poids)} kg vers le ${dateLongue(g.fin)}.`;
  return `<p>${t}</p>${L.ajustement(S, auj()) == null ? `<p><small>Après 2 semaines de repas notés et de pesées régulières, le calcul se corrige chaque lundi selon ton poids réel.</small></p>` : ""}`;
}
function vStat() {
  const lun = L.lundi(new Date()), sem = S.hist.filter(x => x.date >= lun), G = {};
  for (const x of sem) for (const y of x.x) if (y.sets) G[E(y.id).g] = (G[E(y.id).g] || 0) + y.sets.length;
  const ids = Object.keys(L.tous(S)).filter(i => E(i).t != "corps" && L.courbe(S, i).length); if (!ids.includes(U.pick)) U.pick = ids[0];
  const c = U.pick ? L.courbe(S, U.pick) : [], p = L.poids(S), a = U.pick && E(U.pick).assist, max = Math.max(1, ...Object.values(G));
  const graphe = (id, l) => `<svg id="${id}" height="190" style="width:100%;touch-action:pan-y" role="img" aria-label="Courbe, les chiffres sont dessous"></svg><details><summary><span class="dim">Voir les chiffres</span></summary><table>${l.slice().reverse().map(x => `<tr><td>${court(x.d)}</td><td>${f(x.y)} kg</td></tr>`).join("")}</table></details>`;
  return `<div class="head"><h1>Progrès</h1></div>${sem.length ? `<h2>Séries par muscle cette semaine</h2><div class="card" style="padding-top:4px">${Object.entries(G).sort((x, y) => y[1] - x[1]).map(([g, n]) => `<div class="row" style="margin-top:12px"><span style="flex:none;width:76px">${h(g)}</span><div style="flex:1">${barre(n, max)}</div><b style="font-size:15px;width:64px;text-align:end">${n} série${n > 1 ? "s" : ""}</b></div>`).join("")}</div>` : ""}
  <h2>${a ? "Ton aide la plus basse" : "Ta charge la plus lourde"}</h2><div class="card">${c.length ? `<select id="pick" aria-label="Exercice">${ids.map(i => `<option value="${i}" ${i == U.pick ? "selected" : ""}>${h(E(i).n)}</option>`).join("")}</select><p style="margin:16px 0 4px"><span class="big" style="font-size:34px">${f(c.at(-1).y)} kg</span> <small id="c1-t">${c.length > 1 ? `${c.at(-1).y >= c[0].y ? "+" : "−"}${f(Math.abs(c.at(-1).y - c[0].y))} kg depuis le ${court(c[0].d)}` : "Première séance"}</small></p>${c.length > 1 ? graphe("c1", c) : ""}` : "Ta courbe commence à ta première séance."}</div>
  <h2>Poids</h2><div class="card"><small id="c2-t">${ecart(p.at(-1)?.y, S.buts.poids)}</small><div class="step" style="margin:12px 0"><button data-a="po" data-j="-1" aria-label="Moins 0,1 kg">−</button><div><input id="poids" inputmode="decimal" aria-label="Poids du jour en kg" placeholder="–" value="${p.length ? f(p.at(-1).y) : ""}"> kg</div><button data-a="po" data-j="1" aria-label="Plus 0,1 kg">+</button></div>${p.length > 1 ? graphe("c2", p) : `<small>Ta courbe commence à la deuxième pesée.</small>`}</div>
  <div class="card"><label class="row"><span>Poids visé (kg)</span><input class="nb" inputmode="decimal" data-but="poids" value="${S.buts.poids == null ? "" : f(S.buts.poids)}"></label><label class="row" style="margin-top:8px"><span>Rythme</span><select style="width:170px;flex:none" data-profil="rythme">${[["doux", "Doux"], ["regulier", "Régulier"], ["rapide", "Rapide"], ["manuel", "Réglé à la main"]].map(([k, t]) => `<option value="${k}" ${S.profil.rythme == k ? "selected" : ""}>${t}</option>`).join("")}</select></label><div id="prog-t" style="margin-top:14px">${programme()}</div></div>
  <h2>Historique</h2><div class="pad" style="margin-inline:0">${S.hist.length ? S.hist.slice(-40).reverse().map(x => `<details class="card"><summary><span><h3>${h(x.n)}</h3><small>${court(x.date)} · ${x.min} min</small></span></summary>${x.x.map(y => `<p style="margin-top:8px">${h(E(y.id).n)}<br><small>${y.sets ? y.sets.map(s => serie(E(y.id), s)).join(", ") : y.min + " min"}</small></p>`).join("")}<button class="ghost" style="margin-top:8px" data-a="x-hist" data-k="${x.id}">Supprimer cette séance</button></details>`).join("") : `<div class="card">Aucune séance pour l'instant.</div>`}</div>`;
}
const copie = (t, k) => `<button data-a="copier" data-k="${k}">${t}</button>`;
function rSante() {
  const e = sante.lire(); if (!e.cle) return `<div class="card"><p>Un raccourci iPhone peut lire Santé et envoyer tes pas à l'appli, par ton dépôt GitHub privé.</p><button class="go wide" style="margin-top:14px" data-a="sante">Connecter</button></div>`;
  return `<div class="card"><p>${e.souci ? h(e.souci) : e.recu ? `Dernier envoi : ${quand(e.recu)}` : "Connecté. En attente du raccourci."}</p>${e.recu ? `<small>Reçu : ${e.pas ? `pas sur ${e.pas} jour${e.pas > 1 ? "s" : ""}` : "aucun pas"}.</small>` : ""}${e.recu && !e.pas ? `<p><small>Dans Health, touche ta photo, Apps, Shortcuts, et active Steps. L'iPhone doit aussi être déverrouillé quand le raccourci tourne.</small></p>` : ""}${e.illisible ? `<p><small>Ligne non comprise : ${h(e.illisible)}</small></p>` : ""}<div class="duo" style="margin:14px 0 0"><button data-a="relever">Actualiser</button><button class="ghost" data-a="x-sante">Déconnecter</button></div></div>
  <details class="card" ${e.recu ? "" : "open"}><summary><h3>Créer le raccourci</h3></summary><ol class="cue etapes">
  <li>App <b>Shortcuts</b> (Raccourcis) : touche +, puis renomme-le <b>Ma Santé</b></li>
  <li>Cherche et ajoute <b>Find Health Samples</b>. Type : <b>Steps</b>. Add Filter : Start Date, is in the last, 7, days. Group By : <b>Day</b>. Désactive Fill Missing</li>
  <li>Ajoute <b>Text</b> et colle le modèle. ${copie("Copier le modèle", "modele")}</li>
  <li>Dans ce texte, remplace chaque ligne entre crochets par sa variable. Efface-la, touche « Select Variable », puis <b>Health Samples</b>. Touche la bulle bleue et choisis Start Date ou Value<code>PAS<br>[Start Date]<br>=<br>[Value]</code></li>
  <li>Ajoute <b>Get Contents of URL</b> et colle l'adresse. ${copie("Copier l'adresse", "url")}</li>
  <li>Touche la flèche de cette action. Method : <b>PATCH</b></li>
  <li>Headers, Add new header. Key : <b>Authorization</b>. Value : colle ta clé. ${copie("Copier la clé", "cle")}</li>
  <li>Request Body : JSON. Add new field, Text. Key : <b>body</b>. Value : la variable <b>Text</b></li>
  <li>Lance-le avec ▶, accepte les autorisations (Steps doit être activé), puis reviens ici et touche Actualiser</li>
  <li>Onglet <b>Automation</b> : touche +, puis <b>App</b>. Choisis une appli que tu ouvres tous les jours, « Is Opened », « Run Immediately », puis Ma Santé</li></ol><p style="margin-top:12px"><small>Les noms changent un peu selon la version d'iOS. La valeur copiée contient ta clé : ne partage pas ce raccourci.</small></p></details>`;
}
const texteCal = () => { const b = L.budget(S, auj()); return b.calcul ? `Aujourd'hui : ${kc(b.k)} à manger. Le total monte avec tes pas et tes séances. Ton poids visé et ton rythme sont dans Progrès.` : `Il manque ${L.manque(S, auj()).join(", ")}. En attendant, l'objectif de calories reste fixe.`; };
function vRegl() {
  const auto = !L.manque(S, auj()).length, P = S.profil, main = P.rythme == "manuel", pr = (k, t) => `<label class="row"><span>${t}</span><input class="nb" inputmode="numeric" data-profil="${k}" value="${P[k] ?? ""}"></label>`;
  const c = (k, t) => `<label class="row"><span>${t}</span><input class="nb" inputmode="decimal" data-but="${k}" value="${S.buts[k] == null ? "" : f(S.buts[k])}"></label>`;
  return `<div class="head"><div class="row"><h1>Réglages</h1><button data-a="tab" data-k="jour">Fermer</button></div></div><h2>Objectifs</h2><div class="card list">${c("pas", "Pas par jour")}${auto ? "" : c("kcal", "Calories")}${auto && !main ? "" : c("p", "Protéines (g)")}${auto ? "" : c("g", "Glucides (g)")}${auto && !main ? "" : c("l", "Lipides (g)")}${c("repos", "Repos entre séries (s)")}</div>
  <h2 id="r-cal">Calcul des calories</h2><div class="card list"><label class="row"><span>Sexe</span><select style="width:112px" data-profil="sexe"><option value="">–</option><option value="h" ${P.sexe == "h" ? "selected" : ""}>Homme</option><option value="f" ${P.sexe == "f" ? "selected" : ""}>Femme</option></select></label>${pr("cm", "Taille (cm)")}${pr("ne", "Année de naissance")}${main ? pr("moins", "Déficit par jour (kcal)") : ""}<small id="r-cal-t" style="display:block">${texteCal()}</small></div>
  <h2>Scan des plats</h2><div class="card"><div class="row"><span>${scan.lireCle() ? "Clé enregistrée sur ce téléphone" : "Aucune clé pour l'instant"}</span>${scan.lireCle() ? `<button data-a="x-cle">Retirer</button>` : `<button data-a="cle">Ajouter</button>`}</div></div>
  <h2>Sauvegarde</h2><div class="card"><p>Tes séances et tes repas sont seulement sur ce téléphone. Garde une copie dans Fichiers ou iCloud.</p><p><small>${S.sauve ? "Dernière copie : " + court(L.cle(new Date(S.sauve))) : "Aucune copie pour l'instant."}</small></p><div class="duo" style="margin:14px 0 0"><button class="go" data-a="exporter">Sauvegarder</button><button data-a="importer">Restaurer</button></div></div>
  <h2 id="r-sante">Pas</h2>${rSante()}`;
}
// ---- Affichage ----
function show(haut) {
  app.innerHTML = !S.pret ? vBienvenue() : U.bilan ? vBilan() : S.run && U.enSeance ? vRun() : ({ jour: vJour, prog: vProg, nutri: vNutri, stat: vStat, regl: vRegl }[U.tab])();
  $("tabs").innerHTML = [["jour", "Séance"], ["prog", "Programme"], ["nutri", "Nutrition"], ["stat", "Progrès"]].map(t => `<button data-a="tab" data-k="${t[0]}" ${t[0] == U.tab ? 'aria-current="page"' : ""}>${ic(t[0])}${t[1]}</button>`).join("");
  document.querySelector("nav").hidden = !S.pret || !!U.bilan || !!(S.run && U.enSeance); if (haut) scrollTo(0, 0); courbes(); tic(); ecran();
}
function courbes() { for (const [i, l] of [["c1", U.pick ? L.courbe(S, U.pick) : []], ["c2", L.poids(S)]]) if ($(i) && l.length) tracer($(i), l.slice(-20), p => $(i + "-t").textContent = `${court(p.d)} : ${f(p.y)} kg`); }
let son, verrou; const bip = () => { navigator.vibrate?.(300); if (!son) return; for (const d of [0, .25, .5]) { const o = son.createOscillator(), g = son.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.3, son.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, son.currentTime + d + .18); o.connect(g).connect(son.destination); o.start(son.currentTime + d); o.stop(son.currentTime + d + .2); } };
function tic() {
  const r = $("rest"), R = S.run; if (!R?.repos) { if (r?.innerHTML) r.innerHTML = r.className = ""; return; } const l = Math.ceil((R.repos - Date.now()) / 1000);
  if (l <= 0) { if (l > -3) bip(); R.repos = 0; garder(); if (r) r.innerHTML = r.className = ""; return; } if (!r) return;
  if (!r.innerHTML) { r.className = "rest"; r.innerHTML = `<span>Repos</span><span class="big" id="left"></span><button data-a="30s">+30 s</button><button data-a="passer">Passer</button>`; }
  $("left").textContent = Math.floor(l / 60) + ":" + String(l % 60).padStart(2, "0");
}
// Écran allumé pendant la séance, si le téléphone le permet.
async function ecran() { const on = S.run && U.enSeance && document.visibilityState == "visible"; try { if (on && (!verrou || verrou.released)) verrou = await navigator.wakeLock?.request("screen"); else if (!on && verrou) { await verrou.release(); verrou = null; } } catch { verrou = null; } }
const ouvrir = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }, fin = `<button class="opt ghost" data-a="x">Annuler</button>`;
const liste = (titre, ids, act, neuf) => ouvrir(`<h3>${h(titre)}</h3>${neuf ? `<button class="opt go" data-a="creer">Créer un exercice</button>` : ""}${ids.map(i => `<button class="opt" data-a="${act}" data-k="${i}">${h(E(i).n)}<br><small>${h(E(i).g)}</small></button>`).join("") || `<p style="margin:12px 0">Aucun autre exercice pour ce muscle.</p>`}${fin}`);
const demander = (titre, texte, oui, act, k = "") => ouvrir(`<h3>${h(titre)}</h3><p style="margin:10px 0">${h(texte)}</p><button class="opt go" data-a="${act}" data-k="${h(k)}">${h(oui)}</button>${fin}`);
function fRecette() { const r = T.r, m = L.macros(r), q = T.q, x = v => Math.round(v * q); ouvrir(`<h3>${r.n}</h3><small>${r.min} min · ${dollars(L.prix(r) * q)}</small><div class="step" style="margin:14px 0"><button data-a="part" data-j="-1" aria-label="Moins">−</button><div><span class="big">${f(q)}</span> portion${q > 1 ? "s" : ""}</div><button data-a="part" data-j="1" aria-label="Plus">+</button></div><p><b>${x(m.k)} kcal</b> · ${x(m.p)} g protéines · ${x(m.g)} g glucides · ${x(m.l)} g lipides</p><table style="margin:12px 0">${Object.entries(r.i).map(([i, g]) => `<tr><td>${ING[i][0]}<br><small lang="en">${ING[i][7]}</small></td><td>${x(g)} g</td></tr>`).join("")}</table>${r.u && q == 1 ? `<small>Soit ${r.u}.</small>` : ""}<ol class="cue">${r.e.map(e => `<li>${e}</li>`).join("")}</ol>${momSel()}<button class="opt go" data-a="manger">Ajouter à ma journée</button>${fin}`); }
const fSante = (m, v = "") => ouvrir(`<h3>Connecter Santé</h3><p style="margin:10px 0">Il faut une clé GitHub qui n'ouvre que ton dépôt privé Gym.</p><ol class="cue"><li><a href="${h(sante.CLE_GITHUB)}" target="_blank" rel="noopener">Ouvre la page de création</a>, déjà remplie</li><li>À « Repository access », choisis « Only select repositories », puis <b>Gym</b></li><li>Touche « Generate token » et copie la clé</li></ol><label class="lab"><small>Ta clé</small><input class="txt" id="g-c" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" value="${h(v)}"></label>${erreur(m)}<p style="margin-top:12px"><small>Elle reste sur ce téléphone et dans ton raccourci. Elle expire au bout d'un an.</small></p><button class="opt go" data-a="sante-ok">Vérifier et enregistrer</button>${fin}`);
let releve = 0; async function relever(force) {
  if (!sante.lire().cle || !force && Date.now() - releve < 30000) return; releve = Date.now();
  try { const r = await sante.relever(); if (!r) return; const d = L.lireSante(r.texte), pas = Object.keys(d.pas).length; L.noterSante(S, d); garder(); sante.noter({ recu: /^En attente/.test(r.texte) ? null : r.recu, pas, illisible: d.illisible }); if (force) dire(pas ? "Santé est à jour." : "Rien de lisible dans le dernier envoi."); } catch (e) { if (force) dire(e.message); }
  if (!dlg.open && !U.bilan && !(S.run && U.enSeance) && (U.tab == "jour" || force)) show();
}
// Scan : clé, photo, attente, résultat. T garde l'image et le résultat, rien n'est enregistré avant « Ajouter ».
const erreur = m => m ? `<p class="erreur" role="alert">${h(m)}</p>` : "", attente2 = t => `<div class="attend"><i></i></div><p role="status">${t}</p>`;
const fCle = (m, v = "") => ouvrir(`<h3>Activer le scan</h3><p style="margin:10px 0">L'analyse des photos passe par Claude, un service payant à l'usage. Il te faut ta propre clé, une seule fois.</p><ol class="cue"><li>Crée un compte sur <a href="https://platform.claude.com" target="_blank" rel="noopener">platform.claude.com</a> et ajoute un peu de crédit</li><li>Laisse la recharge automatique coupée : tu ne dépasseras pas ce crédit</li><li>Crée une clé API et copie-la</li></ol><label class="lab"><small>Ta clé</small><input class="txt" id="c-c" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…" value="${h(v)}"></label>${erreur(m)}<p style="margin-top:12px"><small>Elle reste sur ce téléphone et n'est pas dans tes sauvegardes. Ne la donne à personne.</small></p><button class="opt go" data-a="cle-ok">Vérifier et enregistrer</button>${fin}`);
const fPhoto = m => ouvrir(`<h3>Scanner un plat</h3><img class="vue" src="${T.image}" alt="Ta photo"><label class="lab"><small>Précision, si tu en as une</small><input class="txt" id="s-p" maxlength="300" placeholder="200 g de riz, une cuillère d'huile…" value="${h(T.precision)}"></label>${erreur(m)}<button class="opt go" data-a="estimer">Estimer</button><button class="opt" data-a="scan">Changer de photo</button>${fin}<small>La photo est envoyée à Anthropic, qui peut la garder 30 jours. L'appli ne la garde pas.</small>`);
const sTotal = () => { const t = L.totalScan(T.r.al); return `<b class="big" style="font-size:26px">${t.k} kcal</b><br>${t.p} g protéines · ${t.g} g glucides · ${t.l} g lipides`; }, sKcal = a => Math.round(a.k * a.q / a.b) + " kcal";
// Même fenêtre pour un plat scanné et un repas composé à la main. memo() garde ce qui est saisi quand elle se redessine.
const memo = () => { if ($("s-n")) { T.r.n = $("s-n").value; T.mom = $("mom").value; T.fav = $("r-f").checked; } };
const fScan = () => ouvrir(`<h3>${T.image ? "Corrige si besoin" : T.r.poids ? "Combien en manges-tu ?" : "Ton repas"}</h3><label class="lab"><small>Nom</small><input class="txt" id="s-n" maxlength="60" placeholder="${h(L.nomRepas(T.r.al))}" value="${h(T.r.n)}"></label><div class="list" style="margin:16px 0">${T.r.al.map((a, j) => `<div class="row"><button class="al" data-a="changer" data-j="${j}">${h(a.n)}<small><span id="s-k${j}">${sKcal(a)}</span>${a.t ? a.t == a.n ? "" : " · " + h(a.t) : a.off ? "" : " · estimé sur la photo"}</small></button><input class="nb" style="width:72px" inputmode="numeric" data-scan="${j}" aria-label="Grammes de ${h(a.n)}" value="${a.q}"><span style="flex:none">g</span><button class="ghost" data-a="x-al" data-j="${j}" aria-label="Retirer ${h(a.n)}" ${T.r.al.length > 1 ? "" : "disabled"}>×</button></div>`).join("")}</div>${T.r.poids?.length && T.r.al[0]?.off ? `<div class="chips" style="margin-bottom:12px">${T.r.poids.map(x => `<button data-a="poids" data-j="${x[1]}" aria-pressed="${T.r.al[0].q == x[1]}">${x[0]} ${x[1]} g</button>`).join("")}</div>` : ""}<button class="wide" style="min-height:44px;font-size:16px;margin-bottom:14px" data-a="changer" data-j="-1">Ajouter un aliment</button><p id="s-t">${sTotal()}</p>${T.r.doute ? `<p style="margin-top:10px"><small>${h(T.r.doute)}</small></p>` : ""}${momSel(T.mom)}<label class="row" style="margin-top:8px"><span>Garder en favori</span><input type="checkbox" id="r-f" ${T.fav ? "checked" : ""}></label><button class="opt go" data-a="scan-ok">Ajouter à ma journée</button>${T.image ? `<button class="opt" data-a="preciser">Préciser et refaire l'analyse</button>` : ""}${fin}<small>Touche un aliment pour le changer.${T.r.al.some(a => a.t) ? " Valeurs : table Ciqual 2025 de l'Anses." : ""}${T.r.al.some(a => a.off) ? ` Produit : <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, base libre (ODbL).` : ""}</small>`);
const resultats = () => { const l = T.base ? aliments.chercher($("al-q").value, T.base, 15) : []; $("al-l").innerHTML = l.map(({ a }) => `<button class="opt" data-a="al-ok" data-k="${T.base.l.findIndex(x => x.a == a)}">${h(a[0])}<br><small>${a[1]} kcal · ${f(a[2])} g de protéines pour 100 g</small></button>`).join("") || ($("al-q").value.trim() ? `<p style="margin-top:12px"><small>Rien trouvé. Essaie un mot plus simple.</small></p>` : ""); };
async function fChoix(j) {
  const t = T, a = t.r.al[j]; t.j = j; ouvrir(`<h3>${a ? "Changer l'aliment" : "Ajouter un aliment"}</h3><input class="txt" style="margin-top:12px" id="al-q" type="search" autocomplete="off" placeholder="riz cuit, poulet grillé…" aria-label="Chercher un aliment" value="${h(a?.n || "")}">${a?.est && a.t ? `<button class="opt" data-a="al-est">Garder l'estimation de la photo<br><small>${Math.round(a.est.k * 100 / a.est.b)} kcal · ${f(Math.round(a.est.p * 1000 / a.est.b) / 10)} g de protéines pour 100 g</small></button>` : ""}<div id="al-l"></div><button class="opt ghost" data-a="${t.r.al.length ? "al-retour" : "x"}">Annuler</button>`);
  if (!a) $("al-q").focus(); try { t.base = await aliments.charger(); } catch { return dire("La table des aliments n'a pas pu se charger."); } if (T == t && $("al-q")) resultats();
}

// Code-barres : caméra, puis produit. Sans caméra, une photo du code ou ses chiffres.
const fCode = (m, v = "", film = true) => ouvrir(`<h3 tabindex="-1" autofocus style="outline:none">Code-barres</h3>${film ? `<div class="viseur"><video id="film" playsinline muted></video><i></i></div><p role="status"><small>Place le code dans le cadre, à une quinzaine de centimètres.</small></p>` : ""}${erreur(m)}<label class="lab"><small>Ou tape ses chiffres</small><input class="txt" id="c-b" inputmode="numeric" autocomplete="off" maxlength="17" value="${h(v)}"></label><button class="opt ${film ? "" : "go"}" data-a="code-ok">Chercher</button><button class="opt" data-a="code-photo">Prendre le code en photo</button>${film ? "" : `<button class="opt" data-a="code">Filmer le code</button>`}${fin}`);
async function filmer() { const t = T; t.stop = new AbortController(); try { const c = await produits.filmer($("film"), t.stop.signal); if (c && T == t) await produit(c); } catch (e) { if (T == t && dlg.open) fCode(e.message, $("c-b")?.value, false); } }
async function produit(c) {
  T?.stop?.abort(); const t = T = { mom: moment(), stop: new AbortController() }; ouvrir(`<h3>Code-barres</h3>${attente2("Recherche du produit…")}${fin}`);
  try { const r = await produits.chercher(c, t.stop.signal), x = r && L.lireProduit(r); if (T != t || t.stop.signal.aborted) return; if (x) { t.r = x; fScan(); } else fCode(r ? "Ce produit est dans la base, mais sans valeurs utilisables. Scanne son tableau nutritionnel avec « Scanner un plat »." : "Ce produit n'est pas dans la base. Scanne son tableau nutritionnel avec « Scanner un plat ».", c, false); } catch (e) { if (T == t && !t.stop.signal.aborted) fCode(e.message, c, false); }
}

async function exporter() {
  const t = JSON.stringify(S), n = `ma-seance-${auj()}.json`, fi = new File([t], n, { type: "application/json" });
  try { if (navigator.canShare?.({ files: [fi] })) await navigator.share({ files: [fi] }); else { const a = document.createElement("a"); a.href = URL.createObjectURL(fi); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); } } catch (e) { if (e.name != "AbortError") dire("La sauvegarde n'est pas partie. Réessaie."); return; }
  S.sauve = Date.now(); garder(); show(); dire("Sauvegarde créée.");
}
function importer() { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { try { T = { imp: L.importer(await i.files[0].text()) }; demander("Restaurer cette sauvegarde ?", `Elle contient ${T.imp.hist.length} séances. Elle remplace tout ce qui est dans l'appli.`, "Restaurer", "imp-ok"); } catch (e) { dire(e.message); } }; i.click(); }
const re = id => S.regl[id] ||= {};
const terminer = () => { const b = L.bilan(S, S.run, new Date(S.run.debut), Date.now()); S.run = null; U.enSeance = false; if (b) { S.hist.push(b); U.bilan = b; } else dire("Aucune série validée : rien n'est enregistré."); };

// Chaque action renvoie : true = nouvel écran, false = ne pas redessiner.
const A = {
  tab(k) { U.tab = k; U.edit = null; if (k == "nutri" && U.date > auj()) U.date = auj(); return true; }, navig() { U.navig = true; return true; },
  pret() { const p = L.nombre($("b-p").value), o = L.nombre($("b-o").value); if (p) jour(auj()).poids = p; S.buts.poids = o || null; S.pret = true; navigator.storage?.persist?.(); return true; },
  jour(k) { U.date = k; }, date(k, j) { U.date = plus(U.date, j); }, prog(k) { S.prog = k; U.edit = null; },
  start(k) { if (!S.ses[k].x.length) return; S.run = L.lancer(S, k, Date.now()); U.enSeance = true; return true; }, reprendre() { U.enSeance = true; return true; },
  mini() { ouvrir(`<h3>Peu de temps ?</h3><p style="margin:6px 0 4px">Environ 30 min sur un muscle, ou du cardio. Ta séance prévue reste à faire.</p><p><small>Déjà fait cette semaine :</small></p><div class="muscles">${L.zones(S, auj()).map(z => `<button data-a="mini-ok" data-k="${z.z}">${z.nom}<br><small>${z.fait} ${z.z == "cardio" ? "min" : z.fait > 1 ? "séries" : "série"}${z.demain ? "<br>Prévu demain" : ""}</small></button>`).join("")}</div>${fin}`); return false; },
  "mini-ok"(k) { dlg.close(); S.run = L.lancerMini(S, k, Date.now()); U.enSeance = true; return true; },
  quitter() { ouvrir(`<h3>Quitter la séance</h3><button class="opt" data-a="pause">Faire une pause<br><small>Tu la reprends depuis l'accueil</small></button><button class="opt" data-a="finir">Terminer et enregistrer</button><button class="opt" data-a="jeter">Abandonner<br><small>Rien ne sera gardé</small></button>${fin}`); return false; },
  pause() { dlg.close(); U.enSeance = false; return true; }, jeter() { dlg.close(); S.run = null; U.enSeance = false; return true; }, finir() { dlg.close(); terminer(); return true; }, fermer() { U.bilan = null; U.date = auj(); return true; },
  po(k, j) { const a = L.poids(S).at(-1)?.y ?? S.buts.poids ?? 70; jour(auj()).poids = Math.max(1, Math.round(a * 10 + j) / 10); },
  // Santé
  "voir-cal"() { U.tab = "regl"; U.edit = null; show(true); $("r-cal").scrollIntoView(); return false; },
  "voir-sante"() { U.tab = "regl"; U.edit = null; show(true); $("r-sante").scrollIntoView(); return false; }, sante() { fSante(); return false; }, relever() { relever(true); return false; }, "x-sante"() { sante.oublier(); dire("Déconnecté. Pense à supprimer la clé sur GitHub."); },
  async "sante-ok"() { const c = $("g-c").value.trim(); if (!c) return $("g-c").focus(), false; const t = T = {}; ouvrir(`<h3>Connecter Santé</h3>${attente2("Vérification de la clé…")}${fin}`); try { await sante.connecter(c); if (T == t) dlg.close(); await relever(); U.tab = "regl"; show(); } catch (e) { if (T == t && dlg.open) fSante(e.message, c); } return false; },
  async copier(k) { try { await navigator.clipboard.writeText(k == "modele" ? sante.MODELE : k == "url" ? sante.FICHE : "Bearer " + sante.lire().cle); dire("Copié."); } catch { dire("La copie a été refusée. Réessaie."); } return false; },
  // séance
  var(k, j, R, o) { o.v = j; re(o.id).v = j; if (!o.sets.some(s => s.ok)) Object.assign(o, L.prepare(S, o.id, j), { cur: 0 }); }, opt(k, j, R, o) { o.o = j; re(o.id).o = j; },
  cran(k, j, R, o) { const c = re(o.id).crans ||= {}; c[o.v] = Math.max(1, Math.min(18, cr(o.id, o.v) + j)); }, set(k, j, R, o) { o.cur = j; },
  kg(k, j, R, o) { poser(o, L.cran(E(o.id), o.sets[o.cur].kg, j)); }, rep(k, j, R, o) { const s = o.sets[o.cur]; s.r = Math.max(1, s.r + j); },
  ok(k, j, R, o) {
    const s = o.sets[o.cur]; if (s.kg == null) return dire("Indique d'abord ta charge."), false; if (s.ok) { s.ok = false; return; }
    try { son ||= new (window.AudioContext || window.webkitAudioContext)(); son.resume(); } catch { }
    s.ok = true; const n = o.sets.findIndex(x => !x.ok); if (n >= 0) o.cur = n;
    const p = paire(R), autre = p && R.x[p.j], reste = autre?.sets.some(x => !x.ok); if (reste) { R.i = p.j; if (p.a == 0) return true; }
    if (S.run.x.some(x => !L.fini(S, x))) R.repos = Date.now() + S.buts.repos * 1000; if (reste) return true;
  },
  plus(k, j, R, o) { const s = o.sets.at(-1); o.sets.push({ kg: s.kg, r: s.r, ok: false }); o.cur = o.sets.length - 1; }, moins(k, j, R, o) { o.sets.pop(); o.cur = Math.min(o.cur, o.sets.length - 1); },
  car(k, j, R, o) { o.done = !o.done; }, aller(k, j, R) { R.i += j; return true; }, "30s"(k, j, R) { R.repos += 30000; }, passer(k, j, R) { R.repos = 0; },
  swap(k, j, R, o) { liste("Remplacer par", Object.keys(L.tous(S)).filter(i => E(i).g == E(o.id).g && !R.x.some(x => x.id == i)), "swap-ok"); return false; }, "swap-ok"(k, j, R) { R.x[R.i] = L.element(S, k); dlg.close(); return true; },
  // programme
  edit(k) { U.edit = U.edit == k ? null : k; }, haut(k, j) { const x = S.ses[k].x; [x[j - 1], x[j]] = [x[j], x[j - 1]]; }, oter(k, j) { S.ses[k].x.splice(j, 1); },
  ajouter(k) { T = { k }; liste("Ajouter à " + S.ses[k].n, Object.keys(L.tous(S)).filter(i => !S.ses[k].x.includes(i)), "aj-ok", true); return false; }, "aj-ok"(k) { S.ses[T.k].x.push(k); dlg.close(); },
  creer() { ouvrir(`<h3>Créer un exercice</h3><label class="lab"><small>Nom</small><input class="txt" id="n-n" maxlength="60"></label><label class="lab"><small>Muscle</small><select id="n-g">${["Pecs", "Dos", "Épaules", "Biceps", "Triceps", "Jambes", "Abdos"].map(g => `<option>${g}</option>`).join("")}</select></label><label class="lab"><small>Matériel</small><select id="n-t"><option value="machine">Machine ou poulie</option><option value="halteres">Haltères</option><option value="corps">Poids du corps</option></select></label><label class="lab"><small>Charge de départ (kg), si tu la connais</small><input class="txt" id="n-k" inputmode="decimal"></label><label class="lab"><small>Consigne</small><input class="txt" id="n-c" maxlength="200"></label><button class="opt go" data-a="creer-ok">Créer et ajouter</button>${fin}`); return false; },
  "creer-ok"() { const n = $("n-n").value.trim(); if (!n) return $("n-n").focus(), false; const t = $("n-t").value, kg = t == "corps" ? 0 : L.nombre($("n-k").value) || null, id = "p" + Date.now(); S.perso[id] = { n, g: $("n-g").value, t, kg: [kg, kg, kg], c: [$("n-c").value.trim() || "Exécution propre, contrôle la descente"] }; S.ses[T.k].x.push(id); dlg.close(); },
  // nutrition
  filtre(k) { U.filtre = k; U.plus = false; }, "plus-rec"() { U.plus = true; }, coeur(k) { S.favr = S.favr.includes(k) ? S.favr.filter(x => x != k) : [...S.favr, k]; }, recette(k) { T = { r: RECETTES.find(r => r.id == k), q: 1 }; fRecette(); return false; }, part(k, j) { T.q = Math.max(.5, Math.min(4, T.q + j / 2)); const m = $("mom").value; fRecette(); $("mom").value = m; return false; },
  manger() { const m = L.macros(T.r), x = v => Math.round(v * T.q); (jour(U.date).repas ||= []).push({ n: T.r.n, m: $("mom").value, k: x(m.k), p: x(m.p), g: x(m.g), l: x(m.l) }); dlg.close(); return true; },
  repas() { ouvrir(`<h3>Ajouter un repas</h3>${S.fav.length ? `<small>Tes favoris</small>${S.fav.map((r, j) => `<div class="row" style="margin-top:8px"><button data-a="fav" data-j="${j}" style="text-align:start">${h(r.n)}<br><small>${r.k} kcal · ${r.p} g de protéines</small></button><button class="ghost" data-a="x-fav" data-j="${j}" aria-label="Oublier ${h(r.n)}">×</button></div>`).join("")}` : ""}${(l => l.length ? `<p style="margin-top:${S.fav.length ? 16 : 0}px"><small>Repas récents</small></p>${l.map(r => `<button class="opt" data-a="encore" data-k="${h(r.n)}">${h(r.n)}<br><small>${r.k} kcal · ${r.p} g de protéines</small></button>`).join("")}` : "")(L.recents(S, U.date, moment()).filter(r => !S.fav.some(x => x.n == r.n)).slice(0, 8))}<button class="opt go" data-a="compo">Composer avec des aliments<br><small style="color:inherit">Riz, poulet, huile… avec leur poids</small></button><p style="margin-top:16px"><b>Ou recopie une étiquette</b></p><label class="lab"><small>Nom</small><input class="txt" id="r-n" maxlength="60"></label>${[["k", "Calories"], ["p", "Protéines (g)"], ["g", "Glucides (g)"], ["l", "Lipides (g)"]].map(x => `<label class="row" style="margin-top:8px"><span>${x[1]}</span><input class="nb" id="r-${x[0]}" inputmode="decimal"></label>`).join("")}${momSel()}<label class="row" style="margin-top:8px"><span>Garder en favori</span><input type="checkbox" id="r-f"></label><button class="opt" data-a="repas-ok">Ajouter</button>${fin}`); return false; },
  "repas-ok"() { const v = i => Math.round(L.nombre($("r-" + i).value) || 0), n = $("r-n").value.trim(), r = { n, k: v("k"), p: v("p"), g: v("g"), l: v("l") }; if (!n) return $("r-n").focus(), false; r.k ||= 4 * r.p + 4 * r.g + 9 * r.l; if (!r.k) return $("r-k").focus(), false; if ($("r-f").checked) S.fav.push(r); (jour(U.date).repas ||= []).push({ ...r, m: $("mom").value }); dlg.close(); },
  encore(k) { const r = L.recents(S, U.date, moment()).find(r => r.n == k); if (!r) return false; const m = dlg.open ? $("mom").value : moment(); (jour(U.date).repas ||= []).push({ ...r, m }); if (dlg.open) dlg.close(); dire(`${r.n} ajouté (${m.toLowerCase()}).`); },
  fav(k, j) { (jour(U.date).repas ||= []).push({ ...S.fav[j], m: $("mom").value }); dlg.close(); }, "x-fav"(k, j) { S.fav.splice(j, 1); garder(); return A.repas(); }, "x-repas"(k, j) { jour(U.date).repas.splice(j, 1); },
  scan() { if (!scan.lireCle()) return fCle(), false; $("photo").value = ""; $("photo").click(); return false; }, cle() { fCle(); return false; }, "x-cle"() { scan.oublierCle(); dire("Clé retirée de ce téléphone."); },
  code() { T?.stop?.abort(); T = {}; fCode(); filmer(); return false; }, "code-photo"() { $("photo-code").value = ""; $("photo-code").click(); return false; },
  "code-ok"() { const v = $("c-b").value, c = L.codeValide(v); if (c) produit(c); else { T?.stop?.abort(); fCode("Ces chiffres ne forment pas un code complet. Recopie-les tous, sous les barres.", v, false); } return false; }, poids(k, j) { memo(); T.r.al[0].q = j; fScan(); return false; },
  async "cle-ok"() {
    const c = $("c-c").value.trim(); if (!c) return $("c-c").focus(), false; const t = T = {}; ouvrir(`<h3>Activer le scan</h3>${attente2("Vérification de la clé…")}${fin}`);
    try { await scan.enregistrerCle(c); if (T == t && dlg.open) ouvrir(`<h3>Le scan est prêt</h3><button class="opt go" data-a="scan">Choisir une photo</button><button class="opt ghost" data-a="x">Plus tard</button>`); show(); } catch (e) { if (T == t && dlg.open) fCle(e.message, c); } return false;
  },
  async estimer() {
    const t = T; t.precision = $("s-p").value.trim(); t.stop = new AbortController(); ouvrir(`<h3>Scanner un plat</h3><img class="vue" src="${t.image}" alt="Ta photo">${attente2("Analyse de ton plat…")}${fin}`);
    try { const [rep, base] = await Promise.all([scan.estimer(t.image, t.precision, t.stop.signal), aliments.charger().catch(() => null)]), r = L.lireScan(rep, base && ((n, v) => aliments.associer(n, v, base))); if (T != t || t.stop.signal.aborted) return false; t.r = r; fScan(); } catch (e) { if (T == t && !t.stop.signal.aborted) fPhoto(e.message); } return false;
  },
  preciser() { memo(); fPhoto(); return false; }, "x-al"(k, j) { memo(); T.r.al.splice(j, 1); fScan(); return false; }, changer(k, j) { memo(); fChoix(j); return false; }, "al-retour"() { fScan(); return false; },
  "al-ok"(k) { const a = T.base.l[k].a, o = T.r.al[T.j]; if (o) { L.garnir(o, a); o.n = a[0]; delete o.off; } else T.r.al.push(L.garnir({ n: a[0], q: 100 }, a)); fScan(); return false; }, "al-est"() { const o = T.r.al[T.j]; Object.assign(o, o.est); delete o.t; fScan(); return false; },
  compo() { T = { r: { n: "", doute: "", al: [] }, mom: $("mom").value }; fChoix(-1); return false; },
  "scan-ok"() { memo(); const t = L.totalScan(T.r.al), r = { n: T.r.n.trim() || L.nomRepas(T.r.al), ...t }; if (!t.k) return dire("Indique au moins un poids."), false; if (T.fav) S.fav.push(r); (jour(U.date).repas ||= []).push({ ...r, m: T.mom }); dlg.close(); return true; },
  // données
  exporter() { exporter(); return false; }, importer() { importer(); return false; }, "imp-ok"() { S = T.imp; S.pret = true; U.enSeance = false; dlg.close(); dire("Sauvegarde restaurée."); return true; },
  "x-hist"(k) { demander("Supprimer cette séance ?", "Elle disparaîtra aussi de tes courbes.", "Supprimer", "x-hist-ok", k); return false; }, "x-hist-ok"(k) { S.hist = S.hist.filter(x => x.id != k); dlg.close(); },
  x() { dlg.close(); return false; }, maj() { attente?.postMessage("maj"); return false; },
};
const poser = (o, kg) => { const s = o.sets[o.cur], vide = s.kg == null; s.kg = kg; if (vide) for (const x of o.sets) x.kg ??= kg; };
const cible = b => b.dataset.a + "|" + (b.dataset.k || "") + "|" + (b.dataset.j || "");
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-a]"); if (!b || b.disabled) return; const R = S.run, c = cible(b);
  const r = await A[b.dataset.a](b.dataset.k, +b.dataset.j, R, R?.x[R.i]); if (r === false) return; garder(); show(r === true);
  if (r !== true) [...app.querySelectorAll("[data-a]")].find(x => cible(x) == c)?.focus({ preventScroll: true });
});
const suite = () => { if ($("r-cal-t")) $("r-cal-t").textContent = texteCal(); if ($("prog-t")) { $("prog-t").innerHTML = programme(); $("c2-t").textContent = ecart(L.poids(S).at(-1)?.y, S.buts.poids); } };
// Les champs se mettent à jour sur place : redessiner ici ferait perdre l'appui suivant.
document.addEventListener("input", e => {
  const t = e.target, d = t.dataset;
  if (t.id == "al-q") return resultats();
  if (t.id == "note") re(S.run.x[S.run.i].id).note = t.value; else if (t.id == "kg") { const n = L.nombre(t.value); if (n == null) return; const o = S.run.x[S.run.i]; poser(o, n); } else if (t.id == "pas") { const n = L.lirePas(t.value); if (n == null) delete jour(U.date).pas; else jour(U.date).pas = n; $("pas-b").innerHTML = barre(n || 0, S.buts.pas); $("calc").innerHTML = calcul(); $("jauge").innerHTML = cJauge(); }
  else if (t.id == "poids") { const n = L.nombre(t.value); if (n > 20 && n < 400) jour(auj()).poids = n; else delete jour(auj()).poids; suite(); courbes(); }
  else if (d.scan) { const a = T.r.al[d.scan]; a.q = Math.min(3000, Math.max(0, L.nombre(t.value) || 0)); $("s-k" + d.scan).textContent = sKcal(a); $("s-t").innerHTML = sTotal(); return; }
  else if (d.profil) { const n = L.nombre(t.value); S.profil[d.profil] = d.profil == "sexe" || d.profil == "rythme" ? t.value || null : d.profil == "moins" ? Math.min(1000, Math.round(n || 0)) : n && Math.round(n); suite(); }
  else if (d.but) { const n = L.nombre(t.value); if (n) S.buts[d.but] = d.but == "poids" ? n : Math.round(n); else if (d.but == "poids") S.buts.poids = null; else return; if (d.but == "poids") suite(); } else return; garder();
});
dlg.addEventListener("close", () => T?.stop?.abort()); // fermer la fenêtre arrête l'analyse en cours
const lireCode = async fichier => { T?.stop?.abort(); const t = T = {}; ouvrir(`<h3>Code-barres</h3>${attente2("Lecture du code…")}${fin}`); let c, m = "Aucun code lisible sur cette photo. Rapproche-toi, bien à plat."; try { c = await produits.lirePhoto(fichier); } catch (e) { m = e.message; } if (T != t || !dlg.open) return; if (c) produit(c); else fCode(m, "", false); };
const recevoir = async fichier => { const t = T = { precision: "" }; ouvrir(`<h3>Scanner un plat</h3>${attente2("Préparation de la photo…")}${fin}`); try { t.image = await scan.reduire(fichier); if (T == t && dlg.open) fPhoto(); } catch (e) { if (T == t) { dlg.close(); dire(e.message); } } };
document.addEventListener("change", e => { const t = e.target; if (t.id == "photo") { if (t.files[0]) recevoir(t.files[0]); } else if (t.id == "photo-code") { if (t.files[0]) lireCode(t.files[0]); } else if (t.id == "pick") { U.pick = t.value; show(); } else if (t.dataset.plan) { S.plan[S.prog][t.dataset.plan] = t.value; garder(); } });
addEventListener("resize", courbes); setInterval(tic, 500);
document.addEventListener("visibilitychange", () => { if (document.visibilityState != "visible") return garder(); if (U.vu != auj()) { U.vu = U.date = auj(); if (!dlg.open && !(S.run && U.enSeance)) show(); } tic(); ecran(); relever(); });

// ---- Hors ligne et mises à jour ----
let attente; if ("serviceWorker" in navigator) {
  let deja = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { if (deja) location.reload(); deja = true; });
  const prete = w => { attente = w; if (navigator.serviceWorker.controller) dire("Une nouvelle version est prête.", "Mettre à jour", "maj"); };
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(r => { if (r.waiting) prete(r.waiting); r.addEventListener("updatefound", () => { const w = r.installing; w.addEventListener("statechange", () => w.state == "installed" && prete(w)); }); document.addEventListener("visibilitychange", () => document.visibilityState == "visible" && r.update().catch(() => { })); }).catch(() => { });
}
U.enSeance = !!S.run; show(); relever(); if (souci) dire(souci);
