import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const mapRowToCuenta = (row) => ({
  id: row.id,
  uid: row.user_id || row.uid,
  nombre: row.nombre,
  moneda: row.moneda || 'USD',
  saldoInicial: Number(row.saldo_inicial ?? row.saldoInicial) || 0,
  saldoActual: Number(row.saldo_actual ?? row.saldoActual) || 0
})

const mapRowToMovimiento = (row) => ({
  id: row.id,
  cuentaId: row.cuenta_id || row.cuentaId,
  cuentaNombre: row.cuenta_nombre || row.cuentaNombre || '',
  moneda: row.moneda || 'USD',
  tipo: row.tipo,
  monto: Number(row.monto) || 0,
  concepto: row.concepto || '',
  categoria: row.categoria || 'General',
  categoriaTributaria: row.categoria_tributaria ?? row.categoriaTributaria ?? 'general',
  ivaPorcentaje: Number(row.iva_porcentaje ?? row.ivaPorcentaje) || 0,
  ivaMonto: Number(row.iva_monto ?? row.ivaMonto) || 0,
  subtotal: Number(row.subtotal) || Number(row.monto) || 0,
  comprobanteNro: row.comprobante_nro ?? row.comprobanteNro ?? '',
  fecha: row.fecha
})

export function useCuentas() {
  const cuentas = ref([])
  const movimientos = ref([])
  const cargando = ref(false)
  const errorGuardado = ref(null)
  let cuentasChannel = null
  let movsChannel = null

  const monedasDisponibles = [
    { label: 'Dólar ($)', value: 'USD' },
    { label: 'Bolívar (Bs.)', value: 'VES' },
    { label: 'Euro (€)', value: 'EUR' },
    { label: 'Peso Colombiano ($)', value: 'COP' },
    { label: 'Peso Mexicano ($)', value: 'MXN' }
  ]

  const getUid = () => resolverUid()

  const fetchCuentas = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && cuentas.value.length === 0) {
        cuentas.value = [
          { id: 'local_demo_usd', uid, nombre: 'Caja Principal USD', moneda: 'USD', saldoInicial: 150, saldoActual: 150 }
        ]
      }
      cargando.value = false
      return
    }
    const { data, error } = await supabase
      .from('cuentas')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error cargando cuentas:', error.message)
    } else {
      cuentas.value = (data || []).map(mapRowToCuenta)
    }
    cargando.value = false
  }

  const fetchMovimientos = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) return
    const { data, error } = await supabase
      .from('movimientos_caja')
      .select('*')
      .eq('user_id', uid)
      .order('fecha', { ascending: false })
      .limit(200)

    if (!error) {
      movimientos.value = (data || []).map(mapRowToMovimiento)
    }
  }

  const cargarCuentas = () => {
    const uid = getUid()
    if (!uid) return () => {}

    if (cuentasChannel && supabase) {
      supabase.removeChannel(cuentasChannel)
      cuentasChannel = null
    }

    cargando.value = true
    fetchCuentas(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      cuentasChannel = supabase
        .channel(uniqueChannelName('cuentas', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'cuentas', filter: `user_id=eq.${uid}` },
          () => fetchCuentas(uid)
        )
        .subscribe()
    }

    return () => {
      if (cuentasChannel && supabase) {
        supabase.removeChannel(cuentasChannel)
        cuentasChannel = null
      }
    }
  }

  const cargarMovimientos = () => {
    const uid = getUid()
    if (!uid) return () => {}

    if (movsChannel && supabase) {
      supabase.removeChannel(movsChannel)
      movsChannel = null
    }

    fetchMovimientos(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      movsChannel = supabase
        .channel(uniqueChannelName('movimientos', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'movimientos_caja', filter: `user_id=eq.${uid}` },
          () => fetchMovimientos(uid)
        )
        .subscribe()
    }

    return () => {
      if (movsChannel && supabase) {
        supabase.removeChannel(movsChannel)
        movsChannel = null
      }
    }
  }

  const guardarCuenta = async ({ id, nombre, moneda, saldoInicial = 0 }) => {
    errorGuardado.value = null
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    cargando.value = true
    const saldoNum = parseFloat(saldoInicial) || 0

    try {
      if (supabase && UUID_REGEX.test(uid) && (!id || !String(id).startsWith('local_'))) {
        if (id) {
          const { data, error } = await supabase
            .from('cuentas')
            .update({ nombre, moneda, saldo_inicial: saldoNum })
            .eq('id', id)
            .eq('user_id', uid)
            .select()
            .single()
          if (error) throw error
          const idx = cuentas.value.findIndex(c => c.id === id)
          if (idx !== -1 && data) cuentas.value[idx] = mapRowToCuenta(data)
        } else {
          const { data, error } = await supabase
            .from('cuentas')
            .insert({
              user_id: uid,
              nombre,
              moneda,
              saldo_inicial: saldoNum,
              saldo_actual: saldoNum
            })
            .select()
            .single()
          if (error) throw error
          if (data && !cuentas.value.some(c => c.id === data.id)) {
            cuentas.value.unshift(mapRowToCuenta(data))
          }
        }
      } else {
        if (id) {
          const idx = cuentas.value.findIndex(c => c.id === id)
          if (idx !== -1) cuentas.value[idx] = { ...cuentas.value[idx], nombre, moneda, saldoInicial: saldoNum }
        } else {
          cuentas.value.unshift({
            id: `local_${Date.now()}`,
            uid,
            nombre,
            moneda,
            saldoInicial: saldoNum,
            saldoActual: saldoNum
          })
        }
      }
    } catch (error) {
      errorGuardado.value = error.message || 'Error al guardar cuenta'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const registrarMovimiento = async ({
    cuentaId,
    tipo,
    monto,
    concepto,
    categoria = 'General',
    categoriaTributaria = 'general',
    ivaPorcentaje = 0,
    ivaMonto = null,
    subtotal = null,
    comprobanteNro = ''
  }) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    const montoNum = Math.abs(parseFloat(monto) || 0)
    if (montoNum <= 0) throw new Error('El monto debe ser mayor a 0')

    const cuenta = cuentas.value.find(c => c.id === cuentaId)
    if (!cuenta) throw new Error('Cuenta no encontrada')

    const ivaPctNum = Math.max(0, Number(ivaPorcentaje) || 0)
    const calcSubtotal =
      subtotal !== null && subtotal !== undefined
        ? Number(subtotal)
        : ivaPctNum > 0
          ? Math.round((montoNum / (1 + ivaPctNum / 100)) * 100) / 100
          : montoNum
    const calcIva =
      ivaMonto !== null && ivaMonto !== undefined
        ? Number(ivaMonto)
        : Math.round((montoNum - calcSubtotal) * 100) / 100

    const delta = tipo === 'ingreso' ? montoNum : -montoNum
    const nuevoMovimiento = {
      cuenta_id: cuentaId,
      cuenta_nombre: cuenta.nombre,
      moneda: cuenta.moneda,
      tipo,
      monto: montoNum,
      concepto: concepto?.trim() || (tipo === 'ingreso' ? 'Venta rápida' : 'Gasto operativo'),
      categoria,
      categoria_tributaria: categoriaTributaria,
      iva_porcentaje: ivaPctNum,
      iva_monto: calcIva,
      subtotal: calcSubtotal,
      comprobante_nro: String(comprobanteNro || '').trim(),
      fecha: new Date().toISOString()
    }

    cargando.value = true
    errorGuardado.value = null
    try {
      if (supabase && UUID_REGEX.test(uid) && !String(cuentaId).startsWith('local_')) {
        // El trigger private.aplicar_movimiento_caja() actualiza saldo_actual atómicamente en Postgres
        const { data, error } = await supabase
          .from('movimientos_caja')
          .insert({ user_id: uid, ...nuevoMovimiento })
          .select()
          .single()
        if (error) throw error

        const idx = cuentas.value.findIndex(c => c.id === cuentaId)
        if (idx !== -1) {
          cuentas.value[idx].saldoActual = (cuentas.value[idx].saldoActual ?? 0) + delta
        }
        if (data && !movimientos.value.some(m => m.id === data.id)) {
          movimientos.value.unshift(mapRowToMovimiento(data))
        }
      } else {
        const idx = cuentas.value.findIndex(c => c.id === cuentaId)
        if (idx !== -1) {
          const actual = cuentas.value[idx].saldoActual ?? cuentas.value[idx].saldoInicial ?? 0
          cuentas.value[idx].saldoActual = actual + delta
        }
        movimientos.value.unshift(mapRowToMovimiento({ id: `mov_${Date.now()}`, ...nuevoMovimiento }))
      }
    } catch (error) {
      errorGuardado.value = error.message || 'No se pudo registrar el movimiento'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const eliminarCuenta = async (id) => {
    if (!confirm('¿Estás seguro de eliminar esta cuenta? Se perderán sus registros.')) return
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid()

    try {
      if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
        const { error } = await supabase.from('cuentas').delete().eq('id', id).eq('user_id', uid)
        if (error) throw error
      }
      cuentas.value = cuentas.value.filter(c => c.id !== id)
    } catch (error) {
      errorGuardado.value = error.message || 'Error al eliminar cuenta'
      throw error
    } finally {
      cargando.value = false
    }
  }

  return {
    cuentas,
    movimientos,
    cargando,
    errorGuardado,
    monedasDisponibles,
    cargarCuentas,
    cargarMovimientos,
    guardarCuenta,
    registrarMovimiento,
    eliminarCuenta
  }
}
