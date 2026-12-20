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

    // Intento inválido: usó 25 de un paquete de 20
    const badInsumo = await store.enviarRespuesta('Crema 8 paquete 20 use 25', { useRemoteAi: false })
    expect(badInsumo.ok).toBe(false)
    expect(badInsumo.feedback).toContain('trae 20 pero usaste 25')

    // Respuesta válida
    const goodInsumo = await store.enviarRespuesta('Crema 10 paquete 20 use 10', { useRemoteAi: false })
    expect(goodInsumo.ok).toBe(true)

    await store.enviarRespuesta('Listo', { useRemoteAi: false })
    await store.enviarRespuesta('2h a 5', { useRemoteAi: false }) // $10 MO / 10 uds = $1/ud
    await store.enviarRespuesta('0.5', { useRemoteAi: false })
    await store.enviarRespuesta('50%', { useRemoteAi: false })

    expect(store.chatComputado.value.isComplete).toBe(true)
    // Crema uso total = 5 => 5/10? wait: paquete cuesta 10 trae 20 use 10 => costo materiales unitario = 5
    // + MO unitario 1 + empaque 0.5 = 6.5 * 1.5 = 9.75
    expect(store.chatComputado.value.totals.costoTotalUnitario).toBeCloseTo(6.5, 4)
    expect(store.chatComputado.value.totals.pvpSugeridoUnitario).toBeCloseTo(9.75, 4)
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
})
