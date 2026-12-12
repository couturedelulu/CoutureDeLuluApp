export const dialogue = $state({
  ouvert: false,
  titre: '',
  message: '',
  libelleOk: 'Confirmer',
  danger: false,
});

let resoudre = null;

export function confirmer({ titre, message = '', libelleOk = 'Confirmer', danger = false }) {
  Object.assign(dialogue, { ouvert: true, titre, message, libelleOk, danger });
  return new Promise((resolve) => {
    resoudre = resolve;
  });
}

export function repondre(reponse) {
  dialogue.ouvert = false;
  resoudre?.(reponse);
  resoudre = null;
}
