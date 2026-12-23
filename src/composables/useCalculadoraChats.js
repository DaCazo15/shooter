import { ref, computed } from 'vue'
import { auditarRespuestaCalculadora } from '../services/calculadoraAiAuditor'
import { useOfflineSync } from './useOfflineSync'
import { reconstruirChatDesdeTurnos } from '../utils/calculadoraChatEngine'

export const CALC_CHATS_STORAGE_KEY = 'wanter_calc_chats_v1'
export const MAX_CALC_CHATS = 10
export const isCalcChatFullscreen = ref(false)

function leerChatsLocales() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CALC_CHATS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((c) => c && typeof c === 'object' && c.id)
      .slice(0, MAX_CALC_CHATS)
  } catch {
    return []
  }
}

function guardarChatsLocales(lista) {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return
  try {
    window.localStorage.setItem(CALC_CHATS_STORAGE_KEY, JSON.stringify(lista.slice(0, MAX_CALC_CHATS)))
  } catch {
    // Ignorar error de cuota de almacenamiento
  }
}

function ordenarCronologicamente(lista = []) {
  return [...lista].sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime()
    const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime()
    return timeB - timeA
  })
}

export function useCalculadoraChats({ symbolRef, materialesRef } = {}) {
  const chats = ref(ordenarCronologicamente(leerChatsLocales()))
  const activeChatId = ref(null)
  const externalCatalogChat = ref(null)
  const auditando = ref(false)
  const errorAuditoria = ref('')

  const getSymbol = () => symbolRef?.value || '$'
  const getMateriales = () => materialesRef?.value || []

  const chatsOrdenados = computed(() => ordenarCronologicamente(chats.value))
  const totalChatsLocales = computed(() => chats.value.length)
  const limiteAlcanzado = computed(() => chats.value.length >= MAX_CALC_CHATS)

  const activeChat = computed(() => {
    if (externalCatalogChat.value) return externalCatalogChat.value
    if (!activeChatId.value) return null
    return chats.value.find((c) => c.id === activeChatId.value) || null
  })

  const chatComputado = computed(() => {
    if (!activeChat.value) return null
    return reconstruirChatDesdeTurnos(activeChat.value.turnos || [], {
      symbol: getSymbol(),
      materialesInventario: getMateriales()
    })
  })

  const persistirLocales = () => {
    chats.value = ordenarCronologicamente(chats.value)
    guardarChatsLocales(chats.value)
  }

  const sincronizarMetadatos = (chatObj) => {
    const comp = reconstruirChatDesdeTurnos(chatObj.turnos || [], {
      symbol: getSymbol(),
      materialesInventario: getMateriales()
    })
    chatObj.productType = comp.productType
    chatObj.title = comp.draft.nombreProyecto || 'Borrador sin nombre'
    chatObj.status = comp.isComplete ? 'finalizado' : 'borrador'
    chatObj.updatedAt = new Date().toISOString()
    chatObj.summary = {
      pvp: Number(comp.totals.pvpSugeridoUnitario.toFixed(2)),
      costo: Number(comp.totals.costoTotalUnitario.toFixed(2)),
      gananciaLote: Number(comp.totals.gananciaTotalLote.toFixed(2)),
      cantidad: comp.draft.cantidadProduccion || 1
    }
  }

  const crearNuevoChat = () => {
    if (limiteAlcanzado.value) {
      return {
        ok: false,
        reason: 'LIMIT_REACHED',
        message: `Has alcanzado el máximo de ${MAX_CALC_CHATS} chats (incluyendo borradores). Borra uno de la lista para crear otro.`
      }
    }

    const now = new Date().toISOString()
    const nuevo = {
      id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: 'Nuevo cálculo',
      productType: 'unico',
      status: 'borrador',
      turnos: [],
      summary: { pvp: 0, costo: 0, gananciaLote: 0, cantidad: 1 },
      createdAt: now,
      updatedAt: now
    }

    externalCatalogChat.value = null
    chats.value.unshift(nuevo)
    activeChatId.value = nuevo.id
    isCalcChatFullscreen.value = true
    errorAuditoria.value = ''
    persistirLocales()
    return { ok: true, chat: nuevo }
  }

  const abrirChat = (chatId) => {
    externalCatalogChat.value = null
    errorAuditoria.value = ''
    const encontrado = chats.value.find((c) => c.id === chatId)
    if (!encontrado) return false
    activeChatId.value = encontrado.id
    isCalcChatFullscreen.value = true
    return true
  }

  const cerrarChat = () => {
    if (activeChatId.value && !externalCatalogChat.value) {
      const current = chats.value.find((c) => c.id === activeChatId.value)
      if (current && (!current.turnos || current.turnos.length === 0)) {
        chats.value = chats.value.filter((c) => c.id !== current.id)
        persistirLocales()
      }
    }
    activeChatId.value = null
    externalCatalogChat.value = null
    isCalcChatFullscreen.value = false
    errorAuditoria.value = ''
  }

  const eliminarChat = (chatId) => {
    chats.value = chats.value.filter((c) => c.id !== chatId)
    if (activeChatId.value === chatId) {
      activeChatId.value = null
    }
    persistirLocales()
  }

  const duplicarChat = (sourceChat, customTitle = '') => {
    if (!sourceChat) return { ok: false, reason: 'INVALID_SOURCE', message: 'No se encontró el cálculo a duplicar.' }
    if (limiteAlcanzado.value) {
      return {
        ok: false,
        reason: 'LIMIT_REACHED',
        message: `Has alcanzado el máximo de ${MAX_CALC_CHATS} chats. Borra uno de la lista para duplicar este cálculo.`
      }
    }

    const now = new Date().toISOString()
    const rawTurnos = JSON.parse(JSON.stringify(sourceChat.turnos || []))
    const clonedTurnos = rawTurnos.length > 0 && rawTurnos[rawTurnos.length - 1]?.step === 'margen'
      ? rawTurnos.slice(0, -1)
      : rawTurnos
    const baseName = customTitle || (sourceChat.title && sourceChat.title !== 'Nuevo cálculo' ? `${sourceChat.title} (copia)` : 'Cálculo duplicado')

    const nombreIdx = clonedTurnos.findIndex((t) => t.step === 'nombre')
    if (nombreIdx !== -1) {
      clonedTurnos[nombreIdx].rawText = baseName
      clonedTurnos[nombreIdx].parsedData = {
        ...(clonedTurnos[nombreIdx].parsedData || {}),
        nombre: baseName
      }
    }

    const duplicado = {
      id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: baseName,
      productType: sourceChat.productType || 'unico',
      status: 'borrador',
      turnos: clonedTurnos,
      createdAt: now,
      updatedAt: now
    }
    sincronizarMetadatos(duplicado)

    externalCatalogChat.value = null
    chats.value.unshift(duplicado)
    activeChatId.value = duplicado.id
    isCalcChatFullscreen.value = true
    errorAuditoria.value = ''
    persistirLocales()
    return { ok: true, chat: duplicado }
  }

  const iniciarChatParaProducto = (producto) => {
    if (!producto) return false
    if (producto.calculo_chat) return abrirChatDeProducto(producto)
    externalCatalogChat.value = {
      id: `cat_${producto.id}`,
      linkedProductId: producto.id,
      linkedProduct: producto,
      title: producto.titulo || 'Producto del catálogo',
      productType: 'unico',
      status: 'borrador',
      turnos: [],
      summary: { pvp: producto.precio || 0, costo: producto.costo || 0, gananciaLote: 0, cantidad: producto.stock || 1 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    activeChatId.value = null
    isCalcChatFullscreen.value = true
    errorAuditoria.value = ''
    return true
  }

  const abrirChatDeProducto = (producto) => {
    if (!producto?.calculo_chat) return false
    const snapshot = JSON.parse(JSON.stringify(producto.calculo_chat))
    externalCatalogChat.value = {
      id: `cat_${producto.id}`,
      linkedProductId: producto.id,
      linkedProduct: producto,
      title: producto.titulo || snapshot.title || 'Producto del catálogo',
      productType: snapshot.productType || 'unico',
      status: 'finalizado',
      turnos: Array.isArray(snapshot.turnos) ? snapshot.turnos : [],
      summary: snapshot.summary || { pvp: producto.precio || 0, costo: producto.costo || 0, gananciaLote: 0, cantidad: producto.stock || 1 },
      createdAt: snapshot.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    activeChatId.value = null
    isCalcChatFullscreen.value = true
    errorAuditoria.value = ''
    return true
  }

  const exportarSnapshotParaCatalogo = () => {
    if (!activeChat.value) return null
    return {
      version: 1,
      title: activeChat.value.title,
      productType: activeChat.value.productType,
      status: activeChat.value.status,
      turnos: JSON.parse(JSON.stringify(activeChat.value.turnos || [])),
      summary: activeChat.value.summary || null,
      createdAt: activeChat.value.createdAt,
      updatedAt: new Date().toISOString()
    }
  }

  /**
   * Al publicar en catálogo por primera vez, se libera el cupo de los 10 chats locales.
   */
  const liberarChatTrasPublicar = (chatId, productoCreado) => {
    if (chatId && !String(chatId).startsWith('cat_')) {
      chats.value = chats.value.filter((c) => c.id !== chatId)
      persistirLocales()
    }
    if (productoCreado) {
      abrirChatDeProducto(productoCreado)
    }
  }

  const enviarRespuesta = async (rawText, { useRemoteAi = true } = {}) => {
    const target = activeChat.value
    const comp = chatComputado.value
    if (!target || !comp) return { ok: false }
    if (comp.isComplete) {
      return {
        ok: false,
        feedback: 'El cálculo ya llegó al final. Toca cualquier respuesta tuya para editarla si deseas cambiar algún dato.'
      }
    }

    auditando.value = true
    errorAuditoria.value = ''

    try {
      const resultado = await auditarRespuestaCalculadora({
        step: comp.currentStep,
        userText: rawText,
        productType: comp.productType,
        draft: comp.draft,
        currencySymbol: getSymbol(),
        useRemoteAi
      })

      if (!resultado.valid) {
        if (resultado.offlineBlocked) {
          useOfflineSync().notifyOfflineRequired()
        }
        errorAuditoria.value = resultado.feedback || 'Respuesta no válida para este paso.'
        return { ok: false, feedback: errorAuditoria.value }
      }

      target.turnos.push({
        id: Date.now() + Math.random(),
        step: comp.currentStep,
        rawText: String(rawText || '').trim(),
        parsedData: resultado.parsedData,
        auditSource: resultado.source || 'local'
      })

      sincronizarMetadatos(target)
      if (!externalCatalogChat.value) {
        persistirLocales()
      }
      return { ok: true }
    } finally {
      auditando.value = false
    }
  }

  const editarTurno = async (turnIndex, nuevoTexto, { useRemoteAi = true } = {}) => {
    const target = activeChat.value
    if (!target || !target.turnos[turnIndex]) return { ok: false }

    const prevTurns = target.turnos.slice(0, turnIndex)
    const prevComp = reconstruirChatDesdeTurnos(prevTurns, {
      symbol: getSymbol(),
      materialesInventario: getMateriales()
    })
    const step = target.turnos[turnIndex].step || prevComp.currentStep

    auditando.value = true
    errorAuditoria.value = ''

    try {
      const resultado = await auditarRespuestaCalculadora({
        step,
        userText: nuevoTexto,
        productType: prevComp.productType,
        draft: prevComp.draft,
        currencySymbol: getSymbol(),
        useRemoteAi
      })

      if (!resultado.valid) {
        if (resultado.offlineBlocked) {
          useOfflineSync().notifyOfflineRequired()
        }
        errorAuditoria.value = resultado.feedback || 'No se pudo validar el nuevo valor.'
        return { ok: false, feedback: errorAuditoria.value }
      }

      const oldTipo = target.turnos[turnIndex]?.parsedData?.productType
      const newTipo = resultado.parsedData?.productType

      target.turnos[turnIndex] = {
        ...target.turnos[turnIndex],
        rawText: String(nuevoTexto || '').trim(),
        parsedData: resultado.parsedData,
        auditSource: resultado.source || 'local'
      }

      // Si cambió el tipo de producto (ej: único <-> repostería), conservar hasta nombre/cantidad compatibles
      if (step === 'tipo' && oldTipo && newTipo && oldTipo !== newTipo) {
        const compatibleSteps = new Set(['tipo', 'nombre', 'cantidad_lote'])
        target.turnos = target.turnos.filter((t, idx) => idx === 0 || compatibleSteps.has(t.step))
      }

      sincronizarMetadatos(target)
      if (!externalCatalogChat.value) {
        persistirLocales()
      }
      return { ok: true }
    } finally {
      auditando.value = false
    }
  }

  return {
    chats: chatsOrdenados,
    activeChat,
    activeChatId,
    externalCatalogChat,
    chatComputado,
    totalChatsLocales,
    limiteAlcanzado,
    auditando,
    errorAuditoria,
    crearNuevoChat,
    abrirChat,
    cerrarChat,
    eliminarChat,
    duplicarChat,
    abrirChatDeProducto,
    iniciarChatParaProducto,
    exportarSnapshotParaCatalogo,
    liberarChatTrasPublicar,
    enviarRespuesta,
    editarTurno
  }
}
