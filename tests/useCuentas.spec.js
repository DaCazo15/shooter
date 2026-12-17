import { describe, it, expect, vi } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid.js', () => ({
  resolverUid: () => 'demo-user-1'
}))

import { useCuentas } from '../src/composables/useCuentas'

describe('useCuentas', () => {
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
})
