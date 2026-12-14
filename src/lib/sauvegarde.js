import {db, TABLES } from './db.js';

const FORMAT = 'couturedelulu-save';
const VERSION = 1;

export async function exporterDonnees() {
  const donnees = { format: FORMAT, version: VERSION, exporteLe: Date.now() };
  for (const table of TABLES) {
    donnees[table] = await db[table].toArray();
  }
  return donnees;
}

function horodatage() {
  const d = new Date();
  const deux = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}` + 
    `_${deux(d.getHours())}h${deux(d.getMinutes())}m${deux(d.getSeconds())}s`
  );
}

export async function telechargerSauvegarde() {
  const donnees = await exporterDonnees();
  const texte = JSON.stringify(donnees, null, 2);
  const blob = new Blob([texte], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `${FORMAT}-${horodatage()}.json`;
  lien.click();

  URL.revokeObjectURL(url);
  noterSauvegarde();
}

export function valider(donnees) {
  if (!donnees || donnees.format !== FORMAT) {
    throw new Error("Ce fichier n'est pas une sauvegarde de l'application.");
  }
  if (donnees.version > VERSION) {
   throw new Error("Cette sauvegarde vient d'une version plus récente de l'application.");
  }
  for (const table of TABLES) {
    donnees[table] ??= [];
    if (!Array.isArray(donnees[table])) {
      throw new Error(`Sauvegarde invalide: "${table}" n'est pas une liste.`);
    }
    for (const element of donnees[table]) {
      if (typeof element?.id !== 'string' || typeof element?.updatedAt !== 'number') {
        throw new Error(`Sauvegarde invalide: élément mal formé dans "${table}".`);
      }
    }
  }
}

export async function fusionner(donnees) {
  valider(donnees);
  const bilan = { ajoutes: 0, misAJour: 0, inchanges: 0 };

  await db.transaction('rw', TABLES.map((t) => db[t]), async () => {
    for (const table of TABLES) {
      for (const distant of donnees[table]) {
        const local = await db[table].get(distant.id);
	if (!local) {
          await db[table].put(distant);
	  bilan.ajoutes++;
	} else if (distant.updatedAt > local.updatedAt) {
          await db[table].put(distant);
	  bilan.misAJour++;
	} else {
          bilan.inchanges++;
	}
      }
    }
  });

  return bilan;
}

export async function importerFichier(fichier) {
  let donnees;
  try {
    donnees = JSON.parse(await fichier.text());
  } catch {
    throw new Error('Impossible de lire ce fichier (JSON invalide).');
  }
  return fusionner(donnees);
}

const CLE = 'derniereSauvegarde';

function noterSauvegarde() {
  try {
    localStorage.setItem(CLE, String(Date.now()));
  } catch {

  }
}

export function derniereSauvegarde() {
  try {
    const valeur = Number(localStorage.getItem(CLE));
    return valeur > 0 ? valeur : null;
  } catch {
    return null;
  }
}
