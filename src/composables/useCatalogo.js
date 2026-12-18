import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function normalizarVariantes(raw) {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map(v => String(v || '').trim()).filter(Boolean))).slice(0, 20)
  }
  if (typeof raw === 'string') {
    return Array.from(new Set(raw.split(',').map(v => v.trim()).filter(Boolean))).slice(0, 20)
  }
  return []
}

export function useCatalogo(initialUid = null) {
  const catalogo = ref([])
  const cargando = ref(false)
  const errorGuardado = ref(null)
  let realtimeChannel = null

  const getUid = (customUid = null) => resolverUid(customUid, initialUid)

  const cargarCatalogo = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && catalogo.value.length === 0) {
        catalogo.value = [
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
      }
      cargando.value = false
      return
    }
    const { data, error } = await supabase
      .from('catalogo')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('Error cargando catálogo:', error.message)
    } else {
      catalogo.value = data || []
    }
    cargando.value = false
  }

  const iniciarEscuchaCatalogo = (customUid = null) => {
    detenerEscucha()
    cargando.value = true
    const uid = getUid(customUid)
    if (!uid) {
      cargando.value = false
      return
    }

    cargarCatalogo(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('catalogo', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'catalogo', filter: `user_id=eq.${uid}` },
          () => cargarCatalogo(uid)
        )
        .subscribe()
    }
  }

  const detenerEscucha = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
  }

  const agregarProducto = async (producto, customUid = null) => {
    errorGuardado.value = null
    const uid = getUid(customUid)
    const payload = {
      user_id: uid,
      titulo: producto.titulo || 'Sin Título',
      categoria: producto.categoria || 'General',
      descripcion: producto.descripcion || '',
      imagen: producto.imagen || '',
      precio: parseFloat(producto.precio) || 0,
      costo: parseFloat(producto.costo) || 0,
      stock: parseInt(producto.stock, 10) || 0,
      codigo_barras: String(producto.codigo_barras ?? producto.codigoBarras ?? '').trim(),
      variantes: normalizarVariantes(producto.variantes),
      destacado: !!producto.destacado
    }

    if (supabase && UUID_REGEX.test(uid)) {
      const { data, error } = await supabase.from('catalogo').insert(payload).select().single()
      if (error) {
        errorGuardado.value = error.message
        throw error
      }
      if (data && !catalogo.value.some(p => p.id === data.id)) {
        catalogo.value.unshift(data)
      }
      return data
    }

    const localItem = { id: `local_${Date.now()}`, ...payload }
    catalogo.value.unshift(localItem)
    return localItem
  }

  const actualizarProducto = async (id, datosActualizados, customUid = null) => {
    errorGuardado.value = null
    const uid = getUid(customUid)
    const payload = {
      titulo: datosActualizados.titulo,
      categoria: datosActualizados.categoria || 'General',
      descripcion: datosActualizados.descripcion || '',
      imagen: datosActualizados.imagen || '',
      precio: parseFloat(datosActualizados.precio) || 0,
      costo: parseFloat(datosActualizados.costo) || 0,
      stock: parseInt(datosActualizados.stock, 10) || 0,
      codigo_barras: String(datosActualizados.codigo_barras ?? datosActualizados.codigoBarras ?? '').trim(),
      variantes: normalizarVariantes(datosActualizados.variantes),
      destacado: !!datosActualizados.destacado
    }

    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
      const { data, error } = await supabase
        .from('catalogo')
        .update(payload)
        .eq('id', id)
        .eq('user_id', uid)
        .select()
        .single()
      if (error) {
        errorGuardado.value = error.message
        throw error
      }
      const idx = catalogo.value.findIndex(p => p.id === id)
      if (idx !== -1 && data) catalogo.value[idx] = data
    } else {
      const idx = catalogo.value.findIndex(p => p.id === id)
      if (idx !== -1) catalogo.value[idx] = { ...catalogo.value[idx], ...payload }
    }
  }

  const eliminarProducto = async (id, customUid = null) => {
    errorGuardado.value = null
    const uid = getUid(customUid)
    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
      const { error } = await supabase.from('catalogo').delete().eq('id', id).eq('user_id', uid)
      if (error) {
        errorGuardado.value = error.message
        throw error
      }
    }
    catalogo.value = catalogo.value.filter(p => p.id !== id)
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
