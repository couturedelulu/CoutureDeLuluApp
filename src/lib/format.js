export function lireNombre(texte) {
  const s = String(texte ?? '').trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

export function formatEuros(valeur) {
  return valeur == null ? '--' : euros.format(valeur);
}

export function formatParUnite(valeur, unite) {
  if (valeur === null) return '--';
  return `${formatEuros(valeur)}/${unite === 'm2' ? 'm²' : 'm'}`;
}

export function normaliser(texte) {
  return String(texte ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function correspond(texte, recherche) {
  return normaliser(texte).includes(normaliser(recherche));
}

export function formatDateCourte(ms) {
  return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function pluriel(n, mot, aucun = 'Aucun') {
  if (n===0) return `${aucun} ${mot}`;
  return `${n} ${mot}${n > 1 ? 's' : ''}`;
}

export function formatSurface(m2) {
  if (m2 < 1) return `${Math.round(m2 * 10000).toLocaleString('fr-FR')} cm²`;
  return `${m2.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} m²`;
}
