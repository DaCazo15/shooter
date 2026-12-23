import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { calcularTotalAbonado, calcularSaldoPendiente } from '../utils/comprobantePedido'
import { useNotificaciones } from './useNotificaciones'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DEMO_WEB_ORDERS_KEY = 'wanter:demo_pedidos_web'
const DEMO_CATALOGO_STORAGE_KEY = 'wanter_demo_catalogo_v1'

function ajustarStockDemoCatalogo(items = [], signo = -1) {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
  if (!Array.isArray(items) || items.length === 0) return
  try {
    const raw = window.localStorage.getItem(DEMO_CATALOGO_STORAGE_KEY)
    if (!raw) return
    const lista = JSON.parse(raw)
    if (!Array.isArray(lista)) return

    for (const item of items) {
      const prodId = String(item.productoId || item.id || '')
      const qty = Math.max(0, parseInt(item.cantidad, 10) || 0)
      if (!prodId || qty <= 0) continue
      const target = lista.find(p => String(p.id) === prodId)
      if (target && typeof target.stock === 'number') {
        target.stock = Math.max(0, target.stock + signo * qty)
      }
    }
    window.localStorage.setItem(DEMO_CATALOGO_STORAGE_KEY, JSON.stringify(lista))
  } catch {
    // Sin acceso a storage
  }
}

function leerPedidosWebDemo() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(DEMO_WEB_ORDERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function guardarPedidosWebDemo(lista) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DEMO_WEB_ORDERS_KEY, JSON.stringify(lista.slice(0, 50)))
  } catch {
    // Sin acceso a storage en entorno restringido
  }
}

function syncDemoOrdersStorage(lista) {
  if (!DEMO_MODE) return
  guardarPedidosWebDemo(lista.filter(p => p.id !== 'demo_ped_1'))
}

export const ESTADOS_TALLER = [
  { id: 'pendiente', label: 'Por iniciar', badgeClass: 'bg-gray-100 text-gray-700' },
  { id: 'en_proceso', label: 'En taller', badgeClass: 'bg-brand-accent-soft text-brand-accent' },
  { id: 'listo', label: 'Listo para entregar', badgeClass: 'bg-brand-primary-soft text-brand-primary' },
  { id: 'entregado', label: 'Entregado', badgeClass: 'bg-emerald-50 text-emerald-700' }
]

const mapRowToPedido = (row) => ({
  id: row.id,
  clienteNombre: row.cliente_nombre ?? row.clienteNombre ?? '',
  clienteTelefono: row.cliente_telefono ?? row.clienteTelefono ?? '',
  descripcion: row.descripcion || '',
  total: Number(row.total) || 0,
  abonos: Array.isArray(row.abonos) ? row.abonos : [],
  estadoTaller: row.estado_taller ?? row.estadoTaller ?? 'pendiente',
  fechaEntrega: row.fecha_entrega ?? row.fechaEntrega ?? '',
  codigoPedido: row.codigo_pedido ?? row.codigoPedido ?? '',
  origen: row.origen ?? 'manual',
  porConfirmar: Boolean(row.por_confirmar ?? row.porConfirmar ?? false),
  items: Array.isArray(row.items) ? row.items : [],
  stockReservado: Boolean(row.stock_reservado ?? row.stockReservado ?? false),
  fechaCreacion: row.created_at ?? row.fechaCreacion ?? ''
})

export function usePedidos() {
  const pedidos = ref([])
  const cargando = ref(false)
  const {
    programarRecordatorioEntrega,
    sincronizarRecordatoriosPedidos,
    verificarRecordatoriosHoy
  } = useNotificaciones()
  let realtimeChannel = null

  const getUid = () => resolverUid()

  let syncHandler = null

  const cargarPedidos = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE) {
        const webDemo = leerPedidosWebDemo()
        if (pedidos.value.length === 0) {
          pedidos.value = [
            ...webDemo,
            {
              id: 'demo_ped_1',
              clienteNombre: 'María González',
              clienteTelefono: '+584121234567',
              descripcion: 'Set 2 pulseras perlas naturales + caja regalo',
              total: 40,
              abonos: [
                { id: 'ab_1', monto: 20, fecha: new Date().toISOString(), nota: 'Anticipo 50%' }
              ],
              estadoTaller: 'en_proceso',
              fechaEntrega: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
              codigoPedido: '',
              origen: 'manual',
              porConfirmar: false,
              fechaCreacion: new Date().toISOString()
            }
          ]
        } else if (webDemo.length > 0) {
          const existentes = new Set(pedidos.value.map(p => p.id))
          const nuevos = webDemo.filter(p => !existentes.has(p.id))
          if (nuevos.length > 0) {
            pedidos.value = [...nuevos, ...pedidos.value]
          }
        }
      }
      cargando.value = false
      sincronizarRecordatoriosPedidos(pedidos.value)
      verificarRecordatoriosHoy({ pedidosList: pedidos.value })
      return
    }

    await loadCollectionOfflineAware({
      uid,
      collection: 'pedidos',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('pedidos')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
        if (error) throw error
        return (data || []).map(mapRowToPedido)
      },
      applyRows: (rows) => {
        pedidos.value = rows.map(mapRowToPedido)
      }
    })
    sincronizarRecordatoriosPedidos(pedidos.value)
    verificarRecordatoriosHoy({ pedidosList: pedidos.value })
    cargando.value = false
  }

  const iniciarEscuchaPedidos = () => {
    detenerEscucha()
    const uid = getUid()
    if (!uid) return

    cargando.value = true
    cargarPedidos(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('pedidos', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'pedidos', filter: `user_id=eq.${uid}` },
          () => cargarPedidos(uid)
        )
        .subscribe()
      if (typeof window !== 'undefined') {
        syncHandler = () => cargarPedidos(uid)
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

  const totalPorCobrar = computed(() =>
    pedidos.value.reduce((acc, p) => acc + calcularSaldoPendiente(p), 0)
  )

  const totalCobradoPedidos = computed(() =>
    pedidos.value.reduce((acc, p) => acc + calcularTotalAbonado(p), 0)
  )

  const pedidosActivos = computed(() =>
    pedidos.value.filter(p => p.estadoTaller !== 'entregado').length
  )

  const crearPedido = async (datos, registrarMovimientoFn = null) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    const totalNum = parseFloat(datos.total) || 0
    const abonoInicialNum = Math.min(totalNum, Math.max(0, parseFloat(datos.abonoInicial) || 0))

    const abonos = abonoInicialNum > 0
      ? [{
          id: `ab_${Date.now()}`,
          monto: abonoInicialNum,
          fecha: new Date().toISOString(),
          nota: 'Anticipo inicial',
          cuentaId: datos.cuentaId || ''
        }]
      : []

    const payload = {
      cliente_nombre: datos.clienteNombre?.trim() || 'Cliente',
      cliente_telefono: datos.clienteTelefono?.trim() || '',
      descripcion: datos.descripcion?.trim() || '',
      total: totalNum,
      abonos,
      estado_taller: datos.estadoTaller || 'pendiente',
      fecha_entrega: datos.fechaEntrega || null
    }

    let pedidoCreado
    if (supabase && UUID_REGEX.test(uid)) {
      const recordId = generateOfflineUuid()
      const optimistic = mapRowToPedido({
        id: recordId,
        ...payload,
        created_at: new Date().toISOString()
      })
      pedidos.value.unshift(optimistic)
      pedidoCreado = optimistic

      await mutateOfflineAware({
        uid,
        collection: 'pedidos',
        op: 'insert',
        recordId,
        payload,
        localRow: optimistic,
        getSnapshot: () => pedidos.value,
        onlineFn: async () => {
          const { data, error } = await supabase
            .from('pedidos')
            .insert({ id: recordId, user_id: uid, ...payload })
            .select()
            .single()
          if (error) throw error
          const hydrated = mapRowToPedido(data)
          const idx = pedidos.value.findIndex(p => p.id === recordId)
          if (idx !== -1) pedidos.value[idx] = hydrated
          pedidoCreado = hydrated
          return hydrated
        }
      })
    } else {
      pedidoCreado = mapRowToPedido({
        id: `local_ped_${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString()
      })
      pedidos.value.unshift(pedidoCreado)
      syncDemoOrdersStorage(pedidos.value)
    }

    if (pedidoCreado.fechaEntrega) {
      programarRecordatorioEntrega(pedidoCreado)
    }

    if (abonoInicialNum > 0 && datos.cuentaId && typeof registrarMovimientoFn === 'function') {
      await registrarMovimientoFn({
        cuentaId: datos.cuentaId,
        tipo: 'ingreso',
        monto: abonoInicialNum,
        concepto: `Anticipo pedido: ${pedidoCreado.clienteNombre}`,
        categoria: 'Abono de pedido'
      })
    }
  }

  const registrarAbono = async (pedidoId, { monto, nota = '', cuentaId = '' }, registrarMovimientoFn = null) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    const pedido = pedidos.value.find(p => p.id === pedidoId)
    if (!pedido) throw new Error('Pedido no encontrado')

    const montoNum = Math.max(0, parseFloat(monto) || 0)
    if (montoNum <= 0) throw new Error('El monto del abono debe ser mayor a 0')

    const nuevoAbono = {
      id: `ab_${Date.now()}`,
      monto: montoNum,
      fecha: new Date().toISOString(),
      nota: nota?.trim() || 'Abono registrado',
      cuentaId
    }

    const abonosActualizados = [...(pedido.abonos || []), nuevoAbono]
    pedido.abonos = abonosActualizados

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      await mutateOfflineAware({
        uid,
        collection: 'pedidos',
        op: 'update',
        recordId: pedidoId,
        payload: { abonos: abonosActualizados },
        localRow: { ...pedido },
        getSnapshot: () => pedidos.value,
        onlineFn: async () => {
          const { error } = await supabase
            .from('pedidos')
            .update({ abonos: abonosActualizados })
            .eq('id', pedidoId)
            .eq('user_id', uid)
          if (error) throw error
        }
      })
    } else {
      syncDemoOrdersStorage(pedidos.value)
    }

    if (cuentaId && typeof registrarMovimientoFn === 'function') {
      await registrarMovimientoFn({
        cuentaId,
        tipo: 'ingreso',
        monto: montoNum,
        concepto: `Abono pedido: ${pedido.clienteNombre}`,
        categoria: 'Abono de pedido'
      })
    }
  }

  const cambiarEstadoTaller = async (pedidoId, estadoTaller) => {
    const uid = getUid()
    if (!uid) return

    const pedido = pedidos.value.find(p => p.id === pedidoId)
    if (pedido) pedido.estadoTaller = estadoTaller

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      await mutateOfflineAware({
        uid,
        collection: 'pedidos',
        op: 'update',
        recordId: pedidoId,
        payload: { estado_taller: estadoTaller },
        localRow: pedido ? { ...pedido } : { id: pedidoId, estadoTaller },
        getSnapshot: () => pedidos.value,
        onlineFn: async () => {
          const { error } = await supabase
            .from('pedidos')
            .update({ estado_taller: estadoTaller })
            .eq('id', pedidoId)
            .eq('user_id', uid)
          if (error) throw error
        }
      })
    } else {
      syncDemoOrdersStorage(pedidos.value)
    }
  }

  const eliminarPedido = async (pedidoId) => {
    const uid = getUid()
    if (!uid || !confirm('¿Eliminar este pedido?')) return

    const pedido = pedidos.value.find(p => p.id === pedidoId)
    pedidos.value = pedidos.value.filter(p => p.id !== pedidoId)

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      await mutateOfflineAware({
        uid,
        collection: 'pedidos',
        op: 'delete',
        recordId: pedidoId,
        getSnapshot: () => pedidos.value,
        onlineFn: async () => {
          const { error } = await supabase.from('pedidos').delete().eq('id', pedidoId).eq('user_id', uid)
          if (error) throw error
        }
      })
    } else {
      if (pedido?.stockReservado && pedido?.estadoTaller !== 'entregado') {
        ajustarStockDemoCatalogo(pedido.items, 1)
      }
      syncDemoOrdersStorage(pedidos.value)
    }
  }

  const confirmarPedidoWeb = async (pedidoId) => {
    const uid = getUid()
    if (!uid) return

    const pedido = pedidos.value.find(p => p.id === pedidoId)
    if (pedido) {
      pedido.porConfirmar = false
      if (pedido.estadoTaller === 'pendiente') {
        pedido.estadoTaller = 'en_proceso'
      }
    }

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      await mutateOfflineAware({
        uid,
        collection: 'pedidos',
        op: 'update',
        recordId: pedidoId,
        payload: { por_confirmar: false, estado_taller: 'en_proceso' },
        localRow: pedido ? { ...pedido } : { id: pedidoId, porConfirmar: false, estadoTaller: 'en_proceso' },
        getSnapshot: () => pedidos.value,
        onlineFn: async () => {
          const { error } = await supabase
            .from('pedidos')
            .update({ por_confirmar: false, estado_taller: 'en_proceso' })
            .eq('id', pedidoId)
            .eq('user_id', uid)
          if (error) throw error
        }
      })
    } else {
      const actualizados = leerPedidosWebDemo().map(p =>
        p.id === pedidoId
          ? { ...p, porConfirmar: false, estadoTaller: p.estadoTaller === 'pendiente' ? 'en_proceso' : p.estadoTaller }
          : p
      )
      guardarPedidosWebDemo(actualizados)
    }
  }

  const registrarPedidoWeb = async ({
    storeUid = '',
    clienteNombre = '',
    clienteTelefono = '',
    items = [],
    nota = ''
  } = {}) => {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('El carrito está vacío')
    }

    const payloadItems = items.map(item => ({
      productoId: item.id,
      titulo: item.titulo || 'Producto',
      cantidad: Number(item.cantidad) || 1,
      precio: Number(item.precio) || 0,
      variante: item.variante || ''
    }))

    if (supabase && UUID_REGEX.test(storeUid)) {
      const { data, error } = await supabase.rpc('crear_pedido_web', {
        p_store_uid: storeUid,
        p_cliente_nombre: clienteNombre || 'Cliente Web',
        p_cliente_telefono: clienteTelefono || '',
        p_items: payloadItems,
        p_nota: nota || ''
      })
      if (error) throw error
      return data
    }

    ajustarStockDemoCatalogo(payloadItems, -1)

    const codigo = `WNT-${String(Date.now()).slice(-4)}`
    const total = items.reduce(
      (acc, item) => acc + (Number(item.precio) || 0) * (Number(item.cantidad) || 1),
      0
    )
    const lineas = items.map(item => {
      const qty = Number(item.cantidad) || 1
      const sub = (Number(item.precio) || 0) * qty
      const varTxt = item.variante ? ` [${item.variante}]` : ''
      return `${qty}x ${item.titulo}${varTxt} ($${sub.toFixed(2)})`
    })
    const descripcion = nota?.trim()
      ? `${lineas.join(' · ')} | Nota: ${nota.trim()}`
      : lineas.join(' · ')

    const demoOrder = {
      id: `demo_web_${Date.now()}`,
      clienteNombre: String(clienteNombre || '').trim() || 'Cliente Web',
      clienteTelefono: String(clienteTelefono || '').trim(),
      descripcion,
      total: Number(total.toFixed(2)),
      abonos: [],
      estadoTaller: 'pendiente',
      fechaEntrega: '',
      codigoPedido: codigo,
      origen: 'web',
      porConfirmar: true,
      items: payloadItems,
      stockReservado: true,
      fechaCreacion: new Date().toISOString()
    }

    const prev = leerPedidosWebDemo()
    guardarPedidosWebDemo([demoOrder, ...prev])
    pedidos.value.unshift(demoOrder)

    return { id: demoOrder.id, codigo, total: demoOrder.total }
  }

  return {
    pedidos,
    cargando,
    totalPorCobrar,
    totalCobradoPedidos,
    pedidosActivos,
    iniciarEscuchaPedidos,
    detenerEscucha,
    crearPedido,
    registrarAbono,
    cambiarEstadoTaller,
    confirmarPedidoWeb,
    registrarPedidoWeb,
    eliminarPedido
  }
}
