export const FORMES = {
  rectangle: {
	  libelle : 'Rectangle',
    abrege : 'Rect.',
    champs: [
      { nom: 'longueur', court: 'L', libelle: 'Longueur' },
      { nom: 'largeur', court: 'l', libelle: 'Largeur' },
    ],
    surface: ({ longueur, largeur }) => longueur * largeur,
    encombrement: ({ longueur, largeur }) => longueur * largeur,
  },
  triangle: {
    libelle : 'Triangle',
    abrege : 'Tri.',
    champs: [
      { nom: 'base', court: 'base', libelle: 'Base' },
      { nom: 'hauteur', court: 'h', libelle: 'hauteur' },
    ],
    surface: ({ base, hauteur }) => base * hauteur / 2,
    encombrement: ({ base, hauteur }) => base * hauteur,
  },
  cercle: {
    libelle: 'Cercle',
    abrege: 'Cercle',
    champs: [{ nom: 'rayon', court: 'r', libelle: 'Rayon' }],
    surface: ({ rayon }) => Math.PI * (rayon ** 2),
    encombrement: ({ rayon }) => 4 * (rayon ** 2),
  },
  demi_cercle: {
    libelle: 'Demi-cercle',
    abrege: '½ cercle',
    champs: [{ nom: 'rayon', court: 'r', libelle: 'Rayon' }],
    surface: ({ rayon }) => Math.PI * (rayon)**2 / 2,
    encombrement: ({ rayon }) => rayon * 2 * rayon,
  },
  trapeze: {
    libelle: 'Trapèze',
    abrege: 'Trap.',
    champs: [
      { nom: 'grandeBase', court: 'B', libelle: 'Grande base' },
      { nom: 'petiteBase', court: 'b', libelle: 'Petite base' },
      { nom: 'hauteur', court: 'h', libelle: 'Hauteur' },
    ],
    surface: ({ grandeBase, petiteBase, hauteur }) => (grandeBase + petiteBase) * hauteur / 2,
    encombrement: ( {grandeBase, petiteBase, hauteur } ) => Math.max(grandeBase, petiteBase) * hauteur,
  },
  libre: {
    libelle: 'Surface libre',
    abrege: 'Lib.',
    champs: [{ nom: 'surface', court: 'cm²', libelle: 'Surface en cm²' }],
    surface: ({ surface }) => surface,
    encombrement: ({ surface }) => surface,
  },
};
