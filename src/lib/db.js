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

export const TABLES = ['tissus', 'projets', 'lignes'];

const parNom = (a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivy: 'base' });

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
  await db.transaction('rw', db.projets, db.lignes, async () => {
    await db.projets.update(id, { deleted: true, updatedAt: maintenant });
    await db.lignes.where('projetId').equals(id).modify({ deleted: true, updatedAt: maintenant });
  });
}

export async function lignesDuProjet(projetId) {
  const lignes = await db.lignes.where('projetId').equals(projetId).toArray();
  return lignes.filter((l) => !l.deleted).sort((a, b) => a.creeLe - b.creeLe);
}

export async function ajouterLigne(projetId, tissu, quantite, unite) {
  const maintenant = Date.now();
  await db.lignes.add({
    id: crypto.randomUUID(),
    projetId,
    tissuId: tissu.id,
    quantite,
    unite,
    prixFige: figerPrix(tissu),
    creeLe: maintenant,
    updatedAt: maintenant,
    deleted: false,
  });
}

export async function modifierLigne(id, changements) {
  await db.lignes.update(id, {...changements, updatedAt: Date.now() });
}

export async function supprimerLigne(id) {
  await db.lignes.update(id, {deleted: true, updatedAt: Date.now() });
}

export async function actualiserPrix(projetId) {
  const lignes = await lignesDuProjet(projetId);
  const maintenant = Date.now();
  await db.transaction('rw', db.lignes, db.tissus, async () => {
    for (const ligne of lignes) {
      const tissu = await db.tissus.get(ligne.tissuId);
      if (tissu && !tissu.deleted) {
        await db.lignes.update(ligne.id, { prixFige: figerPrix(tissu), updatedAt: maintenant });
      }
    }
  });
}

export async function dupliquerProjet(id) {
  const source = await db.projets.get(id);
  const lignes = await lignesDuProjet(id);
  const maintenant = Date.now();

  const copie = {
    id: crypto.randomUUID(),
    nom: `${source.nom} (copie)`,
    notes: source.notes ?? '',
    updatedAt: maintenant,
    deleted: false,
  };

  await db.transaction('rw', db.projets, db.lignes, async () => {
    await db.projets.add(copie);
    await db.lignes.bulkAdd(
      lignes.map((l, i) => ({
	...l,
	id: crypto.randomUUID(),
	projetId: copie.id,
	creeLe: maintenant + i,
	updatedAt: maintenant,
      })),
    );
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
  await db.transaction('rw', db.projets, db.lignes, async () => {
    const projet = await db.projets.get(id);
    if (!projet?.deleted) return;

    const momentSuppression = projet.updatedAt;
    await db.projets.update(id, { deleted: false, updatedAt: maintenant });
    await db.lignes
      .where('projetId')
      .equals(id)
      .filter((l) => l.deleted && l.updatedAt === momentSuppression)
      .modify({ deleted: false, updatedAt: maintenant });
  });
}
