// Statistiques du journal des ouvertures et verdict SC-002 (data-model.md, section Statistiques).

const arrondi = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const jourDe = (iso) => iso.slice(0, 10);

export function calculerStatistiques(journal = []) {
  const groupes = new Map();
  for (const o of journal) {
    if (o.premiere || o.mode !== 'ecran-accueil') continue;
    const k = `${o.appareil}|${o.variante}`;
    if (!groupes.has(k)) groupes.set(k, []);
    groupes.get(k).push(o);
  }
  return [...groupes.values()].map((liste) => {
    liste.sort((a, b) => a.horodatage.localeCompare(b.horodatage));
    const jours = new Set(liste.map((o) => jourDe(o.horodatage)));
    const reco = liste.filter((o) => o.resultat === 'reconnexion');
    const silencieux = liste.filter((o) => o.resultat === 'silencieux').length;
    let ecarts = null;
    if (reco.length >= 2) {
      const t = reco.map((o) => new Date(o.horodatage).getTime());
      const somme = t.slice(1).reduce((acc, v, i) => acc + (v - t[i]), 0);
      ecarts = arrondi(somme / (t.length - 1) / 3_600_000, 1);
    }
    return {
      appareil: liste[0].appareil,
      variante: liste[0].variante,
      nbOuvertures: liste.length,
      joursDistincts: jours.size,
      tauxSilencieux: arrondi((silencieux / liste.length) * 100),
      nbReconnexions: reco.length,
      nbEchecs: liste.filter((o) => o.resultat === 'echec').length,
      reconnexionsParJour: arrondi(reco.length / jours.size, 2),
      tapsMax: Math.max(0, ...liste.map((o) => o.tapsReconnexion ?? 0)),
      motDePasseDemandes: liste.filter((o) => o.motDePasseDemande).length,
      dureeMoyenneEntreReconnexions: ecarts,
    };
  });
}

// Seuils SC-002, par variante, seulement si au moins 3 jours distincts.
export function verdictSC002(g) {
  if (!g || g.joursDistincts < 3) return 'donnees-insuffisantes';
  const ok = g.tauxSilencieux >= 90 && g.reconnexionsParJour <= 1 && g.tapsMax <= 2 && g.motDePasseDemandes === 0;
  return ok ? 'atteint' : 'non-atteint';
}

const LIBELLES = { atteint: 'ATTEINT', 'non-atteint': 'NON ATTEINT', 'donnees-insuffisantes': 'données insuffisantes (< 3 jours)' };

// Export texte anonymisé : seuls Configuration.parent et Configuration.varianteConnexion sortent.
export function exporterJournal(journal = [], stats = [], config = {}) {
  const lignes = [
    'BALAB — journal du test technique',
    `Parent : ${config.parent ?? '?'} — variante actuelle : ${config.varianteConnexion ?? '?'}`,
    `Export : ${new Date().toISOString()}`,
    '',
    'Statistiques (écran d\'accueil, hors première connexion) :',
  ];
  for (const g of stats) {
    lignes.push(
      `- ${g.appareil} / ${g.variante} : ${g.nbOuvertures} ouvertures sur ${g.joursDistincts} jours, ` +
      `${g.tauxSilencieux} % silencieuses, ${g.nbReconnexions} reconnexions (${g.reconnexionsParJour}/jour), ` +
      `${g.nbEchecs} échecs, taps max ${g.tapsMax}, mot de passe ${g.motDePasseDemandes} fois, ` +
      `écart moyen ${g.dureeMoyenneEntreReconnexions ?? '—'} h → SC-002 ${LIBELLES[verdictSC002(g)]}`,
    );
  }
  lignes.push('', 'Ouvertures :');
  for (const o of journal) {
    const err = (o.erreurs ?? []).map((e) => `${e.service}:${e.categorie}`).join(',');
    lignes.push([
      o.horodatage, o.appareil, o.mode, o.variante, o.resultat,
      `taps=${o.tapsReconnexion ?? 0}`, `mdp=${o.motDePasseDemande ? 'oui' : 'non'}`, `ms=${o.dureeMs ?? ''}`,
      o.premiere ? 'premiere' : '', o.effacementDetecte ? 'effacement' : '',
      o.changementVariante ? `variante:${o.changementVariante}` : '', err,
    ].filter(Boolean).join(' ; '));
  }
  return lignes.join('\n');
}
