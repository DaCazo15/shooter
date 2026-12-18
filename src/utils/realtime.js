let channelSequence = 0

/**
 * Genera un nombre de canal Realtime único por instancia suscrita.
 * Evita colisiones `cannot add postgres_changes callbacks ... after subscribe()`
 * cuando múltiples componentes (ej. Copilot + módulo activo) escuchan la misma tabla.
 */
export function uniqueChannelName(prefix, uid = '') {
  channelSequence += 1
  return `${prefix}_${uid || 'anon'}_${channelSequence}`
}
