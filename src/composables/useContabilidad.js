import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { calcularSaldoPendiente } from '../utils/comprobantePedido'
import { exportBlobFile } from '../utils/fileExport'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const CATEGORIAS_TRIBUTARIAS = [
  { id: 'gravada_iva', label: 'Venta Gravada (IVA)', tipo: 'ingreso', ivaDefault: 16 },
  { id: 'exenta', label: 'Venta Exenta / Sin IVA', tipo: 'ingreso', ivaDefault: 0 },
  { id: 'gasto_deducible', label: 'Insumos / Costo Deducible', tipo: 'egreso', ivaDefault: 16 },
  { id: 'servicios', label: 'Servicios / Alquiler / Envío', tipo: 'egreso', ivaDefault: 16 },
  { id: 'nomina', label: 'Nómina / Mano de Obra', tipo: 'egreso', ivaDefault: 0 },
  { id: 'general', label: 'General / Sin clasificar', tipo: 'ambos', ivaDefault: 0 }
]

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100

export function calcularBalanceMensual(movimientos = [], mesIso = '', pedidosList = [], cxpList = []) {
  const mes = mesIso || new Date().toISOString().slice(0, 7)
  const movsMes = (movimientos || []).filter(m => String(m.fecha || '').slice(0, 7) === mes)

  let ingresosBrutos = 0
  let ingresosNetos = 0
  let ivaDebito = 0
  let egresosBrutos = 0
  let egresosNetos = 0
  let ivaCredito = 0
  const porCategoria = {}

  for (const m of movsMes) {
    if (m.categoriaTributaria === 'transferencia' || m.categoria === 'Transferencia') continue
    const monto = Number(m.monto) || 0
    const iva = Number(m.ivaMonto) || 0
    const sub = Number(m.subtotal) || Math.max(0, monto - iva)
    const cat = m.categoriaTributaria || m.categoria || 'general'

    if (!porCategoria[cat]) {
      porCategoria[cat] = { categoria: cat, ingresos: 0, egresos: 0, iva: 0 }
    }

    if (m.tipo === 'ingreso') {
      ingresosBrutos += monto
      ingresosNetos += sub
      ivaDebito += iva
      porCategoria[cat].ingresos += monto
      porCategoria[cat].iva += iva
    } else {
      egresosBrutos += monto
      egresosNetos += sub
      ivaCredito += iva
      porCategoria[cat].egresos += monto
      porCategoria[cat].iva -= iva
    }
  }

  const cuentasPorCobrar = (pedidosList || [])
    .filter(p => p.estadoTaller !== 'entregado')
    .reduce((acc, p) => acc + calcularSaldoPendiente(p), 0)

  const cuentasPorPagar = (cxpList || [])
    .filter(c => c.estado !== 'pagada')
    .reduce((acc, c) => acc + Math.max(0, (Number(c.montoTotal) || 0) - (Number(c.montoPagado) || 0)), 0)

  return {
    mes,
    movsMes,
    totalMovimientos: movsMes.length,
    ingresosBrutos: round2(ingresosBrutos),
    ingresosNetos: round2(ingresosNetos),
    ivaDebito: round2(ivaDebito),
    egresosBrutos: round2(egresosBrutos),
    egresosNetos: round2(egresosNetos),
    ivaCredito: round2(ivaCredito),
    ivaNeto: round2(ivaDebito - ivaCredito),
    utilidadNeta: round2(ingresosNetos - egresosNetos),
    cuentasPorCobrar: round2(cuentasPorCobrar),
    cuentasPorPagar: round2(cuentasPorPagar),
    porCategoria: Object.values(porCategoria)
  }
}

const mapRowToCxp = (row = {}) => ({
  id: row.id,
  proveedorId: row.proveedor_id ?? row.proveedorId ?? null,
  proveedorNombre: row.proveedor_nombre ?? row.proveedorNombre ?? '',
  concepto: row.concepto || '',
  categoriaTributaria: row.categoria_tributaria ?? row.categoriaTributaria ?? 'gasto_deducible',
  montoTotal: Number(row.monto_total ?? row.montoTotal) || 0,
  montoPagado: Number(row.monto_pagado ?? row.montoPagado) || 0,
  moneda: row.moneda || 'USD',
  fechaVencimiento: row.fecha_vencimiento ?? row.fechaVencimiento ?? '',
  estado: row.estado || 'pendiente',
  notas: row.notas || ''
})

export function useContabilidad() {
  const cxpList = ref([])
  const cargando = ref(false)
  let realtimeChannel = null

  const getUid = () => resolverUid()

  const cargarCxp = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && cxpList.value.length === 0) {
        cxpList.value = [
          {
            id: 'demo_cxp_1',
            proveedorId: null,
            proveedorNombre: 'Distribuidora El Hilo Dorado',
            concepto: 'Lote cadenas y empaques',
            categoriaTributaria: 'gasto_deducible',
            montoTotal: 120,
            montoPagado: 40,
            moneda: 'USD',
            fechaVencimiento: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            estado: 'parcial',
            notas: 'Factura #0042'
          }
        ]
      }
      cargando.value = false
      return
    }

    await loadCollectionOfflineAware({
      uid,
      collection: 'cuentas_por_pagar',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('cuentas_por_pagar')
          .select('*')
          .eq('user_id', uid)
          .order('fecha_vencimiento', { ascending: true, nullsFirst: false })
        if (error) throw error
        return (data || []).map(mapRowToCxp)
      },
      applyRows: (rows) => {
        cxpList.value = rows.map(mapRowToCxp)
      }
    })
    cargando.value = false
  }

  let syncHandler = null

  const iniciarEscuchaCxp = () => {
    detenerEscuchaCxp()
    const uid = getUid()
    if (!uid) return
    cargando.value = true
    cargarCxp(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('cxp', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'cuentas_por_pagar', filter: `user_id=eq.${uid}` },
          () => cargarCxp(uid)
        )
        .subscribe()
      if (typeof window !== 'undefined') {
        syncHandler = () => cargarCxp(uid)
        window.addEventListener('wanter:offline-synced', syncHandler)
      }
    }
  }

  const detenerEscuchaCxp = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
    if (syncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', syncHandler)
      syncHandler = null
    }
  }

  const agregarCxp = async (item) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')
    const montoTotal = Math.abs(Number(item?.montoTotal) || 0)
    if (montoTotal <= 0) throw new Error('El monto debe ser mayor a 0')

    const payload = {
      proveedor_id: item?.proveedorId || null,
      proveedor_nombre: String(item?.proveedorNombre || '').trim() || 'Proveedor',
      concepto: String(item?.concepto || '').trim() || 'Compra a crédito',
      categoria_tributaria: item?.categoriaTributaria || 'gasto_deducible',
      monto_total: montoTotal,
      monto_pagado: 0,
      moneda: item?.moneda || 'USD',
      fecha_vencimiento: item?.fechaVencimiento || null,
      estado: 'pendiente',
      notas: String(item?.notas || '').trim()
    }

    if (!supabase || !UUID_REGEX.test(uid)) {
      const local = mapRowToCxp({ id: `demo_cxp_${Date.now()}`, ...payload })
      cxpList.value.unshift(local)
      return local
    }

    const newId = generateOfflineUuid()
    const optimistic = mapRowToCxp({ id: newId, ...payload })
    cxpList.value.unshift(optimistic)

    await mutateOfflineAware({
      uid,
      collection: 'cuentas_por_pagar',
      op: 'insert',
      recordId: newId,
      payload,
      localRow: optimistic,
      getSnapshot: () => cxpList.value,
      onlineFn: async () => {
        const { data, error } = await supabase
          .from('cuentas_por_pagar')
          .insert({ id: newId, user_id: uid, ...payload })
          .select()
          .single()
        if (error) throw error
        const mapped = mapRowToCxp(data)
        const idx = cxpList.value.findIndex(c => c.id === newId)
        if (idx !== -1) cxpList.value[idx] = mapped
        return mapped
      }
    })
    return cxpList.value.find(c => c.id === newId) || optimistic
  }

  const registrarAbonoCxp = async (id, montoAbono) => {
    const uid = getUid()
    const item = cxpList.value.find(c => c.id === id)
    if (!item) throw new Error('Cuenta por pagar no encontrada')
    const abono = Math.abs(Number(montoAbono) || 0)
    if (abono <= 0) throw new Error('Monto inválido')

    const nuevoPagado = Math.min(item.montoTotal, round2(item.montoPagado + abono))
    const nuevoEstado = nuevoPagado >= item.montoTotal ? 'pagada' : 'parcial'
    item.montoPagado = nuevoPagado
    item.estado = nuevoEstado

    if (!supabase || !UUID_REGEX.test(uid) || String(id).startsWith('demo_')) {
      return item
    }

    await mutateOfflineAware({
      uid,
      collection: 'cuentas_por_pagar',
      op: 'update',
      recordId: id,
      payload: { monto_pagado: nuevoPagado, estado: nuevoEstado },
      localRow: { ...item },
      getSnapshot: () => cxpList.value,
      onlineFn: async () => {
        const { data, error } = await supabase
          .from('cuentas_por_pagar')
          .update({ monto_pagado: nuevoPagado, estado: nuevoEstado })
          .eq('id', id)
          .select()
          .single()
        if (error) throw error
        const mapped = mapRowToCxp(data)
        const idx = cxpList.value.findIndex(c => c.id === id)
        if (idx !== -1) cxpList.value[idx] = mapped
        return mapped
      }
    })
    return cxpList.value.find(c => c.id === id) || item
  }

  const eliminarCxp = async (id) => {
    const uid = getUid()
    cxpList.value = cxpList.value.filter(c => c.id !== id)
    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('demo_')) {
      await mutateOfflineAware({
        uid,
        collection: 'cuentas_por_pagar',
        op: 'delete',
        recordId: id,
        getSnapshot: () => cxpList.value,
        onlineFn: async () => {
          const { error } = await supabase.from('cuentas_por_pagar').delete().eq('id', id)
          if (error) throw error
        }
      })
    }
  }

  const exportarReporteMensualExcel = async ({ balance, businessName = 'Wanter' }) => {
    const { default: writeXlsxFile } = await import('write-excel-file/browser')

    const resumenRows = [
      { Concepto: 'Negocio', Valor: String(businessName || 'Wanter') },
      { Concepto: 'Período', Valor: String(balance.mes || '') },
      { Concepto: 'Ingresos Brutos', Valor: String(balance.ingresosBrutos ?? 0) },
      { Concepto: 'Ingresos Netos (sin IVA)', Valor: String(balance.ingresosNetos ?? 0) },
      { Concepto: 'IVA Débito (Cobrado)', Valor: String(balance.ivaDebito ?? 0) },
      { Concepto: 'Egresos Brutos', Valor: String(balance.egresosBrutos ?? 0) },
      { Concepto: 'Egresos Netos (sin IVA)', Valor: String(balance.egresosNetos ?? 0) },
      { Concepto: 'IVA Crédito (Pagado)', Valor: String(balance.ivaCredito ?? 0) },
      { Concepto: 'IVA Neto por Pagar', Valor: String(balance.ivaNeto ?? 0) },
      { Concepto: 'Utilidad Neta del Mes', Valor: String(balance.utilidadNeta ?? 0) },
      { Concepto: 'Cuentas por Cobrar (Pedidos)', Valor: String(balance.cuentasPorCobrar ?? 0) },
      { Concepto: 'Cuentas por Pagar (Proveedores)', Valor: String(balance.cuentasPorPagar ?? 0) }
    ]

    const movRows = (balance.movsMes || []).map(m => ({
      Fecha: String(m.fecha || '').slice(0, 16).replace('T', ' '),
      Tipo: String(m.tipo || ''),
      Cuenta: String(m.cuentaNombre || ''),
      Moneda: String(m.moneda || ''),
      Concepto: String(m.concepto || ''),
      Categoria: String(m.categoria || ''),
      CategoriaTributaria: String(m.categoriaTributaria || 'general'),
      Subtotal: Number(m.subtotal ?? m.monto ?? 0),
      IVA_Pct: Number(m.ivaPorcentaje || 0),
      IVA_Monto: Number(m.ivaMonto || 0),
      Total: Number(m.monto || 0),
      Comprobante: String(m.comprobanteNro || '')
    }))

    const cxpRows = (cxpList.value || []).map(c => ({
      Proveedor: String(c.proveedorNombre || ''),
      Concepto: String(c.concepto || ''),
      Total: Number(c.montoTotal || 0),
      Pagado: Number(c.montoPagado || 0),
      Pendiente: round2((c.montoTotal || 0) - (c.montoPagado || 0)),
      Moneda: String(c.moneda || 'USD'),
      Vencimiento: String(c.fechaVencimiento || ''),
      Estado: String(c.estado || '')
    }))

    const xlsxBlob = await writeXlsxFile([
      {
        sheet: 'Balance Mensual',
        objects: resumenRows,
        columns: [
          { header: 'Concepto', type: String, value: r => r.Concepto, width: 32 },
          { header: 'Valor', type: String, value: r => r.Valor, width: 22 }
        ]
      },
      {
        sheet: 'Movimientos',
        objects: movRows.length ? movRows : [{ Fecha: '', Tipo: '', Cuenta: '', Moneda: '', Concepto: 'Sin movimientos', Categoria: '', CategoriaTributaria: '', Subtotal: 0, IVA_Pct: 0, IVA_Monto: 0, Total: 0, Comprobante: '' }],
        columns: [
          { header: 'Fecha', type: String, value: r => r.Fecha, width: 18 },
          { header: 'Tipo', type: String, value: r => r.Tipo, width: 10 },
          { header: 'Cuenta', type: String, value: r => r.Cuenta, width: 18 },
          { header: 'Moneda', type: String, value: r => r.Moneda, width: 10 },
          { header: 'Concepto', type: String, value: r => r.Concepto, width: 28 },
          { header: 'Categoría', type: String, value: r => r.Categoria, width: 16 },
          { header: 'Tributaria', type: String, value: r => r.CategoriaTributaria, width: 16 },
          { header: 'Subtotal', type: Number, value: r => r.Subtotal, width: 12 },
          { header: 'IVA %', type: Number, value: r => r.IVA_Pct, width: 10 },
          { header: 'IVA Monto', type: Number, value: r => r.IVA_Monto, width: 12 },
          { header: 'Total', type: Number, value: r => r.Total, width: 12 },
          { header: 'Comprobante', type: String, value: r => r.Comprobante, width: 16 }
        ]
      },
      {
        sheet: 'CuentasPorPagar',
        objects: cxpRows.length ? cxpRows : [{ Proveedor: 'Sin cuentas por pagar', Concepto: '', Total: 0, Pagado: 0, Pendiente: 0, Moneda: '', Vencimiento: '', Estado: '' }],
        columns: [
          { header: 'Proveedor', type: String, value: r => r.Proveedor, width: 22 },
          { header: 'Concepto', type: String, value: r => r.Concepto, width: 26 },
          { header: 'Total', type: Number, value: r => r.Total, width: 12 },
          { header: 'Pagado', type: Number, value: r => r.Pagado, width: 12 },
          { header: 'Pendiente', type: Number, value: r => r.Pendiente, width: 12 },
          { header: 'Moneda', type: String, value: r => r.Moneda, width: 10 },
          { header: 'Vencimiento', type: String, value: r => r.Vencimiento, width: 14 },
          { header: 'Estado', type: String, value: r => r.Estado, width: 12 }
        ]
      }
    ]).toBlob()
    return await exportBlobFile(xlsxBlob, `wanter-contabilidad-${balance.mes}.xlsx`, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      shareTitle: `Contabilidad ${balance.mes}`
    })
  }

  const exportarReporteMensualPdf = async ({ balance, businessName = 'Wanter', titulo = 'Estado de Resultados Mensual' }) => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text(`${businessName} — ${titulo}`, 14, 18)
    doc.setFontSize(10)
    doc.text(`Período: ${balance.mes}   |   Movimientos: ${balance.totalMovimientos}`, 14, 26)

    const lines = [
      `Ingresos Brutos: $${balance.ingresosBrutos.toFixed(2)}   (Netos: $${balance.ingresosNetos.toFixed(2)})`,
      `Egresos Brutos: $${balance.egresosBrutos.toFixed(2)}   (Netos: $${balance.egresosNetos.toFixed(2)})`,
      `Utilidad Neta: $${balance.utilidadNeta.toFixed(2)}`,
      `IVA Débito: $${balance.ivaDebito.toFixed(2)}  |  IVA Crédito: $${balance.ivaCredito.toFixed(2)}  |  IVA Neto: $${balance.ivaNeto.toFixed(2)}`,
      `Cuentas por Cobrar: $${balance.cuentasPorCobrar.toFixed(2)}  |  Cuentas por Pagar: $${balance.cuentasPorPagar.toFixed(2)}`
    ]

    let y = 36
    lines.forEach(line => {
      doc.text(line, 14, y)
      y += 7
    })

    y += 4
    doc.setFontSize(11)
    doc.text('Detalle de movimientos:', 14, y)
    y += 6
    doc.setFontSize(9)

    for (const m of balance.movsMes.slice(0, 35)) {
      if (y > 280) {
        doc.addPage()
        y = 18
      }
      const fecha = String(m.fecha || '').slice(0, 10)
      const signo = m.tipo === 'ingreso' ? '+' : '-'
      doc.text(
        `${fecha} | ${m.cuentaNombre} | ${signo}$${Number(m.monto).toFixed(2)} (${m.categoriaTributaria || m.categoria}) — ${String(m.concepto || '').slice(0, 42)}`,
        14,
        y
      )
      y += 5.5
    }

    return await exportBlobFile(doc.output('blob'), `wanter-reporte-${balance.mes}.pdf`, {
      mimeType: 'application/pdf',
      shareTitle: titulo
    })
  }

  const exportarCierreCajaPdf = async ({ movimientos = [], cuentas = [], businessName = 'Wanter' }) => {
    const { jsPDF } = await import('jspdf')
    const hoy = new Date().toISOString().slice(0, 10)
    const movsHoy = movimientos.filter(m => String(m.fecha || '').slice(0, 10) === hoy)
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text(`${businessName} — Cierre de Caja (${hoy})`, 14, 18)
    doc.setFontSize(10)

    let y = 28
    const ingresos = movsHoy.filter(m => m.tipo === 'ingreso').reduce((a, m) => a + m.monto, 0)
    const egresos = movsHoy.filter(m => m.tipo === 'egreso').reduce((a, m) => a + m.monto, 0)
    doc.text(`Ingresos hoy: $${ingresos.toFixed(2)}  |  Egresos hoy: $${egresos.toFixed(2)}  |  Neto día: $${(ingresos - egresos).toFixed(2)}`, 14, y)
    y += 10

    doc.text('Saldos actuales por cuenta:', 14, y)
    y += 6
    cuentas.forEach(c => {
      doc.text(`• ${c.nombre} (${c.moneda}): ${(c.saldoActual ?? c.saldoInicial ?? 0).toFixed(2)}`, 16, y)
      y += 6
    })

    y += 4
    doc.text(`Movimientos del día (${movsHoy.length}):`, 14, y)
    y += 6
    movsHoy.slice(0, 30).forEach(m => {
      if (y > 280) {
        doc.addPage()
        y = 18
      }
      doc.text(`${String(m.fecha || '').slice(11, 16)} | ${m.tipo.toUpperCase()} $${Number(m.monto).toFixed(2)} | ${m.concepto}`, 14, y)
      y += 5.5
    })

    return await exportBlobFile(doc.output('blob'), `wanter-cierre-caja-${hoy}.pdf`, {
      mimeType: 'application/pdf',
      shareTitle: `Cierre de Caja (${hoy})`
    })
  }

  return {
    cxpList,
    cargando,
    iniciarEscuchaCxp,
    detenerEscuchaCxp,
    agregarCxp,
    registrarAbonoCxp,
    eliminarCxp,
    exportarReporteMensualExcel,
    exportarReporteMensualPdf,
    exportarCierreCajaPdf
  }
}
