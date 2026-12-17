import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid', () => ({
  resolverUid: () => 'demo-user-1'
}))

import { calcularBalanceMensual, useContabilidad } from '../src/composables/useContabilidad'

describe('useContabilidad', () => {
  beforeEach(() => {
    const c = useContabilidad()
    c.cxpList.value = []
  })

  it('calcula balance mensual, IVA débito/crédito, utilidad neta y saldos pendientes', () => {
    const movimientos = [
      {
        id: 'm1',
        tipo: 'ingreso',
        monto: 116,
        subtotal: 100,
        ivaMonto: 16,
        categoriaTributaria: 'gravada_iva',
        fecha: '2026-12-05T10:00:00Z'
      },
      {
        id: 'm2',
        tipo: 'egreso',
        monto: 58,
        subtotal: 50,
        ivaMonto: 8,
        categoriaTributaria: 'gasto_deducible',
        fecha: '2026-12-06T11:00:00Z'
      },
      {
        id: 'm3',
        tipo: 'ingreso',
        monto: 500,
        subtotal: 500,
        ivaMonto: 0,
        fecha: '2026-11-15T10:00:00Z'
      }
    ]

    const pedidos = [
      { id: 'p1', total: 80, abonos: [{ monto: 30 }], estadoTaller: 'en_proceso' }
    ]

    const cxp = [
      { id: 'c1', montoTotal: 120, montoPagado: 40, estado: 'parcial' }
    ]

    const balance = calcularBalanceMensual(movimientos, '2026-12', pedidos, cxp)

    expect(balance.totalMovimientos).toBe(2)
    expect(balance.ingresosBrutos).toBe(116)
    expect(balance.ingresosNetos).toBe(100)
    expect(balance.egresosNetos).toBe(50)
    expect(balance.utilidadNeta).toBe(50)
    expect(balance.ivaDebito).toBe(16)
    expect(balance.ivaCredito).toBe(8)
    expect(balance.ivaNeto).toBe(8)
    expect(balance.cuentasPorCobrar).toBe(50)
    expect(balance.cuentasPorPagar).toBe(80)
  })

  it('agrega y abona cuentas por pagar', async () => {
    const { cxpList, agregarCxp, registrarAbonoCxp } = useContabilidad()
    const item = await agregarCxp({
      proveedorNombre: 'Proveedor Tela',
      concepto: 'Rollos algodón',
      montoTotal: 100
    })

    expect(cxpList.value).toHaveLength(1)
    await registrarAbonoCxp(item.id, 60)
    expect(cxpList.value[0].estado).toBe('parcial')

    await registrarAbonoCxp(item.id, 40)
    expect(cxpList.value[0].estado).toBe('pagada')
  })
})
