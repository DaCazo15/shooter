const CHUNK_RELOAD_PREFIX = 'wanter:chunk-reload:'
const RELOAD_COOLDOWN_MS = 15000

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'unable to preload css',
  'expected a javascript-or-wasm module script'
]

/**
 * Detecta si un error proviene de un chunk JS/CSS obsoleto tras un nuevo deploy.
 */
export function isChunkLoadError(error) {
  if (!error) return false
  if (error.name === 'ChunkLoadError') return true
  const message = String(error.message || error).toLowerCase()
  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern))
}

/**
 * Recarga una sola vez hacia la ruta destino cuando falla un chunk por caché de deploy.
 * Evita bucles infinitos usando una ventana de enfriamiento en sessionStorage.
 */
export function recoverFromChunkError(targetPath = '', options = {}) {
  const {
    now = Date.now(),
    storage = typeof window !== 'undefined' ? window.sessionStorage : null,
    redirect = typeof window !== 'undefined'
      ? (url) => window.location.assign(url)
      : null
  } = options

  const resolvedPath =
    targetPath ||
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : '/')

  const storageKey = `${CHUNK_RELOAD_PREFIX}${resolvedPath}`

  try {
    const lastReloadAt = Number(storage?.getItem(storageKey) || 0)
    if (lastReloadAt && now - lastReloadAt < RELOAD_COOLDOWN_MS) {
      return false
    }
    storage?.setItem(storageKey, String(now))
  } catch {
    // Si sessionStorage no está disponible, evitar recarga automática repetida
    return false
  }

  if (typeof redirect === 'function') {
    redirect(resolvedPath)
    return true
  }

  return false
}
