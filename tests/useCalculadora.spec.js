import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

import { useCalculadora } from '../src/composables/useCalculadora'

describe('useCalculadora', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear()
  })
  it('calcula correctamente costo por paquete, mano de obra, indirectos y PVP sugerido', () => {
    const calc = useCalculadora()
    // Item por defecto: precioPaquete=7.5, unidadesPaquete=20, cantidadUso=9 => 7.5/20*9 = 3.375
    expect(calc.costoMaterialesUnitario.value).toBeCloseTo(3.375, 4)

    calc.cantidadProduccion.value = 2
    calc.horasTrabajo.value = 2
    calc.precioHora.value = 5 // 10 total / 2 uds = 5 por unidad
    calc.costoEmpaqueEnvio.value = 1.625
    calc.setMargen(50)

    expect(calc.costoManoObraUnitario.value).toBeCloseTo(5, 4)
    expect(calc.costoIndirectoUnitario.value).toBeCloseTo(1.625, 4)
    expect(calc.costoTotalUnitario.value).toBeCloseTo(10, 4)
    expect(calc.pvpSugeridoUnitario.value).toBeCloseTo(15, 4)
    expect(calc.gananciaNetaUnitaria.value).toBeCloseTo(5, 4)
    expect(calc.gananciaTotalLote.value).toBeCloseTo(10, 4)
    expect(calc.facturacionTotalLote.value).toBeCloseTo(30, 4)
  })

  it('soporta items por unidad y por lote sin dividir por cero', () => {
    const calc = useCalculadora()
    calc.cantidadProduccion.value = 4
    calc.items.value = [
      { id: 1, nombre: 'Caja', tipo: 'unidad', costoFijoUnidad: 1.5 },
      { id: 2, nombre: 'Gas', tipo: 'lote', costoFijoLote: 8 },
      { id: 3, nombre: 'Cero', tipo: 'paquete', precioPaquete: 10, unidadesPaquete: 0, cantidadUso: 1 }
    ]

    // 1.5 + (8/4) + 0 = 3.5
    expect(calc.costoMaterialesUnitario.value).toBeCloseTo(3.5, 4)
  })

  it('permite agregar y eliminar items manteniendo al menos uno', () => {
    const calc = useCalculadora()
    expect(calc.items.value).toHaveLength(1)

    calc.agregarItem('unidad')
    expect(calc.items.value).toHaveLength(2)

    calc.eliminarItem(1)
    expect(calc.items.value).toHaveLength(1)

    calc.eliminarItem(0)
    expect(calc.items.value).toHaveLength(1)
  })

  it('aplica el preset de calculadora para tienda de ropa', () => {
    const calc = useCalculadora()
    const ok = calc.aplicarPresetRubro('ropa')
    expect(ok).toBe(true)
    expect(calc.nombreProyecto.value).toContain('Blusa')
    expect(calc.cantidadProduccion.value).toBe(12)
    expect(calc.costoMaterialesUnitario.value).toBeCloseTo(11.5, 4)
  })

  it('persiste borrador y pasoActual en localStorage al navegar y lo limpia al reiniciar', async () => {
    const calc1 = useCalculadora()
    calc1.nombreProyecto.value = 'Vestido Gala'
    calc1.pasoActual.value = 2
    await Promise.resolve()

    const calc2 = useCalculadora()
    expect(calc2.nombreProyecto.value).toBe('Vestido Gala')
    expect(calc2.pasoActual.value).toBe(2)
    expect(calc2.tieneBorradorGuardado.value).toBe(true)

    calc2.reiniciarCalculadora()
    expect(calc2.nombreProyecto.value).toBe('')
    expect(calc2.pasoActual.value).toBe(0)
    expect(calc2.tieneBorradorGuardado.value).toBe(false)
  })
})
