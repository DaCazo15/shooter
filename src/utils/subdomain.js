/**
 * Utilidad para detección, sanitización y generación automática de subdominios.
 * - Tienda web: <nombreEmpresa>.wanterz.com
 * - Linktree:   <nombreEmpresa>-link.wanterz.com
 */

const PLATFORM_HOSTS = [
  'vercel.app',
  'workers.dev',
  'netlify.app',
  'web.app',
  'firebaseapp.com',
  'pages.dev',
  'onrender.com',
  'github.io',
  'glitch.me',
  'railway.app'
]

const SUBDOMINIOS_RESERVADOS = [
  'www',
  'app',
  'admin',
  'api',
  'dashboard',
  'preview',
  'shooter',
  'auth',
  'mail',
  'static'
]

export const PRIMARY_DOMAIN = 'wanterz.com'

/**
 * Permite únicamente letras (incluyendo acentos/ñ), números y espacios en el nombre de la empresa.
 */
export function sanitizeBusinessName(texto = '', { trim = false } = {}) {
  const cleaned = String(texto ?? '')
    .replace(/[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ\s]/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '')
  return trim ? cleaned.trim() : cleaned
}

/**
 * Genera el subdominio automático a partir del nombre de la empresa,
 * reemplazando espacios por guiones (-) y eliminando acentos/caracteres no válidos.
 */
export function generarSubdominioEmpresa(nombreEmpresa = '') {
  const normalized = String(nombreEmpresa ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return normalized
}

function parseSubdomainLabel(rawLabel) {
  const raw = String(rawLabel || '').trim().toLowerCase()
  if (!raw) return null

  const isLinktree = raw.endsWith('-link') && raw.length > 5
  const subdominio = isLinktree ? raw.slice(0, -5) : raw
  if (!subdominio || SUBDOMINIOS_RESERVADOS.includes(subdominio)) {
    return null
  }

  return {
    subdominio,
    mode: isLinktree ? 'linktree' : 'web'
  }
}

/**
 * Detecta si el hostname actual corresponde a una tienda o linktree por subdominio.
 * @returns {{ subdominio: string, mode: 'web' | 'linktree' } | null}
 */
export function getHostnameSubdomainInfo() {
  if (typeof window === 'undefined') return null

  const hostname = window.location.hostname
  if (!hostname || hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return null
  }

  // Soporte para subdominio en localhost: tienda.localhost o tienda-link.localhost
  if (hostname.endsWith('.localhost')) {
    const parts = hostname.split('.')
    if (parts.length > 1) {
      return parseSubdomainLabel(parts[0])
    }
    return null
  }

  // Si está desplegado en una plataforma de hosting (proyecto.vercel.app o worker.cuenta.workers.dev)
  const platformMatch = PLATFORM_HOSTS.find(p => hostname.endsWith('.' + p) || hostname === p)
  if (platformMatch) {
    const hostWithoutPlatform = hostname.slice(0, -(platformMatch.length + 1))
    if (!hostWithoutPlatform) return null

    const parts = hostWithoutPlatform.split('.')
    // workers.dev usa <worker>.<cuenta>.workers.dev (2 segmentos base); el resto usa 1 (<proyecto>.vercel.app)
    const minPlatformParts = platformMatch === 'workers.dev' ? 2 : 1
    if (parts.length > minPlatformParts) {
      return parseSubdomainLabel(parts[0])
    }
    return null
  }

  // Dominio principal (ej. wanterz.com vs mitienda.wanterz.com o mitienda-link.wanterz.com)
  const parts = hostname.split('.')
  if (parts.length >= 3) {
    return parseSubdomainLabel(parts[0])
  }

  return null
}

/**
 * Devuelve únicamente el slug de la tienda para el hostname actual (o null si es dominio principal).
 * @returns {string|null}
 */
export function getHostnameSubdomain() {
  return getHostnameSubdomainInfo()?.subdominio || null
}

export function isWanterzHost() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname.toLowerCase()
  return host === PRIMARY_DOMAIN || host.endsWith('.' + PRIMARY_DOMAIN)
}

export function buildPublicStoreLinks(subdominio = '') {
  const slug = generarSubdominioEmpresa(subdominio) || 'wanter'
  return {
    slug,
    webHost: `${slug}.${PRIMARY_DOMAIN}`,
    linktreeHost: `${slug}-link.${PRIMARY_DOMAIN}`,
    webUrl: `https://${slug}.${PRIMARY_DOMAIN}`,
    linktreeUrl: `https://${slug}-link.${PRIMARY_DOMAIN}`,
    webPath: `/web/${slug}`,
    linktreePath: `/bio/${slug}`
  }
}
