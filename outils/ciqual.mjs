// Prépare js/ciqual.json à partir de l'export CSV de la table Ciqual (Anses). Usage : node outils/ciqual.mjs table.csv
// Sortie : [[nom, kcal, protéines, glucides, lipides], ...] pour 100 g.
import { readFileSync, writeFileSync } from "node:fs";
const texte = new TextDecoder("windows-1252").decode(readFileSync(process.argv[2])), lignes = [[]]; let c = "", q = false;
for (let i = 0; i < texte.length; i++) { const x = texte[i]; if (q) { if (x == '"' && texte[i + 1] == '"') { c += x; i++; } else if (x == '"') q = false; else c += x; } else if (x == '"') q = true; else if (x == ";") { lignes.at(-1).push(c); c = ""; } else if (x == "\n") { lignes.at(-1).push(c); c = ""; lignes.push([]); } else if (x != "\r") c += x; }
const T = lignes[0].map(x => x.replace(/\s+/g, " ").trim()), col = d => { const i = T.findIndex(x => x.startsWith(d)); if (i < 0) throw new Error("Colonne absente : " + d); return i; };
const [N, P, G, L, K] = [col("alim_nom_fr"), col("Protéines, N x 6.25"), col("Glucides"), col("Lipides"), T.findIndex(x => /1169.*kcal/.test(x))], K2 = T.findIndex(x => /Jones, avec fibres \(kcal/.test(x));
// « traces » et « < x » valent 0. Une case vide ou « - » est une valeur inconnue.
const nb = v => { v = (v || "").trim().replace(",", "."); return v == "" || v == "-" ? null : v == "traces" || v[0] == "<" ? 0 : +v; }, a = x => Math.round(x * 10) / 10, sortie = []; let ecartes = 0;
for (const l of lignes.slice(1)) {
  if (!l[N]) continue; let p = nb(l[P]), g = nb(l[G]), m = nb(l[L]), k = nb(l[K]) ?? nb(l[K2]);
  if (k == null && p != null && g != null && m != null) k = 4 * p + 4 * g + 9 * m; // une seule valeur manque : elle se déduit des autres
  if (g == null && k != null && p != null && m != null) g = Math.max(0, (k - 4 * p - 9 * m) / 4);
  if ([k, p, g, m].some(x => x == null || Number.isNaN(x))) { ecartes++; continue; } sortie.push([l[N].trim(), Math.round(k), a(p), a(g), a(m)]);
}
sortie.sort((x, y) => x[0].localeCompare(y[0], "fr")); writeFileSync(new URL("../js/ciqual.json", import.meta.url), "[\n" + sortie.map(x => JSON.stringify(x)).join(",\n") + "\n]\n"); console.log(sortie.length, "aliments,", ecartes, "écartés faute de valeurs");
