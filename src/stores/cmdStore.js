import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { DEFAULT_STORE_THEME_ID, getStoreTheme } from '../config/storeThemes'
import { DEFAULT_AVATAR_URL } from '../utils/constants'
import { generarSubdominioEmpresa, sanitizeBusinessName } from '../utils/subdomain'

export const DEFAULT_BLOQUES_WEB = [
  {
    id: 'cinta',
    tipo: 'Cinta Superior Informativa',
    icono: 'bi bi-megaphone',
    activo: true,
    orden: 1,
    contenido: {
      texto: 'Envíos a todo el país. Consulta disponibilidad y pedidos personalizados vía WhatsApp.',
      bgColor: '#18181B',
      textColor: '#F9F9F6',
      link: ''
    }
  },
  {
    id: 'hero',
    tipo: 'Hero Principal (Portada)',
    icono: 'bi bi-stars',
    activo: true,
    orden: 2,
    contenido: {
      titulo: 'Piezas que cuentan historias',
      subtitulo: 'Diseño exclusivo, acabados de calidad y empaque especial para tus momentos inolvidables.',
      textoBoton: 'Ver Catálogo Exclusivo',
      enlaceBoton: '#catalogo',
      mostrarBotonWhatsApp: true,
      textoWhatsApp: 'Hablar por WhatsApp',
      imagenFondo: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
      overlayOscuro: true
    }
  },
  {
    id: 'carrusel',
    tipo: 'Colección Destacada',
    icono: 'bi bi-grid-1x2',
    activo: true,
    orden: 3,
    contenido: {
      titulo: 'Lo más vendido de la temporada',
      subtitulo: 'Nuestras creaciones favoritas seleccionadas para ti',
      limiteItems: 4
    }
  },
  {
    id: 'catalogo',
    tipo: 'Catálogo de Productos',
    icono: 'bi bi-bag-heart',
    activo: true,
    orden: 4,
    contenido: {
      titulo: 'Explora nuestra colección',
      mostrarFiltros: true,
      mostrarBuscador: true,
      columnas: 3
    }
  },
  {
    id: 'cta',
    tipo: 'Sección de Contacto y Pedidos Especiales',
    icono: 'bi bi-chat-quote',
    activo: true,
    orden: 5,
    contenido: {
      titulo: '¿Buscas un diseño personalizado?',
      descripcion: 'Creamos piezas únicas bajo encargo para eventos especiales, bodas o regalos corporativos.',
      textoBoton: 'Solicitar Cotización',
      enlaceBoton: 'https://wa.me/',
      fondoColor: '#F2F1EC'
    }
  }
]

export const DEFAULT_LINKTREE_ENLACES = [
  {
    id: '1',
    titulo: 'Catálogo de Productos',
    etiqueta: 'Ver Colección Completa',
    url: '#catalogo',
    icono: 'bi bi-bag-heart',
    activo: true,
    destacado: true
  },
  {
    id: '2',
    titulo: 'Atención al Cliente WhatsApp',
    etiqueta: 'Chatear con una Asesora',
    url: 'https://wa.me/',
    icono: 'bi bi-whatsapp',
    activo: true,
    destacado: false
  },
  {
    id: '3',
    titulo: 'Instagram Oficial',
    etiqueta: 'Síguenos en Instagram',
    url: 'https://instagram.com/',
    icono: 'bi bi-instagram',
    activo: true,
    destacado: false
  },
  {
    id: '4',
    titulo: 'TikTok Store',
    etiqueta: 'Mira nuestros procesos en TikTok',
    url: 'https://tiktok.com/',
    icono: 'bi bi-tiktok',
    activo: true,
    destacado: false
  }
]

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const DEMO_UID = 'demo-user-1'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const useCmdStore = defineStore('cmd', () => {
  const modoActual = ref('web')
  const tipoSitio = ref('landing') // 'landing' | 'ecommerce'
  const ownerUid = ref(DEMO_MODE ? DEMO_UID : '')
  const temaId = ref(DEFAULT_STORE_THEME_ID)

  const subdominio = ref('wanter')
  const tituloSitio = ref('Wanter Atelier')
  const descripcion = ref('Tienda de creaciones y piezas de diseño.')
  const bloquesWeb = ref([...DEFAULT_BLOQUES_WEB])

  const linktree = ref({
    titulo: 'Wanter Atelier',
    tituloPerfil: 'Wanter Atelier',
    bio: 'Piezas de diseño hechas con dedicación.',
    biografia: 'Piezas de diseño hechas con dedicación.',
    avatarUrl: DEFAULT_AVATAR_URL,
    colorFondo: '#18181B',
    colorBoton: '#2D5A4C',
    colorTextoBoton: '#F9F9F6',
    estiloBotones: 'rounded-xl',
    enlaces: [...DEFAULT_LINKTREE_ENLACES]
  })

  const footerConfig = ref({
    mostrarRedes: true,
    mostrarTerminos: true,
    mostrarPoliticas: true,
    textoCopyright: '© 2026 Wanter Atelier. Todos los derechos reservados.'
  })

  const cargando = ref(false)
  const guardando = ref(false)

  const cambiarModo = (modo) => {
    modoActual.value = modo
  }

  const cambiarTipoSitio = (tipo) => {
    tipoSitio.value = tipo === 'ecommerce' ? 'ecommerce' : 'landing'
  }

  const actualizarNombreEmpresa = (nombre, { syncTitulo = true } = {}) => {
    const limpio = sanitizeBusinessName(nombre)
    if (syncTitulo) {
      tituloSitio.value = limpio
    }
    const slug = generarSubdominioEmpresa(limpio)
    subdominio.value = slug || 'mi-tienda'
  }

  const sincronizarDesdeEmpresa = async (nombreEmpresa, userId = '') => {
    const limpio = sanitizeBusinessName(nombreEmpresa, { trim: true })
    if (!limpio || limpio === 'Mi Negocio') return
    tituloSitio.value = limpio
    subdominio.value = generarSubdominioEmpresa(limpio) || 'mi-tienda'
    if (userId) {
      await guardarEnFirestore(userId)
    }
  }

  const aplicarTemaPreset = (nuevoTemaId) => {
    const preset = getStoreTheme(nuevoTemaId)
    temaId.value = preset.id

    linktree.value.colorFondo = preset.linktree.colorFondo
    linktree.value.colorBoton = preset.linktree.colorBoton
    linktree.value.colorTextoBoton = preset.linktree.colorTextoBoton

    const bloqueCinta = bloquesWeb.value.find(b => b.id === 'cinta')
    if (bloqueCinta?.contenido) {
      bloqueCinta.contenido.bgColor = preset.colors.ink
      bloqueCinta.contenido.textColor = preset.colors.bg
    }

    const bloqueCta = bloquesWeb.value.find(b => b.id === 'cta')
    if (bloqueCta?.contenido) {
      bloqueCta.contenido.fondoColor = preset.colors.surfaceAlt
    }
  }

  const toggleBloqueWeb = (id) => {
    const bloque = bloquesWeb.value.find(b => b.id === id)
    if (bloque) bloque.activo = !bloque.activo
  }

  const moverBloqueWeb = (indiceOrigen, direccion) => {
    const nuevoIndice = indiceOrigen + direccion
    if (nuevoIndice < 0 || nuevoIndice >= bloquesWeb.value.length) return
    const elemento = bloquesWeb.value.splice(indiceOrigen, 1)[0]
    bloquesWeb.value.splice(nuevoIndice, 0, elemento)
    bloquesWeb.value.forEach((b, idx) => { b.orden = idx + 1 })
  }

  const actualizarContenidoBloque = (id, nuevoContenido) => {
    const bloque = bloquesWeb.value.find(b => b.id === id)
    if (bloque) {
      bloque.contenido = { ...bloque.contenido, ...nuevoContenido }
    }
  }

  const agregarEnlaceLinktree = () => {
    linktree.value.enlaces.push({
      id: Date.now().toString(),
      titulo: 'Nuevo Enlace',
      icono: 'bi bi-link-45deg',
      etiqueta: 'Nuevo Enlace',
      url: 'https://',
      activo: true
    })
  }

  const eliminarEnlaceLinktree = (index) => {
    linktree.value.enlaces.splice(index, 1)
  }

  const normalizarLinktree = (rawLinktree = {}) => {
    const lt = { ...rawLinktree }
    if (lt.titulo && !lt.tituloPerfil) lt.tituloPerfil = lt.titulo
    if (lt.tituloPerfil && !lt.titulo) lt.titulo = lt.tituloPerfil
    if (lt.bio && !lt.biografia) lt.biografia = lt.bio
    if (lt.biografia && !lt.bio) lt.bio = lt.biografia
    return lt
  }

  const aplicarDatosSitio = (docId, data = {}) => {
    ownerUid.value = docId
    const tipoDetectado = data.tipo_sitio || data.tipoSitio || data.footer_config?.tipoSitio
    if (tipoDetectado) tipoSitio.value = tipoDetectado === 'ecommerce' ? 'ecommerce' : 'landing'
    if (data.tema_id || data.temaId) temaId.value = data.tema_id || data.temaId
    if (data.subdominio) subdominio.value = data.subdominio
    if (data.titulo_sitio || data.tituloSitio) tituloSitio.value = data.titulo_sitio || data.tituloSitio
    if (data.descripcion !== undefined) descripcion.value = data.descripcion
    if (Array.isArray(data.bloques_web) && data.bloques_web.length) bloquesWeb.value = data.bloques_web
    if (data.linktree && Object.keys(data.linktree).length) linktree.value = normalizarLinktree(data.linktree)
    if (data.footer_config && Object.keys(data.footer_config).length) {
      const footerLimpio = { ...data.footer_config }
      delete footerLimpio.tipoSitio
      footerConfig.value = footerLimpio
    }
  }

  const guardarEnFirestore = async (userId = '') => {
    let validUserId = (userId && typeof userId === 'string' && userId.trim()) ? userId.trim() : ''
    if (!validUserId && DEMO_MODE) validUserId = DEMO_UID
    if (!validUserId) return false

    guardando.value = true
    ownerUid.value = validUserId

    try {
      if (supabase && UUID_REGEX.test(validUserId)) {
        const computedSlug = generarSubdominioEmpresa(tituloSitio.value || subdominio.value) || 'mi-tienda'
        subdominio.value = computedSlug
        const buildPayload = (slugValue) => ({
          user_id: validUserId,
          tema_id: temaId.value || DEFAULT_STORE_THEME_ID,
          subdominio: slugValue,
          titulo_sitio: sanitizeBusinessName(tituloSitio.value || '', { trim: true }),
          descripcion: descripcion.value || '',
          bloques_web: bloquesWeb.value || [],
          linktree: linktree.value || {},
          footer_config: {
            ...(footerConfig.value || {}),
            tipoSitio: tipoSitio.value
          },
          updated_at: new Date().toISOString()
        })

        const upsertSitio = async (payload) => {
          let { error } = await supabase.from('sitios_cmd').upsert({
            ...payload,
            tipo_sitio: tipoSitio.value
          })
          if (error && String(error.message || '').includes('tipo_sitio')) {
            ;({ error } = await supabase.from('sitios_cmd').upsert(payload))
          }
          return error
        }

        let error = await upsertSitio(buildPayload(computedSlug))
        if (error && error.code === '23505') {
          const fallbackSlug = `${computedSlug}-${validUserId.slice(0, 4).toLowerCase()}`
          subdominio.value = fallbackSlug
          error = await upsertSitio(buildPayload(fallbackSlug))
        }
        if (error) throw error
      }
      return true
    } catch (e) {
      console.warn('Guardado en Supabase no disponible, guardado localmente:', e.message)
      return true
    } finally {
      guardando.value = false
    }
  }

  const cargarDeFirestore = async (userIdOrSubdominio = '') => {
    let target = (userIdOrSubdominio && typeof userIdOrSubdominio === 'string' && userIdOrSubdominio.trim())
      ? userIdOrSubdominio.trim()
      : ''
    if (!target && DEMO_MODE) target = DEMO_UID
    if (!target) return

    cargando.value = true
    try {
      if (supabase) {
        const queryCol = UUID_REGEX.test(target) ? 'user_id' : 'subdominio'
        const { data, error } = await supabase
          .from('sitios_cmd')
          .select('*')
          .eq(queryCol, target)
          .maybeSingle()

        if (!error && data) {
          aplicarDatosSitio(data.user_id, data)
          return
        }
      }
      ownerUid.value = target
    } catch (e) {
      console.warn('Error cargando configuración, usando fallback local:', e.message)
      ownerUid.value = target
    } finally {
      cargando.value = false
    }
  }

  return {
    modoActual,
    tipoSitio,
    ownerUid,
    temaId,
    subdominio,
    tituloSitio,
    descripcion,
    bloquesWeb,
    linktree,
    footerConfig,
    cargando,
    guardando,
    cambiarModo,
    cambiarTipoSitio,
    actualizarNombreEmpresa,
    sincronizarDesdeEmpresa,
    aplicarTemaPreset,
    toggleBloqueWeb,
    moverBloqueWeb,
    actualizarContenidoBloque,
    agregarEnlaceLinktree,
    eliminarEnlaceLinktree,
    guardarEnFirestore,
    cargarDeFirestore
  }
}, {
  persist: true
})
