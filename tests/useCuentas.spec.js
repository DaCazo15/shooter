import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid.js', () => ({
  resolverUid: () => 'demo-user-1'
}))

import { useCuentas } from '../src/composables/useCuentas'

describe('useCuentas', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear()
  })

  it('crea cuenta y registra ingresos y egresos actualizando saldoActual', async () => {
    const store = useCuentas()
    await store.guardarCuenta({ nombre: 'Banco USD', moneda: 'USD', saldoInicial: 100 })

    expect(store.cuentas.value).toHaveLength(1)
    const cuentaId = store.cuentas.value[0].id

    await store.registrarMovimiento({
      cuentaId,
      tipo: 'ingreso',
      monto: 45,
      concepto: 'Venta directa'
    })
    expect(store.cuentas.value[0].saldoActual).toBe(145)

    await store.registrarMovimiento({
      cuentaId,
      tipo: 'egreso',
      monto: 20,
      concepto: 'Compra cintas'
    })
    expect(store.cuentas.value[0].saldoActual).toBe(125)
    expect(store.movimientos.value).toHaveLength(2)
  })

  it('rechaza montos menores o iguales a cero', async () => {
    const store = useCuentas()
    await store.guardarCuenta({ nombre: 'Caja', moneda: 'USD', saldoInicial: 50 })
    const cuentaId = store.cuentas.value[0].id

    await expect(
      store.registrarMovimiento({ cuentaId, tipo: 'ingreso', monto: 0, concepto: 'Inválido' })
    ).rejects.toThrow('El monto debe ser mayor a 0')
  })

  it('calcula balance consolidado multimoneda, transfiere entre divisas y realiza arqueo sin inflar ingresos', async () => {
    const store = useCuentas()
    store.actualizarTasa('VES', 50)

    await store.guardarCuenta({ nombre: 'Efectivo USD', moneda: 'USD', tipoCuenta: 'efectivo', saldoInicial: 100 })
    await store.guardarCuenta({ nombre: 'Banco VES', moneda: 'VES', tipoCuenta: 'banco', saldoInicial: 2500 })

    // 100 USD + (2500 / 50 = 50 USD) = 150 USD
    expect(store.balanceConsolidadoUsd.value).toBeCloseTo(150, 2)

    const vesId = store.cuentas.value[0].id
    const usdId = store.cuentas.value[1].id

    await store.transferirEntreCuentas({
      origenId: usdId,
      destinoId: vesId,
      montoOrigen: 20
    })

    const cuentaUsd = store.cuentas.value.find(c => c.id === usdId)
    const cuentaVes = store.cuentas.value.find(c => c.id === vesId)
    expect(cuentaUsd.saldoActual).toBeCloseTo(80, 2)
    expect(cuentaVes.saldoActual).toBeCloseTo(3500, 2)
    // Transferencias no alteran el balance consolidado ni los ingresos del mes
    expect(store.balanceConsolidadoUsd.value).toBeCloseTo(150, 2)
    expect(store.resumenMesUsd.value.ingresosUsd).toBe(0)

    const arqueo = await store.registrarArqueo({ cuentaId: usdId, saldoFisico: 85, nota: 'Cierre' })
    expect(arqueo.cuadrada).toBe(false)
    expect(arqueo.diferencia).toBe(5)
    expect(store.cuentas.value.find(c => c.id === usdId).saldoActual).toBeCloseTo(85, 2)
  })
})
