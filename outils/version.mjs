// Calcule l'empreinte des fichiers et l'écrit dans sw.js, pour que les téléphones voient la mise à jour.
import { readFileSync, writeFileSync } from "node:fs"; import { createHash } from "node:crypto";
const base = new URL("../", import.meta.url), sw = readFileSync(new URL("sw.js", base), "utf8"), nu = sw.replace(/const VERSION = "[^"]*"/, 'const VERSION = ""');
const h = createHash("sha256").update(nu); for (const m of nu.match(/const FICHIERS = \[(.*?)\]/s)[1].matchAll(/"\.\/([^"]+)"/g)) h.update(readFileSync(new URL(m[1], base)));
const v = h.digest("hex").slice(0, 10), neuf = nu.replace('const VERSION = ""', `const VERSION = "${v}"`);
if (process.argv[2] == "--verifier") { if (neuf != sw) { console.error("sw.js n'est pas à jour : lance npm run version-appli"); process.exit(1); } } else writeFileSync(new URL("sw.js", base), neuf);
console.log("version", v);
