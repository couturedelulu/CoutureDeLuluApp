export const notifications = $state([]);

let prochainId = 0;

export function notifier(message, { type = 'succes', action = null } = {}) {
  const id = ++prochainId;
  notifications.push({ id, message, type, action });
  const duree = action || type === 'erreur' ? 6000 : 2500;
  setTimeout(() => fermer(id), duree);
}

export function fermer(id) {
  const i = notifications.findIndex((n) => n.id === id);
  if (i !== -1) notifications.splice(i, 1);
}
