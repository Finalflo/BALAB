// Fusion des événements des deux agendas, sans doublon (research R5 ;
// data-model.md, Événement affiché.cle et Événement affiché.agendas).

function debutOccurrence(e) {
  const o = e.originalStartTime ?? e.start ?? {};
  return o.dateTime ?? o.date ?? '';
}

function debutTri(e) {
  const s = e.start ?? {};
  if (s.dateTime) return new Date(s.dateTime).getTime();
  if (s.date) return new Date(`${s.date}T00:00:00`).getTime();
  return 0;
}

function versAffiche(e, agenda) {
  return {
    cle: `${e.iCalUID ?? e.id}|${debutOccurrence(e)}`,
    titre: e.summary ?? '(sans titre)',
    debut: e.start?.dateTime ?? e.start?.date,
    fin: e.end?.dateTime ?? e.end?.date,
    journee: Boolean(e.start?.date && !e.start?.dateTime),
    agendas: [agenda],
    source: e,
  };
}

export function mergeEvents(mesEvenements = [], evenementsAutre = []) {
  const parCle = new Map();
  for (const [liste, agenda] of [[mesEvenements, 'moi'], [evenementsAutre, 'autre']]) {
    for (const e of liste) {
      if (e.status === 'cancelled') continue;
      const a = versAffiche(e, agenda);
      const existant = parCle.get(a.cle);
      if (existant) {
        if (!existant.agendas.includes(agenda)) existant.agendas.push(agenda);
      } else {
        parCle.set(a.cle, a);
      }
    }
  }
  return [...parCle.values()].sort((x, y) => debutTri(x.source) - debutTri(y.source));
}
