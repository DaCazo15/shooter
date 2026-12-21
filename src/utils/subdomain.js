/**
 * Utilidad para detección y manejo de subdominios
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
  'wanter',
  'auth',
  'mail',
  'static'
]

/**
 * Obtiene el subdominio actual a partir del hostname del navegador.
 * Ignora IPs, localhost puro, dominios base y plataformas de hosting (Vercel, Netlify, Firebase, etc.).
 * @returns {string|null} Nombre del subdominio o null si es dominio principal
 */
export function getHostnameSubdomain() {
  if (typeof window === 'undefined') return null

  const hostname = window.location.hostname
  if (!hostname || hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return null
  }

  // Soporte para subdominio en localhost: tienda.localhost:5173
  if (hostname.endsWith('.localhost')) {
    const parts = hostname.split('.')
    if (parts.length > 1 && !SUBDOMINIOS_RESERVADOS.includes(parts[0].toLowerCase())) {
      return parts[0].toLowerCase()
    }
    return null
  }

  // Si está desplegado en una plataforma de hosting (proyecto.vercel.app)
  const platformMatch = PLATFORM_HOSTS.find(p => hostname.endsWith('.' + p) || hostname === p)
  if (platformMatch) {
    // Si es exactamente la plataforma o subdominio de 1er nivel del hosting (mi-app.vercel.app)
    const hostWithoutPlatform = hostname.slice(0, -(platformMatch.length + 1))
    if (!hostWithoutPlatform) return null

    const parts = hostWithoutPlatform.split('.')
    // workers.dev usa <worker>.<cuenta>.workers.dev (2 segmentos base); el resto usa 1 (<proyecto>.vercel.app)
    const minPlatformParts = platformMatch === 'workers.dev' ? 2 : 1
    if (parts.length > minPlatformParts) {
      const sub = parts[0].toLowerCase()
      if (!SUBDOMINIOS_RESERVADOS.includes(sub)) {
        return sub
      }
    }
    return null
  }

  // Para dominios personalizados estándar (tienda.wanter.com)
  const parts = hostname.split('.')
  if (parts.length >= 3) {
    const sub = parts[0].toLowerCase()
    if (!SUBDOMINIOS_RESERVADOS.includes(sub)) {
      return sub
    }
  }

  return null
}
