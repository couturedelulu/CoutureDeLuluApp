import { FORMES } from './formes.js';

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

export function surfaceMorceau(morceau, avecChutes = false) {
  const forme = FORMES[morceau.forme];
  if (!forme) return 0;
  const cm2 = avecChutes ? forme.encombrement(morceau.dimensions) : forme.surface(morceau.dimensions);
  return (cm2 * morceau.nombre) / 10000;
}

export function surfaceLigne(ligne) {
  return ligne.morceaux.reduce((total, m) => total + surfaceMorceau(m, ligne.compterChutes), 0);
}

export function coutLigne(ligne) {
  const p = prixAuM2(ligne.prixFige);
  if (p === null) return null;
  return surfaceLigne(ligne) * p;
}

export function totalProjet(lignes, lignesFournitures = []) {
  const tissus = somme(lignes, coutLigne);
  const fournitures = somme(lignesFournitures, coutLigneFourniture);
  return { 
    tissus: tissus.total,
    fournitures: fournitures.total,
    total: tissus.total + fournitures.total,
    incomplet: tissus.incomplet || fournitures.incomplet
  };
}

export function prixDifferent(prixFige, tissu) {
  if (!tissu || tissu.deleted) return false;
  return (
    prixFige.prix !== tissu.prix ||
    prixFige.unitePrix !== tissu.unitePrix ||
    (prixFige.laize ?? null) !== (tissu.laize ?? null)
  );
}

export function prixUnitaireFourniture({ prix, unitePrix, tailleLot }) {
  if (unitePrix === 'lot') return tailleLot ? prix / tailleLot : null;
  return prix;
}

export function enCentimetres(prixFige) {
  return prixFige.unitePrix === 'm';
}

export function coutLigneFourniture(ligne) {
  const p = prixUnitaireFourniture(ligne.prixFige);
  if (p === null) return null;
  const quantite = enCentimetres(ligne.prixFige) ? ligne.quantite / 100 : ligne.quantite;
  return quantite * p;
}

export function prixFournitureDifferent(prixFige, fourniture) {
  if (!fourniture || fourniture.deleted) return false;
  return (
    prixFige.prix !== fourniture.prix ||
    prixFige.unitePrix !== fourniture.unitePrix ||
    (prixFige.tailleLot ?? null) !== (fourniture.tailleLot ?? null)
  );
}

function somme(lignes, cout) {
  let total = 0;
  let incomplet = false;
  for (const ligne of lignes) {
    const c = cout(ligne);
    if (c === null) incomplet = true;
    else total += c;
  }
  return { total, incomplet };
}
