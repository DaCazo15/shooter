import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CATALOGO_CHATS_STORAGE_KEY = 'wanter_catalogo_chats_v1'
const DEMO_CATALOGO_STORAGE_KEY = 'wanter_demo_catalogo_v1'

const DEFAULT_DEMO_CATALOGO = [
  {
    id: 'demo_cat_1',
    titulo: 'Pulsera Perlas Naturales',
    categoria: 'Bisutería',
    descripcion: 'Pulsera hecha a mano con perlas de río y broche bañado en oro.',
    imagen: '',
    precio: 14,
    costo: 5,
    stock: 8,
    variantes: ['Dorado', 'Plateado'],
    destacado: true
  },
  {
    id: 'demo_cat_2',
    titulo: 'Vela Aromática Vainilla',
    categoria: 'Velas',
    descripcion: 'Cera de soya 200g con esencia natural y pabilo de algodón.',
    imagen: '',
    precio: 11,
    costo: 4,
    stock: 12,
    variantes: ['Vainilla', 'Lavanda', 'Canela'],
    destacado: false
  }
]

function leerDemoCatalogo() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return DEFAULT_DEMO_CATALOGO.map((p) => ({ ...p }))
  }
  try {
    const raw = window.localStorage.getItem(DEMO_CATALOGO_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Fallback
  }
  return DEFAULT_DEMO_CATALOGO.map((p) => ({ ...p }))
}

function guardarDemoCatalogo(lista) {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
  try {
    window.localStorage.setItem(DEMO_CATALOGO_STORAGE_KEY, JSON.stringify(lista))
  } catch {
    // Ignorar error de almacenamiento
  }
}

function leerCatalogoChatsLocal() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(CATALOGO_CHATS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function guardarChatCatalogoLocal(productoId, calculoChat) {
  if (!productoId || typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
  try {
    const map = leerCatalogoChatsLocal()
    if (calculoChat) {
      map[String(productoId)] = calculoChat
    } else {
      delete map[String(productoId)]
    }
    window.localStorage.setItem(CATALOGO_CHATS_STORAGE_KEY, JSON.stringify(map))
  } catch {
    // Ignorar error de almacenamiento
  }
}

export function obtenerChatCatalogoLocal(productoId) {
  if (!productoId) return null
  const map = leerCatalogoChatsLocal()
  return map[String(productoId)] || null
}

function adjuntarChatLocal(items = []) {
  const localMap = leerCatalogoChatsLocal()
  return (items || []).map((item) => ({
    ...item,
    calculo_chat: item.calculo_chat || localMap[String(item.id)] || null
  }))
}

export function normalizarVariantes(raw) {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map(v => String(v || '').trim()).filter(Boolean))).slice(0, 20)
  }
  if (typeof raw === 'string') {
    return Array.from(new Set(raw.split(',').map(v => v.trim()).filter(Boolean))).slice(0, 20)
  }
  return []
}

export function useCatalogo(initialUid = null, options = {}) {
  const esPublico = Boolean(options?.publico)
  const catalogo = ref([])
  const cargando = ref(false)
  const errorGuardado = ref(null)
  let realtimeChannel = null

  const getUid = (customUid = null) => resolverUid(customUid, initialUid)

  const cargarCatalogo = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && catalogo.value.length === 0) {
        catalogo.value = adjuntarChatLocal(leerDemoCatalogo())
      }
      cargando.value = false
      return
    }

    if (esPublico) {
      let { data, error } = await supabase.rpc('obtener_catalogo_publico_v2', { p_store_uid: uid })
      if (error) {
        ;({ data, error } = await supabase
          .from('catalogo')
          .select('id, user_id, titulo, categoria, subcategoria, descripcion, imagen, precio, stock, variantes, destacado, codigo_barras, created_at')
          .eq('user_id', uid)
          .order('created_at', { ascending: false }))
      }
      if (error) {
        console.warn('Error cargando catálogo público:', error.message)
      } else {
        catalogo.value = data || []
      }
      cargando.value = false
      return
    }

    await loadCollectionOfflineAware({
      uid,
      collection: 'catalogo',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('catalogo')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
        if (error) throw error
        return adjuntarChatLocal(data || [])
      },
      applyRows: (rows) => {
        catalogo.value = adjuntarChatLocal(rows)
      }
    })
    cargando.value = false
  }

  let syncHandler = null

  const iniciarEscuchaCatalogo = (customUid = null) => {
    detenerEscucha()
    cargando.value = true
    const uid = getUid(customUid)
    if (!uid) {
      cargando.value = false
      return
    }

    cargarCatalogo(uid)

    if (!esPublico && supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('catalogo', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'catalogo', filter: `user_id=eq.${uid}` },
          () => cargarCatalogo(uid)
        )
        .subscribe()

      if (typeof window !== 'undefined') {
        syncHandler = () => cargarCatalogo(uid)
        window.addEventListener('wanter:offline-synced', syncHandler)
      }
    }
  }

  const detenerEscucha = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
    if (syncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', syncHandler)
      syncHandler = null
    }
  }

  const agregarProducto = async (producto, customUid = null) => {
    errorGuardado.value = null
    const uid = getUid(customUid)
    const calculoChat = producto.calculo_chat ?? producto.calculoChat ?? null
    const basePayload = {
      user_id: uid,
      titulo: producto.titulo || 'Sin Título',
      categoria: producto.categoria || 'General',
      subcategoria: String(producto.subcategoria || '').trim(),
      descripcion: producto.descripcion || '',
      imagen: producto.imagen || '',
      precio: parseFloat(producto.precio) || 0,
      costo: parseFloat(producto.costo) || 0,
      stock: parseInt(producto.stock, 10) || 0,
      codigo_barras: String(producto.codigo_barras ?? producto.codigoBarras ?? '').trim(),
      variantes: normalizarVariantes(producto.variantes),
      destacado: !!producto.destacado
    }
    const payload = calculoChat ? { ...basePayload, calculo_chat: calculoChat } : basePayload

    if (!esPublico && supabase && UUID_REGEX.test(uid)) {
      const recordId = generateOfflineUuid()
      const optimistic = { id: recordId, ...payload, created_at: new Date().toISOString() }
      catalogo.value.unshift(optimistic)
      if (calculoChat) guardarChatCatalogoLocal(recordId, calculoChat)

      const { queued, result } = await mutateOfflineAware({
        uid,
        collection: 'catalogo',
        op: 'insert',
        recordId,
        payload,
        localRow: optimistic,
        getSnapshot: () => catalogo.value,
        onlineFn: async () => {
          let { data, error } = await supabase
            .from('catalogo')
            .insert({ id: recordId, ...payload })
            .select()
            .single()
          if (error && (String(error.message || '').includes('calculo_chat') || String(error.message || '').includes('subcategoria'))) {
            const fallbackPayload = { id: recordId, ...basePayload }
            if (String(error.message || '').includes('subcategoria')) delete fallbackPayload.subcategoria
            ;({ data, error } = await supabase.from('catalogo').insert(fallbackPayload).select().single())
          }
          if (error) {
            errorGuardado.value = error.message
            throw error
          }
          const hydrated = data ? { ...data, calculo_chat: data.calculo_chat || calculoChat || null } : optimistic
          const idx = catalogo.value.findIndex(p => p.id === recordId)
          if (idx !== -1) catalogo.value[idx] = hydrated
          return hydrated
        }
      })
      return queued ? optimistic : result
    }

    const localItem = { id: `local_${Date.now()}`, ...payload }
    if (calculoChat) {
      guardarChatCatalogoLocal(localItem.id, calculoChat)
    }
    catalogo.value.unshift(localItem)
    if (DEMO_MODE) {
      const stored = leerDemoCatalogo()
      stored.unshift(localItem)
      guardarDemoCatalogo(stored)
    }
    return localItem
  }

  const actualizarProducto = async (id, datosActualizados, customUid = null) => {
    errorGuardado.value = null
    const uid = getUid(customUid)
    const calculoChat = datosActualizados.calculo_chat ?? datosActualizados.calculoChat
    const basePayload = {
      titulo: datosActualizados.titulo,
      categoria: datosActualizados.categoria || 'General',
      subcategoria: String(datosActualizados.subcategoria || '').trim(),
      descripcion: datosActualizados.descripcion || '',
      imagen: datosActualizados.imagen || '',
      precio: parseFloat(datosActualizados.precio) || 0,
      costo: parseFloat(datosActualizados.costo) || 0,
      stock: parseInt(datosActualizados.stock, 10) || 0,
      codigo_barras: String(datosActualizados.codigo_barras ?? datosActualizados.codigoBarras ?? '').trim(),
      variantes: normalizarVariantes(datosActualizados.variantes),
      destacado: !!datosActualizados.destacado
    }
    const payload = calculoChat !== undefined ? { ...basePayload, calculo_chat: calculoChat } : basePayload

    if (calculoChat !== undefined) {
      guardarChatCatalogoLocal(id, calculoChat)
    }

    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
      const idx = catalogo.value.findIndex(p => p.id === id)
      const optimistic = idx !== -1 ? { ...catalogo.value[idx], ...payload } : { id, ...payload }
      if (idx !== -1) catalogo.value[idx] = optimistic

      await mutateOfflineAware({
        uid,
        collection: 'catalogo',
        op: 'update',
        recordId: id,
        payload,
        localRow: optimistic,
        getSnapshot: () => catalogo.value,
        onlineFn: async () => {
          let { data, error } = await supabase
            .from('catalogo')
            .update(payload)
            .eq('id', id)
            .eq('user_id', uid)
            .select()
            .single()
          if (error && (String(error.message || '').includes('calculo_chat') || String(error.message || '').includes('subcategoria'))) {
            const fallbackPayload = { ...basePayload }
            if (String(error.message || '').includes('subcategoria')) delete fallbackPayload.subcategoria
            ;({ data, error } = await supabase
              .from('catalogo')
              .update(fallbackPayload)
              .eq('id', id)
              .eq('user_id', uid)
              .select()
              .single())
          }
          if (error) {
            errorGuardado.value = error.message
            throw error
          }
          const cIdx = catalogo.value.findIndex(p => p.id === id)
          if (cIdx !== -1 && data) {
            catalogo.value[cIdx] = {
              ...data,
              calculo_chat: data.calculo_chat || (calculoChat !== undefined ? calculoChat : catalogo.value[cIdx]?.calculo_chat || null)
            }
          }
          return data
        }
      })
    } else {
      const idx = catalogo.value.findIndex(p => p.id === id)
      if (idx !== -1) catalogo.value[idx] = { ...catalogo.value[idx], ...payload }
      if (DEMO_MODE) {
        const stored = leerDemoCatalogo()
        const sIdx = stored.findIndex(p => p.id === id)
        if (sIdx !== -1) {
          stored[sIdx] = { ...stored[sIdx], ...payload }
          guardarDemoCatalogo(stored)
        }
      }
    }
  }

  const eliminarProducto = async (id, customUid = null) => {
    errorGuardado.value = null
    const uid = getUid(customUid)
    catalogo.value = catalogo.value.filter(p => p.id !== id)
    guardarChatCatalogoLocal(id, null)
    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
      await mutateOfflineAware({
        uid,
        collection: 'catalogo',
        op: 'delete',
        recordId: id,
        getSnapshot: () => catalogo.value,
        onlineFn: async () => {
          const { error } = await supabase.from('catalogo').delete().eq('id', id).eq('user_id', uid)
          if (error) {
            errorGuardado.value = error.message
            throw error
          }
        }
      })
    }
    if (DEMO_MODE) {
      guardarDemoCatalogo(leerDemoCatalogo().filter(p => p.id !== id))
    }
  }

  const metricasCatalogo = computed(() => {
    const totalItems = catalogo.value.length

    const valorTotalVenta = catalogo.value.reduce((acc, p) => {
      const stock = p.stock && p.stock > 0 ? p.stock : 1
      return acc + (parseFloat(p.precio) || 0) * stock
    }, 0)

    const costoTotalInversion = catalogo.value.reduce((acc, p) => {
      const stock = p.stock && p.stock > 0 ? p.stock : 1
      return acc + (parseFloat(p.costo) || 0) * stock
    }, 0)

    const gananciaProyectada = valorTotalVenta - costoTotalInversion
    const margenGlobal = valorTotalVenta > 0 ? (gananciaProyectada / valorTotalVenta) * 100 : 0

    return {
      totalItems,
      valorTotalVenta,
      costoTotalInversion,
      gananciaProyectada,
      margenGlobal
    }
  })

  return {
    catalogo,
    cargando,
    errorGuardado,
    metricasCatalogo,
    iniciarEscuchaCatalogo,
    detenerEscucha,
    agregarProducto,
    actualizarProducto,
    eliminarProducto
  }
}
