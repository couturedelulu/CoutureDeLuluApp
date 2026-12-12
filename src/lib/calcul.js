export function prixAuM2({ prix, unitePrix, laize }) {
  if (unitePrix === 'm2') return prix;
  if (!laize) return null;
  return prix / (laize / 100);
}

export function prixAuMetre({ prix, unitePrix, laize }) {
  if (unitePrix === 'm') return prix;
  if (!laize) return null;
  return prix * (laize / 100);
}

export function prixUnitaire(ligne) {
  return ligne.unite === 'm2' ? prixAuM2(ligne.prixFige) : prixAuMetre(ligne.prixFige);
}

export function coutLigne(ligne) {
  const p = prixUnitaire(ligne);
  if (p === null) return null;
  return ligne.quantite * p;
}

export function totalProjet(lignes) {
  let total = 0;
  let incomplet = false;
  for (const ligne of lignes) {
    const cout = coutLigne(ligne);
    if (cout === null) incomplet = true;
    else total += cout;
  }
  return { total, incomplet };
}

export function prixDifferent(prixFige, tissu) {
  if (!tissu || tissu.deleted) return false;
  return (
    prixFige.prix !== tissu.prix ||
    prixFige.unitePrix !== tissu.unitePrix ||
    (prixFige.laize ?? null) !== (tissu.laize ?? null)
  );
}
