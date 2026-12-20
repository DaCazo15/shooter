/**
 * Motor conversacional determinístico para la Calculadora de Costos tipo Chat.
 * Permite avanzar por pasos adaptados al rubro/tipo de producto, auditar respuestas
 * localmente y reconstruir todo el chat al editar cualquier burbuja anterior.
 */

export const PRODUCT_TYPES = [
  {
    id: 'unico',
    titulo: 'Producto único (ropa, calzado, reventa)',
    corto: 'Producto único',
    icono: 'bi-bag-heart-fill',
    ejemploNombre: 'Blusa Lino / Tenis Urbanos / Licuadora'
  },
  {
    id: 'reposteria',
    titulo: 'Repostería / Alimentos',
    corto: 'Repostería',
    icono: 'bi-cake2-fill',
    ejemploNombre: 'Torta Tres Leches / Caja 6 Cupcakes'
  },
  {
    id: 'arreglo',
    titulo: 'Arreglo / Manualidad / Bisutería',
    corto: 'Arreglo / Taller',
    icono: 'bi-gift-fill',
    ejemploNombre: 'Caja Día de la Madre / Pulsera Perlas'
  },
  {
    id: 'personalizado',
    titulo: 'Otro / Servicio personalizado',
    corto: 'Personalizado',
    icono: 'bi-stars',
    ejemploNombre: 'Diseño personalizado / Kit especial'
  }
]

export const DEFAULT_MARGEN = 50

export function getTipoProductoMeta(typeId) {
  return PRODUCT_TYPES.find((t) => t.id === typeId) || PRODUCT_TYPES[0]
}

export function detectarTipoDesdeNiche(nicheId = '') {
  const id = String(nicheId || '').toLowerCase()
  if (id === 'ropa') return 'unico'
  if (id === 'reposteria') return 'reposteria'
  if (id === 'regalos' || id === 'bisuteria') return 'arreglo'
  return ''
}

export function getStepSequence(productType = 'unico') {
  if (productType === 'unico') {
    return ['tipo', 'nombre', 'cantidad_lote', 'costo_unico', 'extras', 'margen', 'final']
  }
  return ['tipo', 'nombre', 'cantidad_lote', 'insumo', 'mano_obra', 'extras', 'margen', 'final']
}

export function calcularTotalesDraft(draft = {}) {
  const cantProd = Math.max(1, parseFloat(draft.cantidadProduccion) || 1)
  const items = Array.isArray(draft.items) ? draft.items : []

  const calcularCostoUnitarioItem = (item) => {
    if (!item) return 0
    if (item.tipo === 'unidad') return parseFloat(item.costoFijoUnidad) || 0
    if (item.tipo === 'lote') {
      const totalLote = parseFloat(item.costoFijoLote) || 0
      return totalLote / cantProd
    }
    const precio = parseFloat(item.precioPaquete) || 0
    const uds = parseFloat(item.unidadesPaquete) || 0
    const uso = parseFloat(item.cantidadUso) || 0
    if (uds <= 0) return 0
    return (precio / uds) * uso
  }

  const calcularInversionItem = (item) => {
    if (!item) return 0
    if (item.tipo === 'unidad') return (parseFloat(item.costoFijoUnidad) || 0) * cantProd
    if (item.tipo === 'lote') return parseFloat(item.costoFijoLote) || 0
    return parseFloat(item.precioPaquete) || 0
  }

  const inversionTotalCompras = items.reduce((acc, item) => acc + calcularInversionItem(item), 0)
  const costoMaterialesUnitario = items.reduce((acc, item) => acc + calcularCostoUnitarioItem(item), 0)

  const totalMO = (parseFloat(draft.horasTrabajo) || 0) * (parseFloat(draft.precioHora) || 0)
  const costoManoObraUnitario = totalMO / cantProd
  const costoIndirectoUnitario = parseFloat(draft.costoEmpaqueEnvio) || 0

  const costoTotalUnitario = costoMaterialesUnitario + costoManoObraUnitario + costoIndirectoUnitario
  const margen = parseFloat(draft.margenGanancia) || 0
  const pvpSugeridoUnitario = costoTotalUnitario * (1 + margen / 100)
  const gananciaNetaUnitaria = pvpSugeridoUnitario - costoTotalUnitario
  const gananciaTotalLote = gananciaNetaUnitaria * cantProd
  const facturacionTotalLote = pvpSugeridoUnitario * cantProd

  return {
    inversionTotalCompras,
    costoMaterialesUnitario,
    costoManoObraUnitario,
    costoIndirectoUnitario,
    costoTotalUnitario,
    pvpSugeridoUnitario,
    gananciaNetaUnitaria,
    gananciaTotalLote,
    facturacionTotalLote
  }
}

export function getPromptForStep(step, { productType = 'unico', draft = {}, symbol = '$', materialesInventario = [] } = {}) {
  const meta = getTipoProductoMeta(productType)
  const cant = Math.max(1, Number(draft.cantidadProduccion) || 1)
  const itemsCount = Array.isArray(draft.items) ? draft.items.length : 0

  switch (step) {
    case 'tipo':
      return {
        text: '¡Hola! Soy Wanter 👋 ¿Qué tipo de producto vamos a calcular hoy? Así adapto las preguntas a tu negocio:',
        chips: PRODUCT_TYPES.map((t) => ({
          label: t.corto,
          value: t.id,
          icon: t.icono
        })),
        placeholder: 'Ej: Producto único, Repostería, Arreglo...'
      }

    case 'nombre':
      return {
        text: `Perfecto (${meta.corto}). ¿Cómo se llama el producto o pedido que estás calculando?`,
        chips: [],
        placeholder: `Ej: ${meta.ejemploNombre}`
      }

    case 'cantidad_lote':
      return {
        text:
          productType === 'reposteria'
            ? `Anotado: **${draft.nombreProyecto}**. ¿Cuántas porciones, unidades o cajas rinde esta preparación?`
            : `Anotado: **${draft.nombreProyecto}**. ¿Cuántas unidades tiene este lote o compra? (si es 1 sola, elige 1)`,
        chips:
          productType === 'unico'
            ? [
                { label: '1 unidad', value: '1' },
                { label: '6 unidades', value: '6' },
                { label: '12 (docena)', value: '12' }
              ]
            : [
                { label: '1 unidad', value: '1' },
                { label: '6 uds', value: '6' },
                { label: '12 uds', value: '12' },
                { label: '24 uds', value: '24' }
              ],
        placeholder: 'Ej: 1 o 12'
      }

    case 'costo_unico':
      return {
        text:
          cant > 1
            ? `¿Cuánto pagaste por cada unidad (ej: \`12\`) o por el lote completo de ${cant} uds (ej: \`lote 120\`)?`
            : `¿Cuánto te costó comprar o adquirir **${draft.nombreProyecto}** por unidad?`,
        chips: [],
        placeholder: `Ej: 15 o lote 120 (${symbol})`
      }

    case 'insumo': {
      const invChips = (materialesInventario || [])
        .filter((m) => m && m.nombre && Number(m.costoUnitario) > 0)
        .slice(0, 4)
        .map((m) => ({
          label: `+ ${m.nombre} (${symbol}${Number(m.costoUnitario).toFixed(2)})`,
          value: `${m.nombre} ${Number(m.costoUnitario).toFixed(2)}`
        }))

      const chips = [
        ...(itemsCount > 0 ? [{ label: 'Listo con insumos →', value: 'Listo', primary: true, icon: 'bi-check2' }] : []),
        ...invChips,
        ...(itemsCount === 0 ? [{ label: 'Sin insumos ($0)', value: 'Sin insumos' }] : [])
      ]

      const text =
        itemsCount === 0
          ? `Ahora agrega los ${productType === 'reposteria' ? 'ingredientes' : 'materiales'} para **${draft.nombreProyecto}**.\nEscribe nombre y costo (ej: \`Cinta 7.50 paquete 20 use 9\` o \`Caja 1.80\`), o toca uno de tu inventario:`
          : `Llevas **${itemsCount} ${itemsCount === 1 ? 'insumo' : 'insumos'}** cargados. Escribe otro para sumarlo o toca **Listo con insumos** para seguir:`

      return {
        text,
        chips,
        placeholder: 'Ej: Cinta satinada 7.50 paquete 20 use 9'
      }
    }

    case 'mano_obra':
      return {
        text: '¿Cuántas horas de trabajo te toma este lote y cuánto cobras por hora? (ej: `2h a 5` o toca `Sin mano de obra`)',
        chips: [
          { label: 'Sin mano de obra ($0)', value: '0' },
          { label: '1h a $4', value: '1h a 4' },
          { label: '2h a $5', value: '2h a 5' },
          { label: '3h a $6', value: '3h a 6' }
        ],
        placeholder: 'Ej: 2h a 5 o 0'
      }

    case 'extras':
      return {
        text: '¿Tienes algún gasto extra de empaque, bolsa, envío o etiqueta por cada unidad? (escribe `0` si no aplica)',
        chips: [
          { label: 'Sin extras ($0)', value: '0' },
          { label: `${symbol}0.50`, value: '0.50' },
          { label: `${symbol}1.00`, value: '1' },
          { label: `${symbol}2.00`, value: '2' }
        ],
        placeholder: `Ej: 0 o 0.50 (${symbol})`
      }

    case 'margen':
      return {
        text: 'Por último, ¿qué **margen de ganancia (%)** deseas aplicar sobre tu costo?',
        chips: [
          { label: '30% Básico', value: '30%' },
          { label: '40% Estándar', value: '40%' },
          { label: '50% Ideal', value: '50%', primary: true },
          { label: '100% (x2)', value: '100%' }
        ],
        placeholder: 'Ej: 50%'
      }

    case 'final': {
      const totals = calcularTotalesDraft(draft)
      return {
        text: `¡Cálculo terminado para **${draft.nombreProyecto}**! 🎉\nCosto unitario: **${symbol}${totals.costoTotalUnitario.toFixed(2)}** · PVP sugerido: **${symbol}${totals.pvpSugeridoUnitario.toFixed(2)}** · Ganancia del lote (${cant} uds): **+${symbol}${totals.gananciaTotalLote.toFixed(2)}**.\nYa puedes **enviar la cotización por WhatsApp** o **agregar el producto al Catálogo**.`,
        chips: [],
        placeholder: 'Toca cualquier respuesta anterior para editarla si deseas ajustar algo...'
      }
    }

    default:
      return { text: '', chips: [], placeholder: '' }
  }
}

export function extraerNumeros(texto = '') {
  const matches = String(texto || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/g)
  return matches ? matches.map((n) => parseFloat(n)).filter((n) => Number.isFinite(n)) : []
}

export function parseLocalStepReply(step, rawText, { draft = {} } = {}) {
  const text = String(rawText || '').trim()
  const lower = text.toLowerCase()

  if (!text) {
    return { valid: false, needsAi: false, feedback: 'Escribe una respuesta o elige una opción rápida.' }
  }

  switch (step) {
    case 'tipo': {
      if (/(unico|único|ropa|calzado|zapato|prenda|artefacto|reventa)/.test(lower)) {
        return { valid: true, parsedData: { productType: 'unico' } }
      }
      if (/(reposter|torta|pastel|cupcake|postre|comida|galleta|pan)/.test(lower)) {
        return { valid: true, parsedData: { productType: 'reposteria' } }
      }
      if (/(arreglo|regalo|flor|ramo|caja|bisuter|pulsera|collar|manualidad)/.test(lower)) {
        return { valid: true, parsedData: { productType: 'arreglo' } }
      }
      if (/(otro|personaliz|servicio|general)/.test(lower)) {
        return { valid: true, parsedData: { productType: 'personalizado' } }
      }
      return {
        valid: false,
        needsAi: text.split(/\s+/).length >= 2,
        feedback: 'Elige una categoría: Producto único, Repostería, Arreglo o Personalizado.'
      }
    }

    case 'nombre': {
      if (/^\d+([.,]\d+)?$/.test(text) || text.length < 2) {
        return {
          valid: false,
          needsAi: false,
          feedback: 'Escribe el nombre descriptivo del producto (ej: "Blusa Lino" o "Torta Chocolate").'
        }
      }
      return { valid: true, parsedData: { nombre: text.slice(0, 90) } }
    }

    case 'cantidad_lote': {
      if (/docena/i.test(lower)) {
        return { valid: true, parsedData: { cantidad: 12 } }
      }
      if (/media docena/i.test(lower)) {
        return { valid: true, parsedData: { cantidad: 6 } }
      }
      const nums = extraerNumeros(text)
      if (nums.length === 0) {
        return {
          valid: false,
          needsAi: text.split(/\s+/).length >= 2,
          feedback: 'Indica un número entero de unidades mayor o igual a 1 (ej: 1, 6, 12).'
        }
      }
      const cant = Math.round(nums[0])
      if (cant < 1 || cant > 100000) {
        return {
          valid: false,
          needsAi: false,
          feedback: 'La cantidad del lote debe ser mayor o igual a 1.'
        }
      }
      return { valid: true, parsedData: { cantidad: cant } }
    }

    case 'costo_unico': {
      const nums = extraerNumeros(text)
      if (nums.length === 0) {
        return {
          valid: false,
          needsAi: text.split(/\s+/).length >= 2,
          feedback: 'Escribe cuánto costó el producto o lote en números (ej: 15 o lote 120).'
        }
      }
      const costo = nums[0]
      if (costo < 0) {
        return { valid: false, needsAi: false, feedback: 'El costo no puede ser negativo.' }
      }
      const esLote = /(lote|total|mayor|docena|pack|todos|paquete)/i.test(lower)
      return { valid: true, parsedData: { costo, esLote } }
    }

    case 'insumo': {
      const itemsCount = Array.isArray(draft.items) ? draft.items.length : 0
      if (/^(listo|terminar|terminar insumos|fin|siguiente|continuar|pasar|no|no mas|no más|nada)$/i.test(lower)) {
        if (itemsCount === 0) {
          return {
            valid: false,
            needsAi: false,
            feedback: 'Agrega al menos 1 insumo primero o toca "Sin insumos ($0)" si no lleva materiales.'
          }
        }
        return { valid: true, parsedData: { action: 'finish_items' } }
      }
      if (/^(sin insumos|sin materiales|ninguno|cero)$/i.test(lower)) {
        return { valid: true, parsedData: { action: 'finish_items' } }
      }

      const nums = extraerNumeros(text)
      if (nums.length === 0) {
        return {
          valid: false,
          needsAi: true,
          feedback: 'Incluye el nombre y el costo del insumo (ej: "Cinta 7.50 paquete 20 use 9" o "Caja 1.80").'
        }
      }
      if (nums.some((n) => n < 0)) {
        return { valid: false, needsAi: false, feedback: 'Los precios y cantidades del insumo deben ser positivos.' }
      }

      // Limpiar nombre quitando números, conectores y moneda
      const cleanedName = text
        .replace(/\$?\d+(?:[.,]\d+)?/g, ' ')
        .replace(/\b(paquete|pack|rollo|bolsa|trae|de|uso|usé|use|por|lote|total|uds?|unidades?|metros?|gramos?|g|kg|a|el|la)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      const nombreItem = cleanedName.length >= 2 ? cleanedName.slice(0, 60) : `Insumo ${itemsCount + 1}`

      if (nums.length >= 3) {
        const [precioPaquete, unidadesPaquete, cantidadUso] = nums
        if (unidadesPaquete <= 0) {
          return { valid: false, needsAi: false, feedback: 'Lo que trae el paquete debe ser mayor a 0.' }
        }
        if (cantidadUso > unidadesPaquete) {
          return {
            valid: false,
            needsAi: false,
            feedback: `Ojo: indicaste que el paquete trae ${unidadesPaquete} pero usaste ${cantidadUso}. Revisa cuál es el total del paquete y cuánto usaste.`
          }
        }
        return {
          valid: true,
          parsedData: {
            action: 'add_item',
            item: {
              nombre: nombreItem,
              tipo: 'paquete',
              precioPaquete,
              unidadesPaquete,
              cantidadUso,
              costoFijoLote: 0,
              costoFijoUnidad: 0
            }
          }
        }
      }

      if (nums.length === 2 && /(paquete|rollo|bolsa|trae)/i.test(lower)) {
        return {
          valid: false,
          needsAi: true,
          feedback: `Me falta saber cuánto usaste de ese paquete de ${nums[1]} (ej: "${nombreItem} ${nums[0]} paquete ${nums[1]} use 1").`
        }
      }

      if (/(lote|total|horno|flete|envio|envío|gas|receta)/i.test(lower)) {
        return {
          valid: true,
          parsedData: {
            action: 'add_item',
            item: {
              nombre: nombreItem,
              tipo: 'lote',
              precioPaquete: 0,
              unidadesPaquete: 1,
              cantidadUso: 1,
              costoFijoLote: nums[0],
              costoFijoUnidad: 0
            }
          }
        }
      }

      return {
        valid: true,
        parsedData: {
          action: 'add_item',
          item: {
            nombre: nombreItem,
            tipo: 'unidad',
            precioPaquete: 0,
            unidadesPaquete: 1,
            cantidadUso: 1,
            costoFijoLote: 0,
            costoFijoUnidad: nums[0]
          }
        }
      }
    }

    case 'mano_obra': {
      if (/^(0|no|sin|sin mano de obra|ninguno|nada)$/i.test(lower)) {
        return { valid: true, parsedData: { horasTrabajo: 0, precioHora: 0 } }
      }
      const nums = extraerNumeros(text)
      if (nums.length === 0) {
        return {
          valid: false,
          needsAi: text.split(/\s+/).length >= 2,
          feedback: 'Escribe horas y tarifa por hora (ej: "2h a 5") o "0" si no cobras mano de obra.'
        }
      }
      if (nums.some((n) => n < 0)) {
        return { valid: false, needsAi: false, feedback: 'Las horas y tarifas deben ser mayores o iguales a 0.' }
      }
      if (nums.length >= 2) {
        return { valid: true, parsedData: { horasTrabajo: nums[0], precioHora: nums[1] } }
      }
      // Un solo número: si menciona "hora" o "h", asumir $4/h o pedir aclaración; si dice "$", tratar como monto total (1h)
      if (/(hora|\bh\b)/i.test(lower) && !/\$/.test(text)) {
        return {
          valid: false,
          needsAi: false,
          feedback: `¿Y cuánto cobras por cada hora? (ej: "${nums[0]}h a 5")`
        }
      }
      return { valid: true, parsedData: { horasTrabajo: 1, precioHora: nums[0] } }
    }

    case 'extras': {
      if (/^(0|no|sin|sin extras|sin empaque|ninguno|nada)$/i.test(lower)) {
        return { valid: true, parsedData: { costoEmpaqueEnvio: 0 } }
      }
      const nums = extraerNumeros(text)
      if (nums.length === 0) {
        return {
          valid: false,
          needsAi: text.split(/\s+/).length >= 2,
          feedback: 'Indica el gasto extra por unidad en número (ej: 0.50) o escribe 0.'
        }
      }
      if (nums[0] < 0) {
        return { valid: false, needsAi: false, feedback: 'El gasto extra no puede ser negativo.' }
      }
      return { valid: true, parsedData: { costoEmpaqueEnvio: nums[0] } }
    }

    case 'margen': {
      if (/duplicar|doble/i.test(lower)) {
        return { valid: true, parsedData: { margen: 100 } }
      }
      const nums = extraerNumeros(text)
      if (nums.length === 0) {
        return {
          valid: false,
          needsAi: text.split(/\s+/).length >= 2,
          feedback: 'Indica el porcentaje de margen (ej: 30%, 50%, 100%).'
        }
      }
      if (nums[0] < 0 || nums[0] > 500) {
        return {
          valid: false,
          needsAi: false,
          feedback: 'El margen debe estar entre 0% y 500%.'
        }
      }
      return { valid: true, parsedData: { margen: nums[0] } }
    }

    default:
      return { valid: false, needsAi: false, feedback: 'Este cálculo ya finalizó. Toca una burbuja para editar o inicia uno nuevo.' }
  }
}

export function crearDraftBase(productType = 'unico') {
  return {
    productType: productType || 'unico',
    nombreProyecto: '',
    cantidadProduccion: 1,
    margenGanancia: DEFAULT_MARGEN,
    horasTrabajo: 0,
    precioHora: 0,
    costoEmpaqueEnvio: 0,
    items: []
  }
}

export function aplicarTurnoAlDraft(draft, step, parsedData = {}, turnId = 1) {
  const next = {
    ...draft,
    items: Array.isArray(draft.items) ? draft.items.map((i) => ({ ...i })) : []
  }

  switch (step) {
    case 'tipo':
      next.productType = parsedData.productType || 'unico'
      break
    case 'nombre':
      next.nombreProyecto = String(parsedData.nombre || '').trim()
      break
    case 'cantidad_lote':
      next.cantidadProduccion = Math.max(1, Number(parsedData.cantidad) || 1)
      break
    case 'costo_unico': {
      const costo = Math.max(0, Number(parsedData.costo) || 0)
      const esLote = Boolean(parsedData.esLote)
      next.items = [
        {
          id: `unico_${turnId}`,
          nombre: next.nombreProyecto || 'Costo base del producto',
          tipo: esLote ? 'lote' : 'unidad',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: esLote ? costo : 0,
          costoFijoUnidad: esLote ? 0 : costo
        }
      ]
      break
    }
    case 'insumo':
      if (parsedData.action === 'add_item' && parsedData.item) {
        next.items.push({
          id: `item_${turnId}`,
          ...parsedData.item
        })
      }
      break
    case 'mano_obra':
      next.horasTrabajo = Math.max(0, Number(parsedData.horasTrabajo) || 0)
      next.precioHora = Math.max(0, Number(parsedData.precioHora) || 0)
      break
    case 'extras':
      next.costoEmpaqueEnvio = Math.max(0, Number(parsedData.costoEmpaqueEnvio) || 0)
      break
    case 'margen':
      next.margenGanancia = Math.max(0, Number(parsedData.margen ?? DEFAULT_MARGEN))
      break
  }

  return next
}

export function reconstruirChatDesdeTurnos(
  turnos = [],
  { symbol = '$', materialesInventario = [], initialProductType = '' } = {}
) {
  let productType = initialProductType || 'unico'
  const turnoTipo = (turnos || []).find((t) => t.step === 'tipo' && t.parsedData?.productType)
  if (turnoTipo) {
    productType = turnoTipo.parsedData.productType
  }

  const sequence = getStepSequence(productType)
  let stepIdx = initialProductType && turnos.length === 0 ? 1 : 0
  let draft = crearDraftBase(productType)
  const messages = []

  // Mensaje inicial de Wanter
  const initialStep = sequence[stepIdx] || 'tipo'
  const initialPrompt = getPromptForStep(initialStep, {
    productType,
    draft,
    symbol,
    materialesInventario
  })
  messages.push({
    id: 'bot_init',
    role: 'assistant',
    step: initialStep,
    text: initialPrompt.text
  })

  for (let i = 0; i < turnos.length; i++) {
    const turn = turnos[i]
    const currentStep = sequence[stepIdx] || turn.step || 'final'

    messages.push({
      id: `user_${turn.id || i}`,
      role: 'user',
      step: currentStep,
      turnIndex: i,
      text: turn.rawText
    })

    draft = aplicarTurnoAlDraft(draft, currentStep, turn.parsedData || {}, turn.id || i + 1)

    if (currentStep === 'tipo') {
      productType = draft.productType
    }

    const activeSeq = getStepSequence(productType)
    if (currentStep === 'insumo') {
      if (turn.parsedData?.action === 'finish_items') {
        stepIdx = Math.min(stepIdx + 1, activeSeq.length - 1)
      }
      // Si agregó item, permanece en 'insumo' para permitir agregar más o finalizar
    } else {
      stepIdx = Math.min(stepIdx + 1, activeSeq.length - 1)
    }

    const nextStep = activeSeq[stepIdx] || 'final'
    const nextPrompt = getPromptForStep(nextStep, {
      productType,
      draft,
      symbol,
      materialesInventario
    })
    messages.push({
      id: `bot_${turn.id || i}_${nextStep}`,
      role: 'assistant',
      step: nextStep,
      text: nextPrompt.text
    })
  }

  const finalSeq = getStepSequence(productType)
  const currentStep = finalSeq[stepIdx] || 'final'
  const isComplete = currentStep === 'final'
  const activePrompt = getPromptForStep(currentStep, {
    productType,
    draft,
    symbol,
    materialesInventario
  })
  const totals = calcularTotalesDraft(draft)

  return {
    productType,
    draft,
    totals,
    currentStep,
    isComplete,
    messages,
    chips: activePrompt.chips,
    placeholder: activePrompt.placeholder
  }
}
