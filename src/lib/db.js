import Dexie from 'dexie';

export const db = new Dexie('CDL_database');

db.version(1).stores({
  tissus: 'id, nom, updatedAt',
});

db.version(2).stores({
  tissus: 'id, nom, updatedAt',
}).upgrade((tx) => {
  tx.table('tissus').toCollection().modify((t) => {
    t.unitePrix ??= 'm';
  });
});

db.version(3).stores({
  tissus: 'id, nom, updatedAt',
  projets: 'id, nom, updatedAt',
  lignes: 'id, projetId, tissuId, updatedAt',
});

db.version(4).stores({
  tissus: 'id, nom, updatedAt',
  projets: 'id, nom, updatedAt',
  lignes: 'id, projetId, tissuId, updatedAt',
  fournitures: 'id, nom, updatedAt',
  lignesFournitures: 'id, projetId, fournitureId, updatedAt',
});

export const TABLES = ['tissus', 'projets', 'lignes', 'fournitures', 'lignesFournitures'];

const parNom = (a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' });

export const figerPrix = (tissu) => ({
  prix: tissu.prix,
  unitePrix: tissu.unitePrix,
  laize: tissu.laize,
});

export async function listerTissus({ inclureSupprimes = false } = {}) {
  const tous = await db.tissus.toArray();
  return tous.filter((t) => inclureSupprimes || !t.deleted).sort(parNom);
}

export async function ajouterTissu({nom, prix, unitePrix, laize}) {
  await db.tissus.add({
    id: crypto.randomUUID(),
    nom,
    prix,
    unitePrix,
    laize,
    updatedAt: Date.now(),
    deleted: false,
  })
}

export async function modifierTissu(id, changements) {
  await db.tissus.update(id, {...changements, updatedAt: Date.now() });
}

export async function supprimerTissu(id) {
  await db.tissus.update(id, { deleted: true, updatedAt: Date.now() });
}

export async function listerProjets() {
  const tous = await db.projets.toArray();
  return tous.filter((p) => !p.deleted).sort(parNom);
}

export async function ajouterProjet(nom) {
  const projet = {
    id: crypto.randomUUID(),
    nom,
    notes: '',
    updatedAt: Date.now(),
    deleted: false,
  };
  await db.projets.add(projet);
  return projet;
}

export async function modifierProjet(id, changements) {
  await db.projets.update(id, {...changements, updatedAt: Date.now() });
}

export async function supprimerProjet(id) {
  const maintenant = Date.now();
  const suppression = { deleted: true, updatedAt: maintenant };
  await db.transaction('rw', db.projets, db.lignes, db.lignesFournitures, async () => {
    await db.projets.update(id, suppression);
    await db.lignes.where('projetId').equals(id).modify(suppression);
    await db.lignesFournitures.where('projetId').equals(id).modify(suppression);
  });
}

export async function lignesDuProjet(projetId) {
  const lignes = await db.lignes.where('projetId').equals(projetId).toArray();
  return lignes.filter((l) => !l.deleted).sort((a, b) => a.creeLe - b.creeLe);
}

export async function ajouterLigne(projetId, tissu) {
  const maintenant = Date.now();
  const ligne ={
    id: crypto.randomUUID(),
    projetId,
    tissuId: tissu.id,
    morceaux: [],
    compterChutes: false,
    prixFige: figerPrix(tissu),
    creeLe: maintenant,
    updatedAt: maintenant,
    deleted: false,
  };
  await db.lignes.add(ligne);
  return ligne;
}

export async function modifierLigne(id, changements) {
  await db.lignes.update(id, {...changements, updatedAt: Date.now() });
}

export async function supprimerLigne(id) {
  await db.lignes.update(id, {deleted: true, updatedAt: Date.now() });
}

export async function actualiserPrix(projetId) {
  const lignes = await lignesDuProjet(projetId);
  const lignesF = await lignesFournituresDuProjet(projetId);
  const maintenant = Date.now();
  await db.transaction('rw', db.lignes, db.tissus, db.lignesFournitures, db.fournitures, async () => {
    for (const ligne of lignes) {
      const tissu = await db.tissus.get(ligne.tissuId);
      if (tissu && !tissu.deleted) {
        await db.lignes.update(ligne.id, { prixFige: figerPrix(tissu), updatedAt: maintenant });
      }
    }
    for (const ligne of lignesF) {
      const fourniture = await db.fournitures.get(ligne.fournitureId);
      if (fourniture && !fourniture.deleted) {
        await db.lignesFournitures.update(ligne.id, {
          prixFige: figerPrixFourniture(fourniture),
	  updatedAt: maintenant,
	});
      }
    }
  });
}

export async function dupliquerProjet(id) {
  const source = await db.projets.get(id);
  const lignes = await lignesDuProjet(id);
  const lignesF = await lignesFournituresDuProjet(id);
  const maintenant = Date.now();

  const copie = {
    id: crypto.randomUUID(),
    nom: `${source.nom} (copie)`,
    notes: source.notes ?? '',
    updatedAt: maintenant,
    deleted: false,
  };

  const copier = (l, i) => ({
    ...l,
    id: crypto.randomUUID(),
    projetId: copie.id,
    creeLe: maintenant + i,
    updatedAt: maintenant,
  });

  await db.transaction('rw', db.projets, db.lignes, db.lignesFournitures, async () => {
    await db.projets.add(copie);
    await db.lignes.bulkAdd(lignes.map(copier));
    await db.lignesFournitures.bulkAdd(lignesF.map(copier));
  });

  return copie;
}

export async function lignesActives() {
  const toutes = await db.lignes.toArray();
  return toutes.filter((l) => !l.deleted);
}

export async function restaurerTissu(id) {
  await db.tissus.update(id, { deleted: false, updatedAt: Date.now() });
}

export async function restaurerLigne(id) {
  await db.lignes.update(id, { deleted: false, updatedAt: Date.now() });
}

export async function restaurerProjet(id) {
  const maintenant = Date.now();
  await db.transaction('rw', db.projets, db.lignes, db.lignesFournitures, async () => {
    const projet = await db.projets.get(id);
    if (!projet?.deleted) return;

    const momentSuppression = projet.updatedAt;
    const supprimeeEnMemeTemps = (l) => l.deleted && l.updatedAt === momentSuppression;
    const restauration = { deleted: false, updatedAt: maintenant };

    await db.projets.update(id, restauration);
    await db.lignes.where('projetId').equals(id).filter(supprimeeEnMemeTemps).modify(restauration);
    await db.lignesFournitures.where('projetId').equals(id).filter(supprimeeEnMemeTemps).modify(restauration);
  });
}

export async function listerFournitures({ inclureSupprimes= false } = {}) {
  const toutes = await db.fournitures.toArray();
  return toutes.filter((f) => inclureSupprimes || !f.deleted).sort(parNom);
}

export async function ajouterFourniture({ nom, prix, unitePrix, tailleLot }) {
  await db.fournitures.add({
    id: crypto.randomUUID(),
    nom,
    prix,
    unitePrix,
    tailleLot,
    updatedAt: Date.now(),
    deleted: false,
  });
}

export async function modifierFourniture(id, changements) {
  await db.fournitures.update(id, { ...changements, updatedAt: Date.now() });
}

export async function supprimerFourniture(id) {
  await db.fournitures.update(id, { deleted: true, updatedAt: Date.now() });
}

export async function restaurerFourniture(id) {
  await db.fournitures.update(id, { deleted: false, updatedAt: Date.now() });
}

export const figerPrixFourniture = (f) => ({
  prix: f.prix,
  unitePrix: f.unitePrix,
  tailleLot: f.tailleLot,
});

export async function lignesFournituresDuProjet(projetId) {
  const lignes = await db.lignesFournitures.where('projetId').equals(projetId).toArray();
  return lignes.filter((l) => !l.deleted).sort((a,b) => a.creeLe - b.creeLe);
}

export async function lignesFournituresActives() {
  const toutes = await db.lignesFournitures.toArray();
  return toutes.filter((l) => !l.deleted);
}

export async function ajouterLigneFourniture(projetId, fourniture, quantite) {
  const maintenant = Date.now();
  await db.lignesFournitures.add({
    id: crypto.randomUUID(),
    projetId,
    fournitureId: fourniture.id,
    quantite,
    prixFige: figerPrixFourniture(fourniture),
    creeLe: maintenant,
    updatedAt: maintenant,
    deleted: false
  });
}

export async function modifierLigneFourniture(id, changements) {
  await db.lignesFournitures.update(id, { ...changements, updatedAt: Date.now() });
}

export async function supprimerLigneFourniture(id) {
  await db.lignesFournitures.update(id, { deleted: true, updatedAt: Date.now() });
}

export async function restaurerLigneFourniture(id) {
  await db.lignesFournitures.update(id, { deleted: false, updatedAt: Date.now() });
}

async function changerMorceaux(ligneId, transformer) {
  await db.transaction('rw', db.lignes, async () => {
    const ligne = await db.lignes.get(ligneId);
    await db.lignes.update(ligneId, {
      morceaux: transformer(ligne.morceaux),
      updatedAt: Date.now(),
    });
  });
}

export function ajouterMorceau(ligneId, morceau) {
  return changerMorceaux(ligneId, (morceaux) => [
    ...morceaux,
    { id: crypto.randomUUID(), ...morceau },
  ]);
}

export function modifierMorceau(ligneId, morceauId, changements) {
  return changerMorceaux(ligneId, (morceaux) =>
    morceaux.map((m) => (m.id === morceauId ? { ...m, ...changements } : m)),
  );
}

export function modifierDimension(ligneId, morceauId, champ, valeur) {
  return changerMorceaux(ligneId, (morceaux) =>
    morceaux.map((m) =>
      m.id === morceauId ? { ...m, dimensions: { ...m.dimensions, [champ]: valeur } } : m,
    ),
  );
}

export function supprimerMorceau(ligneId, morceauId) {
  return changerMorceaux(ligneId, (morceaux) => morceaux.filter((m) => m.id !== morceauId));
}

export function restaurerMorceau(ligneId, morceau, position) {
  return changerMorceaux(ligneId, (morceaux) => [
    ...morceaux.slice(0, position),
    morceau,
    ...morceaux.slice(position),
  ]);
}
