import { describe, it, expect } from 'vitest'
import { enriquecerClientesConPedidos } from '../src/utils/clientesMetrics'

describe('clientesMetrics', () => {
  it('calcula pedidos reales, gasto acumulado y saldo pendiente cruzando teléfono y nombre', () => {
    const clientes = [
      { id: 'c1', nombre: 'Ana', apellido: 'Pérez', telefono: '+58 412-5550101', cantidadPedidos: 0 },
      { id: 'c2', nombre: 'Luis', apellido: 'Gómez', telefono: '04149998877', cantidadPedidos: 1 },
      { id: 'c3', nombre: 'Rosa', apellido: 'Díaz', telefono: '04120001122', cantidadPedidos: 0 }
    ]

    const pedidos = [
      { id: 'p1', clienteNombre: 'Ana Pérez', clienteTelefono: '04125550101', total: 100, abonos: [{ monto: 40 }] },
      { id: 'p2', clienteNombre: 'Ana Pérez', clienteTelefono: '', total: 50, abonos: [{ monto: 50 }] },
      { id: 'p3', clienteNombre: 'Otro', clienteTelefono: '584149998877', total: 80, abonos: [] }
    ]

    const result = enriquecerClientesConPedidos(clientes, pedidos)

    expect(result[0].totalPedidosReales).toBe(2)
    expect(result[0].totalGastado).toBe(150)
    expect(result[0].saldoPendiente).toBe(60)

    expect(result[1].totalPedidosReales).toBe(1)
    expect(result[1].totalGastado).toBe(80)
    expect(result[1].saldoPendiente).toBe(80)

    expect(result[2].totalPedidosReales).toBe(0)
    expect(result[2].totalGastado).toBe(0)
    expect(result[2].saldoPendiente).toBe(0)
  })
})
