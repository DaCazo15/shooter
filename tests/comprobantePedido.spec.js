import { describe, it, expect } from 'vitest'
import {
  calcularTotalAbonado,
  calcularSaldoPendiente,
  generarTextoComprobantePedido,
  generarTextoCotizacionCalculadora
} from '../src/utils/comprobantePedido'

describe('comprobantePedido', () => {
  it('calcula total abonado y saldo pendiente correctamente', () => {
    const pedido = {
      total: 100,
      abonos: [{ monto: 30 }, { monto: 20 }]
    }

    expect(calcularTotalAbonado(pedido)).toBe(50)
    expect(calcularSaldoPendiente(pedido)).toBe(50)
  })

  it('nunca devuelve saldo pendiente negativo si se excede el total', () => {
    const pedido = {
      total: 40,
      abonos: [{ monto: 45 }]
    }

    expect(calcularSaldoPendiente(pedido)).toBe(0)
  })

  it('genera el texto del comprobante con porcentaje y saldo', () => {
    const texto = generarTextoComprobantePedido(
      {
        clienteNombre: 'Ana',
        descripcion: 'Collar artesanal',
        estadoTaller: 'en_proceso',
        total: 80,
        abonos: [{ monto: 40 }]
      },
      'Taller Luna'
    )

    expect(texto).toContain('Taller Luna')
    expect(texto).toContain('Ana')
    expect(texto).toContain('Total abonado (50%):* $40.00')
    expect(texto).toContain('Saldo pendiente:* $40.00')
  })

  it('genera cotización con anticipo del 50%', () => {
    const texto = generarTextoCotizacionCalculadora({
      nombreProyecto: 'Ramo Eterno',
      cantidadProduccion: 2,
      pvpSugeridoUnitario: 25,
      facturacionTotalLote: 50,
      nombreMarca: 'Wanter',
      symbol: '$'
    })

    expect(texto).toContain('Ramo Eterno')
    expect(texto).toContain('Total estimado:* $50.00')
    expect(texto).toContain('50% de anticipo:* $25.00')
  })
})
