import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { calcularTotalAbonado, calcularSaldoPendiente } from '../utils/comprobantePedido'
import { useNotificaciones } from './useNotificaciones'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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
  fechaCreacion: row.created_at ?? row.fechaCreacion ?? ''
})

export function usePedidos() {
  const pedidos = ref([])
  const cargando = ref(false)
  const { programarRecordatorioEntrega } = useNotificaciones()
  let realtimeChannel = null

  const getUid = () => resolverUid()

  const cargarPedidos = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && pedidos.value.length === 0) {
        pedidos.value = [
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
            fechaCreacion: new Date().toISOString()
          }
        ]
      }
      cargando.value = false
      return
    }

    const { data, error } = await supabase
      .from('pedidos')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('Error cargando pedidos:', error.message)
    } else {
      pedidos.value = (data || []).map(mapRowToPedido)
    }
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
    }
  }

  const detenerEscucha = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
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
      const { data, error } = await supabase
        .from('pedidos')
        .insert({ user_id: uid, ...payload })
        .select()
        .single()
      if (error) throw error
      pedidoCreado = mapRowToPedido(data)
      if (!pedidos.value.some(p => p.id === pedidoCreado.id)) {
        pedidos.value.unshift(pedidoCreado)
      }
    } else {
      pedidoCreado = mapRowToPedido({
        id: `local_ped_${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString()
      })
      pedidos.value.unshift(pedidoCreado)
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

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      const { error } = await supabase
        .from('pedidos')
        .update({ abonos: abonosActualizados })
        .eq('id', pedidoId)
        .eq('user_id', uid)
      if (error) throw error
    }
    pedido.abonos = abonosActualizados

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

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      const { error } = await supabase
        .from('pedidos')
        .update({ estado_taller: estadoTaller })
        .eq('id', pedidoId)
        .eq('user_id', uid)
      if (error) throw error
    }
    const pedido = pedidos.value.find(p => p.id === pedidoId)
    if (pedido) pedido.estadoTaller = estadoTaller
  }

  const eliminarPedido = async (pedidoId) => {
    const uid = getUid()
    if (!uid || !confirm('¿Eliminar este pedido?')) return

    if (supabase && UUID_REGEX.test(uid) && !String(pedidoId).startsWith('local_') && !String(pedidoId).startsWith('demo_')) {
      const { error } = await supabase.from('pedidos').delete().eq('id', pedidoId).eq('user_id', uid)
      if (error) throw error
    }
    pedidos.value = pedidos.value.filter(p => p.id !== pedidoId)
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
    eliminarPedido
  }
}
