import {
  extractNumbersWithUnits,
  resolvePackageAndUsageUnits,
  getUnitTokensPatternRegex
} from './calculadoraUnits'

/**
 * Motor conversacional determinístico para la Calculadora de Costos tipo Chat.
 * Permite avanzar por pasos adaptados al rubro/tipo de producto, auditar respuestas
 * localmente (con conversión de unidades de peso, volumen y longitud) y reconstruir
 * todo el chat al editar cualquier burbuja anterior.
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
    titulo: 'Repostería y pastelería',
    corto: 'Repostería',
    icono: 'bi-cake2-fill',
    ejemploNombre: 'Torta de Pan / Tres Leches / Caja 6 Cupcakes'
  },
  {
    id: 'cocina',
    titulo: 'Cocina y gastronomía',
    corto: 'Cocina',
    icono: 'bi-fire',
    ejemploNombre: 'Almuerzo Ejecutivo / Lasaña / Hamburguesa'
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

export function isFoodCategory(productType = '') {
  return productType === 'reposteria' || productType === 'cocina'
}

export function getTipoProductoMeta(typeId) {
  return PRODUCT_TYPES.find((t) => t.id === typeId) || PRODUCT_TYPES[0]
}

export function detectarTipoDesdeNiche(nicheId = '') {
  const id = String(nicheId || '').toLowerCase()
  if (id === 'ropa') return 'unico'
  if (id === 'reposteria') return 'reposteria'
  if (id === 'cocina' || id === 'alimentos') return 'cocina'
  if (id === 'regalos' || id === 'bisuteria') return 'arreglo'
  return ''
}

export function getStepSequence(productType = 'unico') {
  if (productType === 'unico') {
    return ['tipo', 'nombre', 'cantidad_lote', 'costo_unico', 'extras', 'margen', 'final']
  }
  if (isFoodCategory(productType)) {
    return ['tipo', 'nombre', 'cantidad_lote', 'receta', 'empaque', 'mano_obra', 'extras', 'margen', 'final']
  }
  return ['tipo', 'nombre', 'cantidad_lote', 'insumo', 'mano_obra', 'extras', 'margen', 'final']
}

export function calcularTotalesDraft(draft = {}) {
  const cantProd = Math.max(1, parseFloat(draft.cantidadProduccion) || 1)
  const items = Array.isArray(draft.items) ? draft.items : []

  const calcularCostoUnitarioItem = (item) => {
    if (!item) return 0
    if (item.tipo === 'unidad') {
      const costo = parseFloat(item.costoFijoUnidad) || 0
      return item.alcance === 'lote' ? costo / cantProd : costo
    }
    if (item.tipo === 'lote') {
      const totalLote = parseFloat(item.costoFijoLote) || 0
      return totalLote / cantProd
    }
    const precio = parseFloat(item.precioPaquete) || 0
    const uds = parseFloat(item.unidadesPaquete) || 0
    const uso = parseFloat(item.cantidadUso) || 0
    if (uds <= 0) return 0
    const costoUso = (precio / uds) * uso
    return item.alcance === 'lote' ? costoUso / cantProd : costoUso
  }

  const calcularInversionItem = (item) => {
    if (!item) return 0
    if (item.tipo === 'unidad') {
      const costo = parseFloat(item.costoFijoUnidad) || 0
      return item.alcance === 'lote' ? costo : costo * cantProd
    }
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
  const items = Array.isArray(draft.items) ? draft.items : []
  const itemsCount = items.length
  const recetaCount = items.filter((i) => i.etapa === 'receta').length
  const empaqueCount = items.filter((i) => i.etapa === 'empaque').length

  const invChips = (materialesInventario || [])
    .filter((m) => m && m.nombre && Number(m.costoUnitario) > 0)
    .slice(0, 4)
    .map((m) => ({
      label: `+ ${m.nombre} (${symbol}${Number(m.costoUnitario).toFixed(2)})`,
      value: `${m.nombre} ${Number(m.costoUnitario).toFixed(2)}`
    }))

  switch (step) {
    case 'tipo':
      return {
        text: '¡Hola! Soy Wanter 👋 ¿Qué tipo de producto vamos a calcular?',
        chips: PRODUCT_TYPES.map((t) => ({
          label: t.corto,
          value: t.id,
          icon: t.icono
        })),
        placeholder: 'Ej: Producto único, Repostería, Cocina, Arreglo...'
      }

    case 'nombre':
      return {
        text: `Perfecto (${meta.corto}). ¿Cómo se llama el producto o plato que estás calculando?`,
        chips: [],
        placeholder: `Ej: ${meta.ejemploNombre}`
      }

    case 'cantidad_lote':
      return {
        text: isFoodCategory(productType)
          ? `Anotado: **${draft.nombreProyecto}**. ¿Cuántas porciones, unidades o cajas rinde esta receta?`
          : `Anotado: **${draft.nombreProyecto}**. ¿Cuántas unidades tiene este lote o compra? (si es 1 sola, elige 1)`,
        chips:
          productType === 'unico'
            ? [
                { label: '1 unidad', value: '1' },
                { label: '6 unidades', value: '6' },
                { label: '12 (docena)', value: '12' }
              ]
            : [
                { label: '1 porción', value: '1' },
                { label: '5 porciones', value: '5' },
                { label: '8 porciones', value: '8' },
                { label: '12 uds', value: '12' }
              ],
        placeholder: 'Ej: 5 o 12'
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

    case 'receta': {
      const ejemplo = productType === 'cocina' ? 'Pollo 4.50 paquete 1kg use 600gm' : 'Harina 1.50 paquete 1kg use 234gm'
      const chips = [
        ...(recetaCount > 0 ? [{ label: 'Listo con receta →', value: 'Listo', primary: true, icon: 'bi-check2' }] : []),
        ...invChips,
        ...(recetaCount === 0 ? [{ label: 'Sin receta ($0)', value: 'Sin insumos' }] : [])
      ]

      const text =
        recetaCount === 0
          ? `Ahora agrega los **ingredientes de la receta** para **${draft.nombreProyecto}**.\nCompleta los campos guiados abajo o escríbelo así: \`${ejemplo}\` (acepta \`mg, gm, kg, lb\` y \`ml, l, gal\`).`
          : `Llevas **${recetaCount} ${recetaCount === 1 ? 'ingrediente' : 'ingredientes'}** en la receta. Agrega otro o toca **Listo con receta →**:`

      return {
        text,
        chips,
        placeholder: `Ej: ${ejemplo}`
      }
    }

    case 'empaque': {
      const chips = [
        ...(empaqueCount > 0 ? [{ label: 'Listo con empaque →', value: 'Listo', primary: true, icon: 'bi-check2' }] : []),
        ...invChips,
        ...(empaqueCount === 0 ? [{ label: 'Sin empaque ($0)', value: 'Sin empaque' }] : [])
      ]

      const text =
        empaqueCount === 0
          ? `Ahora agrega los **materiales del empaque** para **${draft.nombreProyecto}**.\nCompleta los campos guiados abajo o escríbelo así: \`Lazo 5 paquete 20m use 15mm\` o \`Caja 1.80\` (acepta \`mm, cm, m, km\`).`
          : `Llevas **${empaqueCount} ${empaqueCount === 1 ? 'material' : 'materiales'}** de empaque. Agrega otro o toca **Listo con empaque →**:`

      return {
        text,
        chips,
        placeholder: 'Ej: Lazo 5 paquete 20m use 15mm'
      }
    }

    case 'insumo': {
      const chips = [
        ...(itemsCount > 0 ? [{ label: 'Listo con insumos →', value: 'Listo', primary: true, icon: 'bi-check2' }] : []),
        ...invChips,
        ...(itemsCount === 0 ? [{ label: 'Sin insumos ($0)', value: 'Sin insumos' }] : [])
      ]

      const text =
        itemsCount === 0
          ? `Ahora agrega los **materiales e insumos** para **${draft.nombreProyecto}**.\nCompleta los campos guiados abajo o escribe nombre y costo (ej: \`Lazo 5 paquete 20m use 15mm\` o \`Caja 1.80\`):`
          : `Llevas **${itemsCount} ${itemsCount === 1 ? 'insumo' : 'insumos'}** cargados. Agrega otro o toca **Listo con insumos →**:`

      return {
        text,
        chips,
        placeholder: 'Ej: Lazo 5 paquete 20m use 15mm'
      }
    }

    case 'mano_obra':
      return {
        text: '¿Cuántas horas de trabajo te toma esta preparación/lote y cuánto cobras por hora? (ej: `2h a 5` o toca `Sin mano de obra`)',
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
        text: '¿Tienes algún gasto extra (gas, luz, delivery, comisión) por cada unidad? (escribe `0` si no aplica)',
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
  const matches = String(texto || '').replace(/(\d),(\d)/g, '$1.$2').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/g)
  return matches ? matches.map((n) => parseFloat(n)).filter((n) => Number.isFinite(n)) : []
}

function parseExtrasReply(rawText = '', draft = {}) {
  const text = String(rawText || '').trim()
  const lower = text.toLowerCase()
  if (/^(0|no|sin|sin extras|sin empaque|ninguno|nada)$/i.test(lower)) {
    return { valid: true, parsedData: { costoEmpaqueEnvio: 0, extrasDetalle: '' } }
  }

  const normalized = text.replace(/(\d),(\d)/g, '$1.$2')
  const segments = normalized
    .split(/\s+(?:y|e|mas|más)\s+|[+;\n,]+/i)
    .map((s) => s.trim())
    .filter(Boolean)

  const cantProd = Math.max(1, Number(draft?.cantidadProduccion) || 1)
  let totalUnitario = 0
  const partes = []
  let foundAnyNumber = false

  for (const seg of segments) {
    const segNums = extraerNumeros(seg)
    if (segNums.length === 0) continue
    foundAnyNumber = true
    if (segNums.some((n) => n < 0)) {
      return { valid: false, needsAi: false, feedback: 'El gasto extra no puede ser negativo.' }
    }
    const segSum = segNums.reduce((acc, n) => acc + n, 0)
    const isLoteTotal =
      /(\blote\b|\ben\s+total\b|\btotal\s+(?:del|de)\b|\btodo\s+el\s+pedido\b)/i.test(seg) &&
      !/(?:c\/u|cada\s+un[ao]?|por\s+unidad|unitari[oa])/i.test(seg)

    const unitPart = isLoteTotal && cantProd > 1 ? segSum / cantProd : segSum
    totalUnitario += unitPart
    partes.push(isLoteTotal && cantProd > 1 ? `${segSum.toFixed(2)}÷${cantProd}` : segSum.toFixed(2))
  }

  if (!foundAnyNumber) {
    return {
      valid: false,
      needsAi: text.split(/\s+/).length >= 2,
      feedback: 'Indica el gasto extra por unidad en número (ej: 0.50 o 2.5 envío + 0.5 empaque) o escribe 0.'
    }
  }

  return {
    valid: true,
    parsedData: {
      costoEmpaqueEnvio: Number(totalUnitario.toFixed(4)),
      extrasDetalle: partes.length > 1 ? partes.join(' + ') : ''
    }
  }
}

function generarAcuseAuditado(step, parsedData = {}, draft = {}, symbol = '$') {
  const cant = Math.max(1, Number(draft?.cantidadProduccion) || 1)

  switch (step) {
    case 'costo_unico': {
      const costo = Math.max(0, Number(parsedData.costo) || 0)
      const unit = parsedData.esLote && cant > 1 ? costo / cant : costo
      return `✓ Auditado costo base: **${symbol}${unit.toFixed(2)}/ud**`
    }
    case 'receta':
    case 'empaque':
    case 'insumo': {
      if (parsedData.action !== 'add_item' || !parsedData.item) return ''
      const item = parsedData.item
      const totalUso =
        item.tipo === 'paquete' && Number(item.unidadesPaquete) > 0
          ? ((Number(item.precioPaquete) || 0) / Number(item.unidadesPaquete)) * (Number(item.cantidadUso) || 0)
          : item.tipo === 'lote'
            ? Number(item.costoFijoLote) || 0
            : Number(item.costoFijoUnidad) || 0
      const unit = item.alcance === 'lote' && cant > 1 ? totalUso / cant : totalUso
      const detalle = item.alcance === 'lote' && cant > 1 ? ` (${symbol}${totalUso.toFixed(2)} ÷ ${cant})` : ''
      return `✓ Auditado **${item.nombre}**: **${symbol}${unit.toFixed(2)}/ud**${detalle}`
    }
    case 'mano_obra': {
      const h = Number(parsedData.horasTrabajo) || 0
      const p = Number(parsedData.precioHora) || 0
      if (h <= 0 || p <= 0) return '✓ Mano de obra: **$0.00/ud**'
      const total = h * p
      return `✓ Auditado mano de obra: ${h}h × ${symbol}${p.toFixed(2)} = **${symbol}${(total / cant).toFixed(2)}/ud**`
    }
    case 'extras': {
      const extra = Math.max(0, Number(parsedData.costoEmpaqueEnvio) || 0)
      if (extra <= 0) return '✓ Extras auditados: **$0.00/ud**'
      const detalle = parsedData.extrasDetalle ? ` (${parsedData.extrasDetalle})` : ''
      return `✓ Extras auditados: **+${symbol}${extra.toFixed(2)}/ud**${detalle}`
    }
    default:
      return ''
  }
}

function cleanItemName(rawText = '', fallback = 'Insumo') {
  const unitRegex = getUnitTokensPatternRegex()
  const cleaned = String(rawText || '')
    .replace(/\[alcance:(lote|unidad)\]/gi, ' ')
    .replace(/\$?\d+(?:[.,]\d+)?/g, ' ')
    .replace(unitRegex, ' ')
    .replace(/\b(paquete|pack|rollo|bolsa|trae|de|uso|usé|use|utilizada|utilice|utilicé|por|lote|total|a|el|la|en)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.length >= 2 ? cleaned.slice(0, 60) : fallback
}

function parseItemStepReply(step, rawText, { draft = {} } = {}) {
  const text = String(rawText || '').trim()
  const lower = text.toLowerCase()
  const items = Array.isArray(draft.items) ? draft.items : []
  const etapaItemsCount = items.filter((i) => i.etapa === step || (!i.etapa && step === 'insumo')).length

  if (/^(listo|terminar|terminar insumos|terminar receta|terminar empaque|fin|siguiente|continuar|pasar|no|no mas|no más|nada)$/i.test(lower)) {
    if (etapaItemsCount === 0) {
      const label = step === 'receta' ? 'ingrediente' : step === 'empaque' ? 'material de empaque' : 'insumo'
      const skipChip = step === 'empaque' ? 'Sin empaque ($0)' : step === 'receta' ? 'Sin receta ($0)' : 'Sin insumos ($0)'
      return {
        valid: false,
        needsAi: false,
        feedback: `Agrega al menos 1 ${label} primero o toca "${skipChip}".`
      }
    }
    return { valid: true, parsedData: { action: 'finish_items' } }
  }

  if (/^(sin insumos|sin materiales|sin receta|sin empaque|ninguno|cero)$/i.test(lower)) {
    return { valid: true, parsedData: { action: 'finish_items' } }
  }

  const alcanceExplicit = /\[alcance:lote\]/i.test(text)
    ? 'lote'
    : /\[alcance:unidad\]/i.test(text)
      ? 'unidad'
      : null
  const textCleanTags = text.replace(/\[alcance:(lote|unidad)\]/gi, '').trim()

  const tokens = extractNumbersWithUnits(textCleanTags)
  if (tokens.length === 0) {
    const ejemplo =
      step === 'receta'
        ? '"Harina 1.50 paquete 1kg use 234gm"'
        : '"Lazo 5 paquete 20m use 15mm" o "Caja 1.80"'
    return {
      valid: false,
      needsAi: true,
      feedback: `Incluye el nombre y el costo (ej: ${ejemplo}).`
    }
  }
  if (tokens.some((t) => t.value < 0)) {
    return { valid: false, needsAi: false, feedback: 'Los precios y cantidades deben ser positivos.' }
  }

  const fallbackName =
    step === 'receta'
      ? `Ingrediente ${etapaItemsCount + 1}`
      : step === 'empaque'
        ? `Empaque ${etapaItemsCount + 1}`
        : `Insumo ${etapaItemsCount + 1}`
  const nombreItem = cleanItemName(textCleanTags, fallbackName)

  const alcanceDefault = step === 'receta' ? 'lote' : 'unidad'
  const alcanceFinal = alcanceExplicit || (/\b(receta|para todo el lote)\b/i.test(lower) ? 'lote' : alcanceDefault)

  if (tokens.length >= 3) {
    const [precioTok, packTok, useTok] = tokens
    const conversion = resolvePackageAndUsageUnits({
      packValue: packTok.value,
      packUnit: packTok.unitRaw,
      useValue: useTok.value,
      useUnit: useTok.unitRaw
    })
    if (!conversion.valid) {
      return { valid: false, needsAi: false, feedback: conversion.feedback }
    }

    return {
      valid: true,
      parsedData: {
        action: 'add_item',
        item: {
          nombre: nombreItem,
          etapa: step,
          alcance: alcanceFinal,
          tipo: 'paquete',
          precioPaquete: precioTok.value,
          unidadesPaquete: conversion.packBase,
          cantidadUso: conversion.useBase,
          unidadPaquete: conversion.packDisplay,
          unidadUso: conversion.useDisplay,
          familiaUnidad: conversion.family,
          costoFijoLote: 0,
          costoFijoUnidad: 0
        }
      }
    }
  }

  if (tokens.length === 2 && /(paquete|rollo|bolsa|trae)/i.test(lower)) {
    return {
      valid: false,
      needsAi: true,
      feedback: `Me falta saber cuánto usaste de ese paquete de ${tokens[1].value}${tokens[1].unitRaw} (ej: "${nombreItem} ${tokens[0].value} paquete ${tokens[1].value}${tokens[1].unitRaw} use 1${tokens[1].unitRaw}").`
    }
  }

  if (/(lote|total|horno|flete|envio|envío|gas|receta)/i.test(lower)) {
    return {
      valid: true,
      parsedData: {
        action: 'add_item',
        item: {
          nombre: nombreItem,
          etapa: step,
          alcance: 'lote',
          tipo: 'lote',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: tokens[0].value,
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
        etapa: step,
        alcance: alcanceFinal,
        tipo: 'unidad',
        precioPaquete: 0,
        unidadesPaquete: 1,
        cantidadUso: 1,
        costoFijoLote: 0,
        costoFijoUnidad: tokens[0].value
      }
    }
  }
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
      if (/(cocin|almuerz|cena|plato|hamburguesa|pizza|lasaña|lasana|pollo|carne|pasta|arroz|sopa|menu|menú|comida)/.test(lower)) {
        return { valid: true, parsedData: { productType: 'cocina' } }
      }
      if (/(reposter|pastel|torta|cupcake|postre|galleta|pan|brownie|dulce)/.test(lower)) {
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
        feedback: 'Elige una categoría: Producto único, Repostería, Cocina, Arreglo o Personalizado.'
      }
    }

    case 'nombre': {
      if (/^\d+([.,]\d+)?$/.test(text) || text.length < 2) {
        return {
          valid: false,
          needsAi: false,
          feedback: 'Escribe el nombre descriptivo del producto (ej: "Torta de Pan" o "Blusa Lino").'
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
          feedback: 'Indica un número entero de porciones o unidades mayor o igual a 1 (ej: 5, 12).'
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

    case 'receta':
    case 'empaque':
    case 'insumo':
      return parseItemStepReply(step, text, { draft })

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
      if (/(hora|\bh\b)/i.test(lower) && !/\$/.test(text)) {
        return {
          valid: false,
          needsAi: false,
          feedback: `¿Y cuánto cobras por cada hora? (ej: "${nums[0]}h a 5")`
        }
      }
      return { valid: true, parsedData: { horasTrabajo: 1, precioHora: nums[0] } }
    }

    case 'extras':
      return parseExtrasReply(text, draft)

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
        return { valid: false, needsAi: false, feedback: 'El margen debe estar entre 0% y 500%.' }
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
          alcance: esLote ? 'lote' : 'unidad',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: esLote ? costo : 0,
          costoFijoUnidad: esLote ? 0 : costo
        }
      ]
      break
    }
    case 'receta':
    case 'empaque':
    case 'insumo':
      if (parsedData.action === 'add_item' && parsedData.item) {
        next.items.push({
          id: `item_${turnId}`,
          etapa: parsedData.item.etapa || step,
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
      text: String(turn.rawText || '').replace(/\s*\[alcance:(lote|unidad)\]/gi, '').trim()
    })

    draft = aplicarTurnoAlDraft(draft, currentStep, turn.parsedData || {}, turn.id || i + 1)

    if (currentStep === 'tipo') {
      productType = draft.productType
    }

    const activeSeq = getStepSequence(productType)
    if (currentStep === 'receta' || currentStep === 'empaque' || currentStep === 'insumo') {
      if (turn.parsedData?.action === 'finish_items') {
        stepIdx = Math.min(stepIdx + 1, activeSeq.length - 1)
      }
    } else {
      stepIdx = Math.min(stepIdx + 1, activeSeq.length - 1)
    }

    const nextStep = activeSeq[stepIdx] || 'final'
    const acuse = generarAcuseAuditado(currentStep, turn.parsedData || {}, draft, symbol)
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
      text: acuse ? `${acuse}\n${nextPrompt.text}` : nextPrompt.text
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
