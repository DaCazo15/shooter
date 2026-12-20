import { ref, computed, watch } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { getNichePreset } from '../data/niches'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DRAFT_STORAGE_KEY = 'wanter_calculadora_draft_v1'

const crearItemsBase = () => ([
  {
    id: 1,
    nombre: 'Cinta satinada',
    tipo: 'paquete',
    precioPaquete: 7.5,
    unidadesPaquete: 20,
    cantidadUso: 9,
    costoFijoLote: 0,
    costoFijoUnidad: 0
  }
])

function leerBorradorLocal() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function useCalculadora() {
  const borrador = leerBorradorLocal()
  const tieneBorradorGuardado = ref(Boolean(borrador))
  const pasoActual = ref(
    Number.isInteger(borrador?.pasoActual) && borrador.pasoActual >= 0 && borrador.pasoActual <= 3
      ? borrador.pasoActual
      : 0
  )

  const nombreProyecto = ref(typeof borrador?.nombreProyecto === 'string' ? borrador.nombreProyecto : '')
  const cantidadProduccion = ref(Number(borrador?.cantidadProduccion) > 0 ? Number(borrador.cantidadProduccion) : 1)
  const margenGanancia = ref(
    borrador?.margenGanancia !== undefined && Number.isFinite(Number(borrador.margenGanancia))
      ? Number(borrador.margenGanancia)
      : 50
  )
  const horasTrabajo = ref(Number(borrador?.horasTrabajo) >= 0 ? Number(borrador.horasTrabajo) : 0)
  const precioHora = ref(Number(borrador?.precioHora) >= 0 ? Number(borrador.precioHora) : 0)
  const costoEmpaqueEnvio = ref(Number(borrador?.costoEmpaqueEnvio) >= 0 ? Number(borrador.costoEmpaqueEnvio) : 0)

  const items = ref(
    Array.isArray(borrador?.items) && borrador.items.length > 0
      ? borrador.items
      : crearItemsBase()
  )

  const guardarBorradorLocal = () => {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          pasoActual: pasoActual.value,
          nombreProyecto: nombreProyecto.value,
          cantidadProduccion: cantidadProduccion.value,
          margenGanancia: margenGanancia.value,
          horasTrabajo: horasTrabajo.value,
          precioHora: precioHora.value,
          costoEmpaqueEnvio: costoEmpaqueEnvio.value,
          items: items.value
        })
      )
      tieneBorradorGuardado.value = true
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }

  watch(
    [pasoActual, nombreProyecto, cantidadProduccion, margenGanancia, horasTrabajo, precioHora, costoEmpaqueEnvio, items],
    guardarBorradorLocal,
    { deep: true }
  )

  const limpiarBorradorStorage = () => {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY)
      } catch {
        // Ignorar
      }
    }
    tieneBorradorGuardado.value = false
  }

  const historial = ref([])
  const cargando = ref(false)
  const guardando = ref(false)
  const errorGuardado = ref(null)

  const agregarItem = (tipo = 'paquete') => {
    items.value.push({
      id: Date.now() + Math.random(),
      nombre: '',
      tipo,
      precioPaquete: 0,
      unidadesPaquete: 1,
      cantidadUso: 1,
      costoFijoLote: 0,
      costoFijoUnidad: 0
    })
  }

  const eliminarItem = (index) => {
    if (items.value.length > 1) {
      items.value.splice(index, 1)
    }
  }

  const aplicarPresetRubro = (nicheId) => {
    const preset = getNichePreset(nicheId)
    if (!preset?.calculadora) return false
    const cfg = preset.calculadora
    nombreProyecto.value = cfg.nombreProyecto || ''
    cantidadProduccion.value = cfg.cantidadProduccion || 1
    margenGanancia.value = cfg.margenGanancia ?? 50
    horasTrabajo.value = cfg.horasTrabajo ?? 0
    precioHora.value = cfg.precioHora ?? 0
    costoEmpaqueEnvio.value = cfg.costoEmpaqueEnvio ?? 0
    items.value = (cfg.items || []).map(item => ({ ...item }))
    return true
  }

  const reiniciarCalculadora = (nicheId = '') => {
    limpiarBorradorStorage()
    pasoActual.value = 0
    if (nicheId && aplicarPresetRubro(nicheId)) {
      return
    }
    nombreProyecto.value = ''
    cantidadProduccion.value = 1
    margenGanancia.value = 50
    horasTrabajo.value = 0
    precioHora.value = 0
    costoEmpaqueEnvio.value = 0
    items.value = crearItemsBase()
  }

  const calcularCostoUnitario = (item) => {
    if (item.tipo === 'unidad') {
      return parseFloat(item.costoFijoUnidad) || 0
    }
    if (item.tipo === 'lote') {
      const cantLote = parseFloat(cantidadProduccion.value) || 1
      const totalLote = parseFloat(item.costoFijoLote) || 0
      return cantLote > 0 ? totalLote / cantLote : 0
    }
    const precio = parseFloat(item.precioPaquete) || 0
    const unidades =
      item.unidadesPaquete === '' || item.unidadesPaquete === undefined || item.unidadesPaquete === null
        ? 1
        : parseFloat(item.unidadesPaquete)
    if (!Number.isFinite(unidades) || unidades <= 0) return 0
    return precio / unidades
  }

  const calcularSubtotalItem = (item) => {
    if (item.tipo === 'unidad') {
      return parseFloat(item.costoFijoUnidad) || 0
    }
    if (item.tipo === 'lote') {
      const cantLote = parseFloat(cantidadProduccion.value) || 1
      const totalLote = parseFloat(item.costoFijoLote) || 0
      return cantLote > 0 ? totalLote / cantLote : 0
    }
    const costoUnit = calcularCostoUnitario(item)
    const uso = parseFloat(item.cantidadUso) || 0
    return costoUnit * uso
  }

  const calcularInversionItem = (item) => {
    const cantLote = parseFloat(cantidadProduccion.value) || 1
    if (item.tipo === 'unidad') {
      return (parseFloat(item.costoFijoUnidad) || 0) * cantLote
    }
    if (item.tipo === 'lote') {
      return parseFloat(item.costoFijoLote) || 0
    }
    const usoTotal = (parseFloat(item.cantidadUso) || 0) * cantLote
    const unidadesPorPaq =
      item.unidadesPaquete === '' || item.unidadesPaquete === undefined || item.unidadesPaquete === null
        ? 1
        : parseFloat(item.unidadesPaquete)
    const precioPaq = parseFloat(item.precioPaquete) || 0
    if (!Number.isFinite(unidadesPorPaq) || unidadesPorPaq <= 0) return 0
    const paquetesNecesarios = Math.ceil(usoTotal / unidadesPorPaq) || 1
    return paquetesNecesarios * precioPaq
  }

  const inversionTotalCompras = computed(() => {
    const materialesInvertidos = items.value.reduce((acc, item) => acc + calcularInversionItem(item), 0)
    const cant = parseFloat(cantidadProduccion.value) || 1
    const empaqueTotal = (parseFloat(costoEmpaqueEnvio.value) || 0) * cant
    return materialesInvertidos + empaqueTotal
  })

  const costoMaterialesUnitario = computed(() =>
    items.value.reduce((acc, item) => acc + calcularSubtotalItem(item), 0)
  )

  const costoManoObraUnitario = computed(() => {
    const horas = parseFloat(horasTrabajo.value) || 0
    const tarifa = parseFloat(precioHora.value) || 0
    const cant = parseFloat(cantidadProduccion.value) || 1
    return (horas * tarifa) / cant
  })

  const costoIndirectoUnitario = computed(() => parseFloat(costoEmpaqueEnvio.value) || 0)

  const costoTotalUnitario = computed(
    () => costoMaterialesUnitario.value + costoManoObraUnitario.value + costoIndirectoUnitario.value
  )

  const costoTotalLote = computed(() => {
    const cant = parseFloat(cantidadProduccion.value) || 1
    return costoTotalUnitario.value * cant
  })

  const pvpSugeridoUnitario = computed(() => {
    const costo = costoTotalUnitario.value
    const margen = parseFloat(margenGanancia.value) || 0
    return costo * (1 + margen / 100)
  })

  const gananciaNetaUnitaria = computed(() => pvpSugeridoUnitario.value - costoTotalUnitario.value)

  const gananciaTotalLote = computed(() => {
    const cant = parseFloat(cantidadProduccion.value) || 1
    return gananciaNetaUnitaria.value * cant
  })

  const facturacionTotalLote = computed(() => {
    const cant = parseFloat(cantidadProduccion.value) || 1
    return pvpSugeridoUnitario.value * cant
  })

  const setMargen = (porcentaje) => {
    margenGanancia.value = porcentaje
  }

  const guardarCalculo = async () => {
    if (!nombreProyecto.value) {
      nombreProyecto.value = 'Presupuesto ' + new Date().toLocaleDateString()
    }
    errorGuardado.value = null
    guardando.value = true
    const uid = resolverUid()

    const itemsNormalizados = items.value.map(i => ({
      nombre: i.nombre,
      tipo: i.tipo || 'paquete',
      precioPaquete: parseFloat(i.precioPaquete) || 0,
      unidadesPaquete: parseFloat(i.unidadesPaquete) || 1,
      cantidadUso: parseFloat(i.cantidadUso) || 0,
      costoFijoLote: parseFloat(i.costoFijoLote) || 0,
      costoFijoUnidad: parseFloat(i.costoFijoUnidad) || 0,
      costoCalculado: calcularSubtotalItem(i)
    }))

    try {
      if (supabase && UUID_REGEX.test(uid)) {
        const { data, error } = await supabase
          .from('calculos')
          .insert({
            user_id: uid,
            nombre: nombreProyecto.value,
            cantidad_produccion: parseInt(cantidadProduccion.value, 10) || 1,
            margen_ganancia: parseFloat(margenGanancia.value) || 0,
            horas_trabajo: parseFloat(horasTrabajo.value) || 0,
            precio_hora: parseFloat(precioHora.value) || 0,
            costo_empaque_envio: parseFloat(costoEmpaqueEnvio.value) || 0,
            costo_total_unitario: costoTotalUnitario.value,
            pvp_sugerido_unitario: pvpSugeridoUnitario.value,
            items: itemsNormalizados
          })
          .select()
          .single()
        if (error) throw error
        if (data) historial.value.unshift(data)
      } else {
        historial.value.unshift({
          id: Date.now(),
          nombre: nombreProyecto.value,
          costoTotalUnitario: costoTotalUnitario.value,
          pvpSugeridoUnitario: pvpSugeridoUnitario.value,
          items: itemsNormalizados,
          fecha: new Date().toISOString()
        })
      }
      return true
    } catch (e) {
      errorGuardado.value = e.message || 'Error al guardar el cálculo'
      throw e
    } finally {
      guardando.value = false
    }
  }

  const cargarHistorial = async () => {
    const uid = resolverUid()
    if (!supabase || !UUID_REGEX.test(uid)) return
    cargando.value = true
    try {
      const { data, error } = await supabase
        .from('calculos')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(10)
      if (!error && data) {
        historial.value = data
      }
    } catch (e) {
      console.warn('No se pudo cargar historial:', e.message)
    } finally {
      cargando.value = false
    }
  }

  return {
    nombreProyecto,
    pasoActual,
    tieneBorradorGuardado,
    cantidadProduccion,
    margenGanancia,
    horasTrabajo,
    precioHora,
    costoEmpaqueEnvio,
    items,
    historial,
    cargando,
    guardando,
    errorGuardado,
    inversionTotalCompras,
    costoMaterialesUnitario,
    costoManoObraUnitario,
    costoIndirectoUnitario,
    costoTotalUnitario,
    costoTotalLote,
    pvpSugeridoUnitario,
    gananciaNetaUnitaria,
    gananciaTotalLote,
    facturacionTotalLote,
    setMargen,
    aplicarPresetRubro,
    reiniciarCalculadora,
    limpiarBorradorStorage,
    agregarItem,
    eliminarItem,
    calcularCostoUnitario,
    calcularSubtotalItem,
    calcularInversionItem,
    guardarCalculo,
    cargarHistorial
  }
}
