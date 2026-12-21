import { describe, it, expect } from 'vitest'
import {
  getUnitInfo,
  extractNumbersWithUnits,
  resolvePackageAndUsageUnits
} from '../src/utils/calculadoraUnits'

const calcCost = (precio, conv) => precio * (conv.useBase / conv.packBase)

describe('calculadoraUnits', () => {
  it('normaliza aliases comunes de peso, volumen, longitud y unidad', () => {
    expect(getUnitInfo('gm')?.family).toBe('masa')
    expect(getUnitInfo('gr')?.factor).toBe(1)
    expect(getUnitInfo('kg')?.factor).toBe(1000)
    expect(getUnitInfo('mg')?.factor).toBe(0.001)
    expect(getUnitInfo('lb')?.factor).toBeCloseTo(453.59237, 4)
    expect(getUnitInfo('L')?.family).toBe('volumen')
    expect(getUnitInfo('lt')?.factor).toBe(1000)
    expect(getUnitInfo('ml')?.factor).toBe(1)
    expect(getUnitInfo('gal')?.factor).toBeCloseTo(3785.411784, 4)
    expect(getUnitInfo('mm')?.family).toBe('longitud')
    expect(getUnitInfo('cm')?.factor).toBe(10)
    expect(getUnitInfo('m')?.factor).toBe(1000)
    expect(getUnitInfo('km')?.factor).toBe(1000000)
    expect(getUnitInfo('und')?.family).toBe('unidad')
  })

  it('extrae numeros junto con sus unidades en texto libre', () => {
    const tokens = extractNumbersWithUnits('Harina 1.50 paquete 1kg use 234gm')
    expect(tokens.map(t => ({ value: t.value, unit: t.unitRaw, family: t.unitInfo?.family || null }))).toEqual([
      { value: 1.5, unit: '', family: null },
      { value: 1, unit: 'kg', family: 'masa' },
      { value: 234, unit: 'gm', family: 'masa' }
    ])
  })

  it('convierte masa entre kg, gm, mg y lb', () => {
    const harina = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'kg',
      useValue: 500,
      useUnit: 'gm'
    })
    expect(harina.valid).toBe(true)
    expect(harina.family).toBe('masa')
    expect(calcCost(1.5, harina)).toBeCloseTo(0.75, 4)

    const azucar = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'kg',
      useValue: 234,
      useUnit: 'gm'
    })
    expect(azucar.valid).toBe(true)
    expect(calcCost(1.5, azucar)).toBeCloseTo(1.5 * 0.234, 4)

    const esencia = resolvePackageAndUsageUnits({
      packValue: 2,
      packUnit: 'g',
      useValue: 500,
      useUnit: 'mg'
    })
    expect(esencia.valid).toBe(true)
    expect(calcCost(4, esencia)).toBeCloseTo(1, 4)

    const carne = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'lb',
      useValue: 226.796185,
      useUnit: 'g'
    })
    expect(carne.valid).toBe(true)
    expect(calcCost(10, carne)).toBeCloseTo(5, 3)
  })

  it('convierte volumen entre galones, litros y mililitros', () => {
    const leche = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'l',
      useValue: 250,
      useUnit: 'ml'
    })
    expect(leche.valid).toBe(true)
    expect(calcCost(2, leche)).toBeCloseTo(0.5, 4)

    const aceite = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'gal',
      useValue: 1.892705,
      useUnit: 'l'
    })
    expect(aceite.valid).toBe(true)
    expect(calcCost(10, aceite)).toBeCloseTo(5, 3)
  })

  it('convierte longitud entre km, m, cm y mm', () => {
    const lazo = resolvePackageAndUsageUnits({
      packValue: 20,
      packUnit: 'm',
      useValue: 15,
      useUnit: 'mm'
    })
    expect(lazo.valid).toBe(true)
    expect(lazo.family).toBe('longitud')
    // 20m = 20000mm -> 15 / 20000 * 5 = 0.00375
    expect(calcCost(5, lazo)).toBeCloseTo(0.00375, 6)

    const cinta = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'm',
      useValue: 50,
      useUnit: 'cm'
    })
    expect(cinta.valid).toBe(true)
    expect(calcCost(2, cinta)).toBeCloseTo(1, 4)

    const rollo = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'km',
      useValue: 250,
      useUnit: 'm'
    })
    expect(rollo.valid).toBe(true)
    expect(calcCost(100, rollo)).toBeCloseTo(25, 4)
  })

  it('rechaza familias de unidades incompatibles y uso mayor al paquete', () => {
    const incompatible = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'l',
      useValue: 250,
      useUnit: 'gm'
    })
    expect(incompatible.valid).toBe(false)
    expect(incompatible.feedback).toMatch(/incompatibles/i)

    const excedido = resolvePackageAndUsageUnits({
      packValue: 1,
      packUnit: 'kg',
      useValue: 1500,
      useUnit: 'gm'
    })
    expect(excedido.valid).toBe(false)
    expect(excedido.feedback).toMatch(/usaste 1500gm/i)
  })
})
