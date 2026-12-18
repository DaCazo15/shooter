import { describe, it, expect } from 'vitest'
import { neuralCopilot } from '../src/services/tfCopilot/model'
import { generarConsejoConversacional } from '../src/services/tfCopilot/adviceEngine'

describe('Wanter Copilot engine', () => {
  it('entrena la red neuronal local y responde consultas de costos', async () => {
    await neuralCopilot.entrenar()
    const texto = '¿Cómo calculo el precio de una pulsera?'
    const pred = await neuralCopilot.predecirIntencion(texto)

    expect(pred.intent).toBeTruthy()
    const respuesta = generarConsejoConversacional(pred.intent, texto, {
      confianza: pred.confidence,
      user: { businessName: 'Taller Luna', currencySymbol: '$' },
      clientes: [],
      catalogo: [],
      materiales: [],
      proveedores: []
    })

    expect(respuesta.length).toBeGreaterThan(40)
    expect(respuesta).not.toContain('Pandi')
  })

  it('responde "¿Cómo está mi inventario hoy?" con datos reales del inventario', async () => {
    const texto = '¿Cómo está mi inventario hoy?'
    const pred = await neuralCopilot.predecirIntencion(texto)
    const respuesta = generarConsejoConversacional(pred.intent, texto, {
      user: { currencySymbol: '$' },
      materiales: [
        { nombre: 'Cinta satinada', cantidad: 2, stockMinimo: 5, costoUnitario: 3.5 },
        { nombre: 'Perlas', cantidad: 20, stockMinimo: 5, costoUnitario: 1 }
      ]
    })

    expect(respuesta).toContain('Total de materiales registrados')
    expect(respuesta).toContain('2 insumos')
    expect(respuesta).toContain('Cinta satinada')
  })

  it('consulta datos reales de pedidos, cuentas y agenda sin referencias a Pandi', async () => {
    const pedidosPred = await neuralCopilot.predecirIntencion('¿Qué pedidos tengo pendientes por entregar?')
    const pedidosResp = generarConsejoConversacional(pedidosPred.intent, '¿Qué pedidos tengo pendientes por entregar?', {
      user: { currencySymbol: '$' },
      pedidos: [
        {
          clienteNombre: 'Ana',
          descripcion: 'Ramo 12 rosas',
          total: 40,
          abonos: [{ monto: 20 }],
          estadoTaller: 'en_proceso',
          fechaEntrega: '2026-12-20'
        }
      ]
    })
    expect(pedidosResp).toContain('En taller')
    expect(pedidosResp).toContain('Por cobrar:')
    expect(pedidosResp).toContain('$20.00')

    const cuentasPred = await neuralCopilot.predecirIntencion('¿Cuánto dinero tengo en mis cuentas o caja?')
    const cuentasResp = generarConsejoConversacional(cuentasPred.intent, '¿Cuánto dinero tengo en mis cuentas o caja?', {
      cuentas: [{ nombre: 'Caja Principal', moneda: 'USD', saldoActual: 185 }],
      movimientos: [{ tipo: 'ingreso', monto: 50 }]
    })
    expect(cuentasResp).toContain('Caja Principal')
    expect(cuentasResp).toContain('185.00')

    const hoy = new Date().toISOString().slice(0, 10)
    const agendaPred = await neuralCopilot.predecirIntencion('¿Qué tareas o pendientes tengo en mi agenda hoy?')
    const agendaResp = generarConsejoConversacional(agendaPred.intent, '¿Qué tareas o pendientes tengo en mi agenda hoy?', {
      tareas: [{ titulo: 'Comprar cintas', fecha: hoy, hora: '10:00', estado: 'pendiente', prioridad: 'alta' }]
    })
    expect(agendaResp).toContain('Comprar cintas')
    expect(agendaResp).toContain('Para hoy')
  })
})
