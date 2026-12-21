import { describe, it, expect, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useCalculadoraChats, MAX_CALC_CHATS } from '../src/composables/useCalculadoraChats'

describe('useCalculadoraChats (Calculadora Conversacional JSON)', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear()
  })

  it('completa flujo rápido de producto único (ropa/reventa) y permite editar respuestas pasadas', async () => {
    const store = useCalculadoraChats({ symbolRef: ref('$'), materialesRef: ref([]) })

    const creado = store.crearNuevoChat()
    expect(creado.ok).toBe(true)
    expect(store.chatComputado.value.isComplete).toBe(false)

    await store.enviarRespuesta('Producto único', { useRemoteAi: false })
    await store.enviarRespuesta('Blusa Lino', { useRemoteAi: false })
    await store.enviarRespuesta('2', { useRemoteAi: false })
    await store.enviarRespuesta('10', { useRemoteAi: false })
    await store.enviarRespuesta('0', { useRemoteAi: false })
    await store.enviarRespuesta('50%', { useRemoteAi: false })

    expect(store.chatComputado.value.isComplete).toBe(true)
    expect(store.chatComputado.value.draft.nombreProyecto).toBe('Blusa Lino')
    expect(store.chatComputado.value.totals.costoTotalUnitario).toBeCloseTo(10, 4)
    expect(store.chatComputado.value.totals.pvpSugeridoUnitario).toBeCloseTo(15, 4)

    // Editar margen (turno 5) de 50% a 100% sin reiniciar el chat
    const editRes = await store.editarTurno(5, '100%', { useRemoteAi: false })
    expect(editRes.ok).toBe(true)
    expect(store.chatComputado.value.draft.margenGanancia).toBe(100)
    expect(store.chatComputado.value.totals.pvpSugeridoUnitario).toBeCloseTo(20, 4)
  })

  it('adapta preguntas para repostería y audita coherencia de insumos (uso > paquete)', async () => {
    const store = useCalculadoraChats({ symbolRef: ref('$'), materialesRef: ref([]) })
    store.crearNuevoChat()

    await store.enviarRespuesta('reposteria', { useRemoteAi: false })
    await store.enviarRespuesta('Torta Tres Leches', { useRemoteAi: false })
    await store.enviarRespuesta('10', { useRemoteAi: false })

    // Paso 1: Receta — Intento inválido: usó 25 de un paquete de 20
    const badInsumo = await store.enviarRespuesta('Crema 8 paquete 20 use 25', { useRemoteAi: false })
    expect(badInsumo.ok).toBe(false)
    expect(badInsumo.feedback).toContain('trae 20 pero usaste 25')

    // Ingrediente de receta por cada unidad explicitado con [alcance:unidad] -> $5/ud
    const goodInsumo = await store.enviarRespuesta('Crema 10 paquete 20 use 10 [alcance:unidad]', { useRemoteAi: false })
    expect(goodInsumo.ok).toBe(true)

    // Termina receta -> pasa a empaque
    await store.enviarRespuesta('Listo', { useRemoteAi: false })
    expect(store.chatComputado.value.currentStep).toBe('empaque')

    // Sin empaque o agrega material y cierra empaque
    await store.enviarRespuesta('Sin empaque', { useRemoteAi: false })
    await store.enviarRespuesta('2h a 5', { useRemoteAi: false }) // $10 MO / 10 uds = $1/ud
    await store.enviarRespuesta('0.5', { useRemoteAi: false })
    await store.enviarRespuesta('50%', { useRemoteAi: false })

    expect(store.chatComputado.value.isComplete).toBe(true)
    // Crema por unidad = 5 + MO unitario 1 + extras 0.5 = 6.5 * 1.5 = 9.75
    expect(store.chatComputado.value.totals.costoTotalUnitario).toBeCloseTo(6.5, 4)
    expect(store.chatComputado.value.totals.pvpSugeridoUnitario).toBeCloseTo(9.75, 4)
  })

  it('soporta categoría Cocina con conversión de unidades en receta (kg->gm) y empaque (m->mm)', async () => {
    const store = useCalculadoraChats({ symbolRef: ref('$'), materialesRef: ref([]) })
    store.crearNuevoChat()

    await store.enviarRespuesta('cocina', { useRemoteAi: false })
    await store.enviarRespuesta('Almuerzo Ejecutivo', { useRemoteAi: false })
    await store.enviarRespuesta('5 porciones', { useRemoteAi: false })
    expect(store.chatComputado.value.currentStep).toBe('receta')

    // Intento incompatible en receta: paquete en litros vs uso en gramos
    const incompatible = await store.enviarRespuesta('Aceite 4 paquete 1L use 200gm', { useRemoteAi: false })
    expect(incompatible.ok).toBe(false)

    // Ingrediente de receta en kg -> gm (por defecto alcance: 'lote', se divide entre 5 porciones)
    // Harina 1.50 paquete 1kg use 500gm => costoUso = 0.75 => 0.75 / 5 = 0.15 por porción
    const harina = await store.enviarRespuesta('Harina 1.50 paquete 1kg use 500gm', { useRemoteAi: false })
    expect(harina.ok).toBe(true)

    await store.enviarRespuesta('Listo', { useRemoteAi: false })
    expect(store.chatComputado.value.currentStep).toBe('empaque')

    // Material de empaque en m -> mm (por defecto alcance: 'unidad')
    // Lazo 200 paquete 20m use 100mm => 0.1m / 20m * 200 = 1.00 por porción
    const lazo = await store.enviarRespuesta('Lazo 200 paquete 20m use 100mm', { useRemoteAi: false })
    expect(lazo.ok).toBe(true)

    await store.enviarRespuesta('Listo', { useRemoteAi: false })
    await store.enviarRespuesta('0', { useRemoteAi: false })
    await store.enviarRespuesta('0', { useRemoteAi: false })
    await store.enviarRespuesta('100%', { useRemoteAi: false })

    expect(store.chatComputado.value.isComplete).toBe(true)
    // 0.15 (receta por porción) + 1.00 (empaque por porción) = 1.15 -> PVP 100% = 2.30
    expect(store.chatComputado.value.totals.costoTotalUnitario).toBeCloseTo(1.15, 4)
    expect(store.chatComputado.value.totals.pvpSugeridoUnitario).toBeCloseTo(2.3, 4)
  })

  it('respeta límite de 10 chats incluyendo borradores, orden cronológico, duplicar y liberar al publicar en catálogo', async () => {
    const store = useCalculadoraChats({ symbolRef: ref('$'), materialesRef: ref([]) })

    for (let i = 1; i <= MAX_CALC_CHATS; i++) {
      const res = store.crearNuevoChat()
      expect(res.ok).toBe(true)
      await store.enviarRespuesta('Producto único', { useRemoteAi: false })
      await store.enviarRespuesta(`Producto ${i}`, { useRemoteAi: false })
      store.cerrarChat()
    }

    expect(store.totalChatsLocales.value).toBe(MAX_CALC_CHATS)
    expect(store.limiteAlcanzado.value).toBe(true)

    // El intento #11 debe rechazarse
    const blocked = store.crearNuevoChat()
    expect(blocked.ok).toBe(false)
    expect(blocked.reason).toBe('LIMIT_REACHED')

    // Borrar 1 libera cupo y permite duplicar
    const primeroId = store.chats.value[0].id
    store.eliminarChat(primeroId)
    expect(store.totalChatsLocales.value).toBe(9)

    const dup = store.duplicarChat(store.chats.value[0])
    expect(dup.ok).toBe(true)
    expect(store.totalChatsLocales.value).toBe(10)
    expect(dup.chat.title).toContain('(copia)')

    // Al publicar en catálogo, se libera el cupo de localStorage y se reabre vinculado
    const snapshot = store.exportarSnapshotParaCatalogo()
    store.liberarChatTrasPublicar(dup.chat.id, {
      id: 'prod_99',
      titulo: dup.chat.title,
      precio: 25,
      costo: 10,
      stock: 5,
      calculo_chat: snapshot
    })

    expect(store.totalChatsLocales.value).toBe(9)
    expect(store.externalCatalogChat.value?.linkedProductId).toBe('prod_99')
  })

  it('suma múltiples gastos extras en lenguaje natural y duplica cálculos finalizados como borrador editable', async () => {
    const store = useCalculadoraChats({ symbolRef: ref('$'), materialesRef: ref([]) })
    store.crearNuevoChat()

    await store.enviarRespuesta('Producto único', { useRemoteAi: false })
    await store.enviarRespuesta('Franelas', { useRemoteAi: false })
    await store.enviarRespuesta('6', { useRemoteAi: false })
    await store.enviarRespuesta('7.50', { useRemoteAi: false })
    await store.enviarRespuesta('El envío que son 2.5 y el empaque que son de cada una que son 0.5', { useRemoteAi: false })

    // Verifica que Wanter muestre lo auditado y sume 2.5 + 0.5 = 3.00
    const botMsgs = store.chatComputado.value.messages.filter((m) => m.role === 'assistant')
    expect(botMsgs[botMsgs.length - 1].text).toContain('+$3.00/ud')

    await store.enviarRespuesta('50%', { useRemoteAi: false })
    expect(store.chatComputado.value.isComplete).toBe(true)
    expect(store.chatComputado.value.totals.costoIndirectoUnitario).toBeCloseTo(3, 4)
    expect(store.chatComputado.value.totals.costoTotalUnitario).toBeCloseTo(10.5, 4)
    expect(store.chatComputado.value.totals.pvpSugeridoUnitario).toBeCloseTo(15.75, 4)

    // Al duplicar un cálculo finalizado, debe abrirse como 'borrador' editable antes del margen final
    const snapshot = store.exportarSnapshotParaCatalogo()
    const dup = store.duplicarChat(snapshot, 'Franelas (copia)')
    expect(dup.ok).toBe(true)
    expect(dup.chat.status).toBe('borrador')
    expect(store.chatComputado.value.isComplete).toBe(false)
    expect(store.chatComputado.value.currentStep).toBe('margen')
  })
})
