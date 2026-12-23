import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { generateOfflineUuid, writeCachedCollection } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const TASAS_STORAGE_KEY = 'wanter_tasas_cambio_v1'
const CUENTAS_META_STORAGE_KEY = 'wanter_cuentas_meta_v1'
const CAJA_INIT_PREFIX = 'wanter_caja_init_'

export const DEFAULT_TASAS_USD = {
  USD: 1,
  VES: 52.4,
  EUR: 0.92,
  COP: 4200,
  MXN: 17.5
}

export const TIPOS_BILLETERA = [
  { id: 'efectivo', label: 'Efectivo', icon: 'bi-cash-stack' },
  { id: 'banco', label: 'Banco / Pago Móvil', icon: 'bi-bank' },
  { id: 'digital', label: 'Billetera Digital', icon: 'bi-phone-fill' }
]

function leerTasasLocal() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return { ...DEFAULT_TASAS_USD }
  }
  try {
    const raw = window.localStorage.getItem(TASAS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_TASAS_USD, ...parsed, USD: 1 }
    }
  } catch {
    // Fallback
  }
  return { ...DEFAULT_TASAS_USD }
}

function guardarTasasLocal(tasas) {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
  try {
    window.localStorage.setItem(TASAS_STORAGE_KEY, JSON.stringify(tasas))
  } catch {
    // Ignorar error de almacenamiento
  }
}

function leerCuentasMetaLocal() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(CUENTAS_META_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function guardarTipoCuentaLocal(id, tipoCuenta) {
  if (!id || typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
  try {
    const map = leerCuentasMetaLocal()
    map[String(id)] = tipoCuenta || 'efectivo'
    window.localStorage.setItem(CUENTAS_META_STORAGE_KEY, JSON.stringify(map))
  } catch {
    // Ignorar
  }
}

const mapRowToCuenta = (row) => {
  const metaMap = leerCuentasMetaLocal()
  const tipo = row.tipo_cuenta ?? row.tipoCuenta ?? metaMap[String(row.id)] ?? 'efectivo'
  return {
    id: row.id,
    uid: row.user_id || row.uid,
    nombre: row.nombre,
    moneda: row.moneda || 'USD',
    tipoCuenta: tipo,
    saldoInicial: Number(row.saldo_inicial ?? row.saldoInicial) || 0,
    saldoActual: Number(row.saldo_actual ?? row.saldoActual) || 0
  }
}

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
  const tasasCambio = ref(leerTasasLocal())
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

  const actualizarTasa = (moneda, valor) => {
    const code = String(moneda || 'USD').toUpperCase()
    if (code === 'USD') return
    const num = parseFloat(valor)
    if (!Number.isFinite(num) || num <= 0) return
    tasasCambio.value = { ...tasasCambio.value, [code]: num }
    guardarTasasLocal(tasasCambio.value)
  }

  const convertirAUsd = (monto, moneda = 'USD') => {
    const num = Number(monto) || 0
    const code = String(moneda || 'USD').toUpperCase()
    if (code === 'USD') return num
    const tasa = Number(tasasCambio.value[code]) || 1
    return tasa > 0 ? num / tasa : num
  }

  const convertirEntreMonedas = (monto, monedaOrigen = 'USD', monedaDestino = 'USD', tasaPersonalizada = null) => {
    const num = Number(monto) || 0
    const orig = String(monedaOrigen || 'USD').toUpperCase()
    const dest = String(monedaDestino || 'USD').toUpperCase()
    if (orig === dest) return Math.round(num * 100) / 100
    if (tasaPersonalizada && Number(tasaPersonalizada) > 0) {
      if (orig === 'USD') return Math.round(num * Number(tasaPersonalizada) * 100) / 100
      if (dest === 'USD') return Math.round((num / Number(tasaPersonalizada)) * 100) / 100
    }
    const enUsd = convertirAUsd(num, orig)
    const tasaDest = dest === 'USD' ? 1 : (Number(tasasCambio.value[dest]) || 1)
    return Math.round(enUsd * tasaDest * 100) / 100
  }

  const balanceConsolidadoUsd = computed(() => {
    const sum = cuentas.value.reduce((acc, c) => {
      const saldo = c.saldoActual ?? c.saldoInicial ?? 0
      return acc + convertirAUsd(saldo, c.moneda)
    }, 0)
    return Math.round(sum * 100) / 100
  })

  const resumenMesUsd = computed(() => {
    const mes = new Date().toISOString().slice(0, 7)
    let ingresosUsd = 0
    let egresosUsd = 0

    for (const m of movimientos.value) {
      if (String(m.fecha || '').slice(0, 7) !== mes) continue
      if (m.categoriaTributaria === 'transferencia' || m.categoria === 'Transferencia') continue
      const usd = convertirAUsd(m.monto, m.moneda)
      if (m.tipo === 'ingreso') ingresosUsd += usd
      else egresosUsd += usd
    }

    return {
      ingresosUsd: Math.round(ingresosUsd * 100) / 100,
      egresosUsd: Math.round(egresosUsd * 100) / 100
    }
  })

  const asegurarCajaInicial = async (uid) => {
    if (!uid || typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
    const flagKey = `${CAJA_INIT_PREFIX}${uid}`
    if (window.localStorage.getItem(flagKey)) return
    window.localStorage.setItem(flagKey, '1')
    try {
      await guardarCuenta({
        nombre: 'Caja Principal USD',
        moneda: 'USD',
        tipoCuenta: 'efectivo',
        saldoInicial: 0
      })
    } catch {
      // Si falla por red/permisos, no bloquear la pantalla
    }
  }

  const fetchCuentas = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && cuentas.value.length === 0) {
        cuentas.value = [
          mapRowToCuenta({
            id: 'local_demo_usd',
            uid,
            nombre: 'Caja Principal USD',
            moneda: 'USD',
            tipoCuenta: 'efectivo',
            saldoInicial: 150,
            saldoActual: 150
          })
        ]
      }
      cargando.value = false
      return
    }
    await loadCollectionOfflineAware({
      uid,
      collection: 'cuentas',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('cuentas')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
        if (error) throw error
        return (data || []).map(mapRowToCuenta)
      },
      applyRows: (rows) => {
        cuentas.value = rows.map(mapRowToCuenta)
      }
    })
    if (cuentas.value.length === 0) {
      await asegurarCajaInicial(uid)
    }
    cargando.value = false
  }

  const fetchMovimientos = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) return
    await loadCollectionOfflineAware({
      uid,
      collection: 'movimientos_caja',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('movimientos_caja')
          .select('*')
          .eq('user_id', uid)
          .order('fecha', { ascending: false })
          .limit(200)
        if (error) throw error
        return (data || []).map(mapRowToMovimiento)
      },
      applyRows: (rows) => {
        movimientos.value = rows.map(mapRowToMovimiento)
      }
    })
  }

  let cuentasSyncHandler = null
  let movsSyncHandler = null

  const cargarCuentas = () => {
    const uid = getUid()
    if (!uid) return () => {}

    if (cuentasChannel && supabase) {
      supabase.removeChannel(cuentasChannel)
      cuentasChannel = null
    }
    if (cuentasSyncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', cuentasSyncHandler)
      cuentasSyncHandler = null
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
      if (typeof window !== 'undefined') {
        cuentasSyncHandler = () => fetchCuentas(uid)
        window.addEventListener('wanter:offline-synced', cuentasSyncHandler)
      }
    }

    return () => {
      if (cuentasChannel && supabase) {
        supabase.removeChannel(cuentasChannel)
        cuentasChannel = null
      }
      if (cuentasSyncHandler && typeof window !== 'undefined') {
        window.removeEventListener('wanter:offline-synced', cuentasSyncHandler)
        cuentasSyncHandler = null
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
    if (movsSyncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', movsSyncHandler)
      movsSyncHandler = null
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
      if (typeof window !== 'undefined') {
        movsSyncHandler = () => fetchMovimientos(uid)
        window.addEventListener('wanter:offline-synced', movsSyncHandler)
      }
    }

    return () => {
      if (movsChannel && supabase) {
        supabase.removeChannel(movsChannel)
        movsChannel = null
      }
      if (movsSyncHandler && typeof window !== 'undefined') {
        window.removeEventListener('wanter:offline-synced', movsSyncHandler)
        movsSyncHandler = null
      }
    }
  }

  const guardarCuenta = async ({ id, nombre, moneda, tipoCuenta = 'efectivo', saldoInicial = 0 }) => {
    errorGuardado.value = null
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    cargando.value = true
    const saldoNum = parseFloat(saldoInicial) || 0

    try {
      if (supabase && UUID_REGEX.test(uid) && (!id || !String(id).startsWith('local_'))) {
        if (id) {
          const patch = { nombre, moneda, tipo_cuenta: tipoCuenta, saldo_inicial: saldoNum }
          guardarTipoCuentaLocal(id, tipoCuenta)
          const idx = cuentas.value.findIndex(c => c.id === id)
          const optimistic = idx !== -1
            ? { ...cuentas.value[idx], nombre, moneda, tipoCuenta, saldoInicial: saldoNum }
            : mapRowToCuenta({ id, ...patch })
          if (idx !== -1) cuentas.value[idx] = optimistic

          await mutateOfflineAware({
            uid,
            collection: 'cuentas',
            op: 'update',
            recordId: id,
            payload: patch,
            localRow: optimistic,
            getSnapshot: () => cuentas.value,
            onlineFn: async () => {
              let { data, error } = await supabase
                .from('cuentas')
                .update(patch)
                .eq('id', id)
                .eq('user_id', uid)
                .select()
                .single()
              if (error && String(error.message || '').includes('tipo_cuenta')) {
                ;({ data, error } = await supabase
                  .from('cuentas')
                  .update({ nombre, moneda, saldo_inicial: saldoNum })
                  .eq('id', id)
                  .eq('user_id', uid)
                  .select()
                  .single())
              }
              if (error) throw error
              const cIdx = cuentas.value.findIndex(c => c.id === id)
              if (cIdx !== -1 && data) cuentas.value[cIdx] = mapRowToCuenta({ ...data, tipoCuenta })
              return data
            }
          })
        } else {
          const newId = generateOfflineUuid()
          const insertPayload = {
            nombre,
            moneda,
            tipo_cuenta: tipoCuenta,
            saldo_inicial: saldoNum,
            saldo_actual: saldoNum
          }
          guardarTipoCuentaLocal(newId, tipoCuenta)
          const optimistic = mapRowToCuenta({ id: newId, uid, ...insertPayload, tipoCuenta })
          cuentas.value.unshift(optimistic)

          await mutateOfflineAware({
            uid,
            collection: 'cuentas',
            op: 'insert',
            recordId: newId,
            payload: insertPayload,
            localRow: optimistic,
            getSnapshot: () => cuentas.value,
            onlineFn: async () => {
              let { data, error } = await supabase
                .from('cuentas')
                .insert({ id: newId, user_id: uid, ...insertPayload })
                .select()
                .single()
              if (error && String(error.message || '').includes('tipo_cuenta')) {
                ;({ data, error } = await supabase
                  .from('cuentas')
                  .insert({ id: newId, user_id: uid, nombre, moneda, saldo_inicial: saldoNum, saldo_actual: saldoNum })
                  .select()
                  .single())
              }
              if (error) throw error
              const cIdx = cuentas.value.findIndex(c => c.id === newId)
              if (cIdx !== -1 && data) cuentas.value[cIdx] = mapRowToCuenta({ ...data, tipoCuenta })
              return data
            }
          })
        }
      } else {
        if (id) {
          guardarTipoCuentaLocal(id, tipoCuenta)
          const idx = cuentas.value.findIndex(c => c.id === id)
          if (idx !== -1) cuentas.value[idx] = { ...cuentas.value[idx], nombre, moneda, tipoCuenta, saldoInicial: saldoNum }
        } else {
          const localId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
          guardarTipoCuentaLocal(localId, tipoCuenta)
          cuentas.value.unshift({
            id: localId,
            uid,
            nombre,
            moneda,
            tipoCuenta,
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
        const movId = generateOfflineUuid()
        const optimisticMov = mapRowToMovimiento({ id: movId, ...nuevoMovimiento })
        movimientos.value.unshift(optimisticMov)

        const idx = cuentas.value.findIndex(c => c.id === cuentaId)
        if (idx !== -1) {
          cuentas.value[idx].saldoActual = (cuentas.value[idx].saldoActual ?? 0) + delta
          await writeCachedCollection(uid, 'cuentas', cuentas.value)
        }

        try {
          await mutateOfflineAware({
            uid,
            collection: 'movimientos_caja',
            op: 'insert',
            recordId: movId,
            payload: nuevoMovimiento,
            localRow: optimisticMov,
            getSnapshot: () => movimientos.value,
            onlineFn: async () => {
              // El trigger private.aplicar_movimiento_caja() actualiza saldo_actual atómicamente en Postgres
              const { data, error } = await supabase
                .from('movimientos_caja')
                .insert({ id: movId, user_id: uid, ...nuevoMovimiento })
                .select()
                .single()
              if (error) throw error
              const mIdx = movimientos.value.findIndex(m => m.id === movId)
              if (mIdx !== -1 && data) movimientos.value[mIdx] = mapRowToMovimiento(data)
              return data
            }
          })
        } catch (err) {
          movimientos.value = movimientos.value.filter(m => m.id !== movId)
          if (idx !== -1) {
            cuentas.value[idx].saldoActual = (cuentas.value[idx].saldoActual ?? 0) - delta
          }
          throw err
        }
      } else {
        const idx = cuentas.value.findIndex(c => c.id === cuentaId)
        if (idx !== -1) {
          const actual = cuentas.value[idx].saldoActual ?? cuentas.value[idx].saldoInicial ?? 0
          cuentas.value[idx].saldoActual = actual + delta
        }
        movimientos.value.unshift(mapRowToMovimiento({ id: `mov_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, ...nuevoMovimiento }))
      }
    } catch (error) {
      errorGuardado.value = error.message || 'No se pudo registrar el movimiento'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const transferirEntreCuentas = async ({
    origenId,
    destinoId,
    montoOrigen,
    tasaAplicada = null,
    montoDestinoCustom = null,
    nota = ''
  }) => {
    if (!origenId || !destinoId || origenId === destinoId) {
      throw new Error('Selecciona dos cuentas distintas para transferir')
    }
    const origen = cuentas.value.find(c => c.id === origenId)
    const destino = cuentas.value.find(c => c.id === destinoId)
    if (!origen || !destino) throw new Error('Cuenta de origen o destino no encontrada')

    const montoOrigNum = Math.abs(parseFloat(montoOrigen) || 0)
    if (montoOrigNum <= 0) throw new Error('El monto a transferir debe ser mayor a 0')

    const montoDestNum =
      montoDestinoCustom !== null && montoDestinoCustom !== undefined && Number(montoDestinoCustom) > 0
        ? Math.round(Number(montoDestinoCustom) * 100) / 100
        : convertirEntreMonedas(montoOrigNum, origen.moneda, destino.moneda, tasaAplicada)

    const refCode = `TRF-${Date.now().toString().slice(-5)}`
    const sufijoNota = nota?.trim() ? ` · ${nota.trim()}` : ''

    await registrarMovimiento({
      cuentaId: origen.id,
      tipo: 'egreso',
      monto: montoOrigNum,
      concepto: `⇄ Hacia ${destino.nombre}${sufijoNota}`,
      categoria: 'Transferencia',
      categoriaTributaria: 'transferencia',
      comprobanteNro: refCode
    })

    await registrarMovimiento({
      cuentaId: destino.id,
      tipo: 'ingreso',
      monto: montoDestNum,
      concepto: `⇄ Desde ${origen.nombre}${sufijoNota}`,
      categoria: 'Transferencia',
      categoriaTributaria: 'transferencia',
      comprobanteNro: refCode
    })

    return { montoOrigen: montoOrigNum, montoDestino: montoDestNum, refCode }
  }

  const registrarArqueo = async ({ cuentaId, saldoFisico, nota = '' }) => {
    const cuenta = cuentas.value.find(c => c.id === cuentaId)
    if (!cuenta) throw new Error('Cuenta no encontrada')

    const realNum = Number(saldoFisico)
    if (!Number.isFinite(realNum) || realNum < 0) {
      throw new Error('Ingresa un saldo contado válido')
    }

    const actual = Number(cuenta.saldoActual ?? cuenta.saldoInicial ?? 0)
    const diff = Math.round((realNum - actual) * 100) / 100

    if (Math.abs(diff) < 0.01) {
      return { cuadrada: true, diferencia: 0 }
    }

    const tipo = diff > 0 ? 'ingreso' : 'egreso'
    const sufijo = nota?.trim() ? ` · ${nota.trim()}` : ''
    await registrarMovimiento({
      cuentaId: cuenta.id,
      tipo,
      monto: Math.abs(diff),
      concepto: `Arqueo de caja (${diff > 0 ? 'sobrante' : 'faltante'})${sufijo}`,
      categoria: 'Arqueo de Caja',
      categoriaTributaria: 'general',
      comprobanteNro: `ARQ-${Date.now().toString().slice(-5)}`
    })

    return { cuadrada: false, diferencia: diff }
  }

  const eliminarCuenta = async (id) => {
    if (!confirm('¿Estás seguro de eliminar esta cuenta? Se perderán sus registros.')) return
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid()

    try {
      cuentas.value = cuentas.value.filter(c => c.id !== id)
      if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
        await mutateOfflineAware({
          uid,
          collection: 'cuentas',
          op: 'delete',
          recordId: id,
          getSnapshot: () => cuentas.value,
          onlineFn: async () => {
            const { error } = await supabase.from('cuentas').delete().eq('id', id).eq('user_id', uid)
            if (error) throw error
          }
        })
      }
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
    tasasCambio,
    cargando,
    errorGuardado,
    monedasDisponibles,
    balanceConsolidadoUsd,
    resumenMesUsd,
    actualizarTasa,
    convertirAUsd,
    convertirEntreMonedas,
    cargarCuentas,
    cargarMovimientos,
    guardarCuenta,
    registrarMovimiento,
    transferirEntreCuentas,
    registrarArqueo,
    eliminarCuenta
  }
}
