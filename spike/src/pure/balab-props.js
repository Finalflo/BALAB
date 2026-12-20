// Informations BALAB stockées dans un événement Google Agenda
// (data-model.md, Événement de test ; contracts/google-calendar.md).

export const PREFIXE = '[TEST BALAB] ';
const ENFANTS = { paul: 'Paul', elise: 'Elise' };
const PARENTS = { florent: 'Florent', julie: 'Julie' };
const HEURE = 3_600_000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function verifier(valeur, autorisees, nom) {
  if (!Object.hasOwn(autorisees, valeur)) throw new Error(`Valeur invalide pour ${nom}`);
}

export function construireEvenementTest({ titre, debut, fin, enfant, depose, recupere, invite }, maintenant = new Date()) {
  verifier(enfant, ENFANTS, 'enfant');
  verifier(depose, PARENTS, 'dépose');
  verifier(recupere, PARENTS, 'récupère');
  if (!EMAIL.test(invite ?? '')) throw new Error('Adresse invalide pour invité');
  const d = debut ? new Date(debut) : new Date(maintenant.getTime() + 24 * HEURE);
  const f = fin ? new Date(fin) : new Date(d.getTime() + HEURE);
  const t = String(titre ?? '').trim() || 'Événement';
  return {
    summary: t.startsWith(PREFIXE) ? t : PREFIXE + t,
    description: `Pour : ${ENFANTS[enfant]} — Dépose : ${PARENTS[depose]} — Récupère : ${PARENTS[recupere]}`,
    start: { dateTime: d.toISOString() },
    end: { dateTime: f.toISOString() },
    attendees: [{ email: invite }],
    extendedProperties: {
      shared: { balab_test: '1', balab_enfant: enfant, balab_depose: depose, balab_recupere: recupere },
    },
  };
}

export function lireProprietesBalab(evenementGoogle = {}) {
  const p = evenementGoogle.extendedProperties?.shared ?? {};
  return {
    enfant: p.balab_enfant,
    depose: p.balab_depose,
    recupere: p.balab_recupere,
    estTest: p.balab_test === '1',
  };
}

export const nomEnfant = (k) => ENFANTS[k] ?? k;
export const nomParent = (k) => PARENTS[k] ?? k;
