// Pas et sommeil. Un raccourci iPhone lit Santé et remplace le texte d'une fiche (« issue ») dans un dépôt GitHub privé ; l'appli la lit à l'ouverture.
// La clé GitHub est saisie par l'utilisateur et reste sur le téléphone : jamais dans le code, ni dans la sauvegarde.
export const FICHE = "https://api.github.com/repos/alex-rubinstein/Gym/issues/1", CLE_GITHUB = "https://github.com/settings/personal-access-tokens/new?" + new URLSearchParams({ name: "Ma séance", description: "Pas et sommeil", expires_in: "366", issues: "write" });
export const MODELE = "PAS\n[Steps : Start Date]\n=\n[Steps : Value]\nDODO\n[Sleep : Start Date]\n=\n[Sleep : End Date]\n=\n[Sleep : Value]";
const CLE = "ma-seance-sante";
export const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
const ecrire = o => { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch { } };
export const oublier = () => localStorage.removeItem(CLE);
async function demander(cle) {
  let r; try { r = await fetch(FICHE, { headers: { Authorization: "Bearer " + cle }, cache: "no-store", signal: AbortSignal.timeout(15000) }); } catch { throw Object.assign(new Error("GitHub est injoignable. Vérifie ta connexion."), { passager: true }); }
  if (r.status == 401) throw new Error("La clé GitHub est refusée ou a expiré.");
  if (r.status == 404 || r.status == 410) throw new Error("Cette clé n'ouvre pas le dépôt Gym. Recrée-la en choisissant ce dépôt.");
  if (!r.ok) throw Object.assign(new Error("GitHub ne répond pas comme prévu. Réessaie plus tard."), { passager: true });
  const f = await r.json(); return { texte: f.body || "", recu: f.updated_at };
}
export async function connecter(cle) {
  if (!cle.startsWith("github_pat_")) throw new Error("Cette clé n'est pas du bon type. Elle commence par « github_pat_ ».");
  await demander(cle); ecrire({ cle });
}
// Rend le texte de la fiche, ou null si rien n'a pu être lu. note() garde l'état affiché à l'écran.
export async function relever() {
  const { cle } = lire(); if (!cle) return null;
  try { return await demander(cle); } catch (e) { if (!e.passager && lire().cle == cle) ecrire({ ...lire(), souci: e.message }); throw e; }
}
export const noter = o => { const e = lire(); if (e.cle) ecrire({ cle: e.cle, ...o }); };
