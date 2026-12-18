import { describe, it, expect } from 'vitest'
import { neuralCopilot } from '../src/services/tfCopilot/model'
import { generarConsejoConversacional } from '../src/services/tfCopilot/adviceEngine'

describe('Wanter Copilot engine', () => {
  it('entrena la red neuronal local y responde consultas de costos e inventario', async () => {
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
  })
})
