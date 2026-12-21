/**
 * Tabla unificada de conversión de unidades para ingredientes de receta (masa, volumen, unidad)
 * y materiales de empaque (longitud, unidad).
 */

export const UNIT_DEFINITIONS = {
  // Masa / Peso -> base: gramos (g)
  mg: { family: 'masa', factor: 0.001, label: 'mg' },
  miligramo: { family: 'masa', factor: 0.001, label: 'mg' },
  miligramos: { family: 'masa', factor: 0.001, label: 'mg' },
  g: { family: 'masa', factor: 1, label: 'g' },
  gm: { family: 'masa', factor: 1, label: 'gm' },
  gr: { family: 'masa', factor: 1, label: 'gr' },
  gramo: { family: 'masa', factor: 1, label: 'g' },
  gramos: { family: 'masa', factor: 1, label: 'g' },
  kg: { family: 'masa', factor: 1000, label: 'kg' },
  kilo: { family: 'masa', factor: 1000, label: 'kg' },
  kilos: { family: 'masa', factor: 1000, label: 'kg' },
  kilogramo: { family: 'masa', factor: 1000, label: 'kg' },
  kilogramos: { family: 'masa', factor: 1000, label: 'kg' },
  lb: { family: 'masa', factor: 453.59237, label: 'lb' },
  lbs: { family: 'masa', factor: 453.59237, label: 'lb' },
  libra: { family: 'masa', factor: 453.59237, label: 'lb' },
  libras: { family: 'masa', factor: 453.59237, label: 'lb' },

  // Volumen -> base: mililitros (ml)
  ml: { family: 'volumen', factor: 1, label: 'ml' },
  cc: { family: 'volumen', factor: 1, label: 'ml' },
  mililitro: { family: 'volumen', factor: 1, label: 'ml' },
  mililitros: { family: 'volumen', factor: 1, label: 'ml' },
  l: { family: 'volumen', factor: 1000, label: 'L' },
  lt: { family: 'volumen', factor: 1000, label: 'L' },
  lts: { family: 'volumen', factor: 1000, label: 'L' },
  litro: { family: 'volumen', factor: 1000, label: 'L' },
  litros: { family: 'volumen', factor: 1000, label: 'L' },
  gal: { family: 'volumen', factor: 3785.411784, label: 'gal' },
  galon: { family: 'volumen', factor: 3785.411784, label: 'gal' },
  galón: { family: 'volumen', factor: 3785.411784, label: 'gal' },
  galones: { family: 'volumen', factor: 3785.411784, label: 'gal' },

  // Longitud -> base: milímetros (mm)
  mm: { family: 'longitud', factor: 1, label: 'mm' },
  milimetro: { family: 'longitud', factor: 1, label: 'mm' },
  milímetro: { family: 'longitud', factor: 1, label: 'mm' },
  milimetros: { family: 'longitud', factor: 1, label: 'mm' },
  milímetros: { family: 'longitud', factor: 1, label: 'mm' },
  cm: { family: 'longitud', factor: 10, label: 'cm' },
  centimetro: { family: 'longitud', factor: 10, label: 'cm' },
  centímetro: { family: 'longitud', factor: 10, label: 'cm' },
  centimetros: { family: 'longitud', factor: 10, label: 'cm' },
  centímetros: { family: 'longitud', factor: 10, label: 'cm' },
  m: { family: 'longitud', factor: 1000, label: 'm' },
  mt: { family: 'longitud', factor: 1000, label: 'm' },
  mts: { family: 'longitud', factor: 1000, label: 'm' },
  metro: { family: 'longitud', factor: 1000, label: 'm' },
  metros: { family: 'longitud', factor: 1000, label: 'm' },
  km: { family: 'longitud', factor: 1000000, label: 'km' },
  kilometro: { family: 'longitud', factor: 1000000, label: 'km' },
  kilómetro: { family: 'longitud', factor: 1000000, label: 'km' },
  kilometros: { family: 'longitud', factor: 1000000, label: 'km' },
  kilómetros: { family: 'longitud', factor: 1000000, label: 'km' },

  // Conteo simple
  u: { family: 'unidad', factor: 1, label: 'und' },
  ud: { family: 'unidad', factor: 1, label: 'und' },
  uds: { family: 'unidad', factor: 1, label: 'und' },
  und: { family: 'unidad', factor: 1, label: 'und' },
  unid: { family: 'unidad', factor: 1, label: 'und' },
  unidad: { family: 'unidad', factor: 1, label: 'und' },
  unidades: { family: 'unidad', factor: 1, label: 'und' },
  pza: { family: 'unidad', factor: 1, label: 'pza' },
  pieza: { family: 'unidad', factor: 1, label: 'pza' },
  piezas: { family: 'unidad', factor: 1, label: 'pza' },
  caja: { family: 'unidad', factor: 1, label: 'und' },
  cajas: { family: 'unidad', factor: 1, label: 'und' },
  bolsa: { family: 'unidad', factor: 1, label: 'und' },
  bolsas: { family: 'unidad', factor: 1, label: 'und' },
  huevo: { family: 'unidad', factor: 1, label: 'und' },
  huevos: { family: 'unidad', factor: 1, label: 'und' }
}

export const RECETA_UNIT_OPTIONS = [
  { value: 'kg', label: 'kg' },
  { value: 'gm', label: 'gm' },
  { value: 'mg', label: 'mg' },
  { value: 'lb', label: 'lb' },
  { value: 'l', label: 'L' },
  { value: 'ml', label: 'ml' },
  { value: 'gal', label: 'gal' },
  { value: 'und', label: 'und' }
]

export const EMPAQUE_UNIT_OPTIONS = [
  { value: 'm', label: 'm' },
  { value: 'cm', label: 'cm' },
  { value: 'mm', label: 'mm' },
  { value: 'km', label: 'km' },
  { value: 'und', label: 'und' }
]

const FAMILY_LABELS = {
  masa: 'peso (mg, g, kg, lb)',
  volumen: 'volumen (ml, L, gal)',
  longitud: 'longitud (mm, cm, m, km)',
  unidad: 'unidades'
}

export function getUnitInfo(rawUnit = '') {
  const key = String(rawUnit || '')
    .trim()
    .toLowerCase()
    .replace(/\.$/, '')
  if (!key) return null
  return UNIT_DEFINITIONS[key] || null
}

/**
 * Extrae todos los números junto a su unidad opcional en orden de aparición.
 */
export function extractNumbersWithUnits(texto = '') {
  const normalized = String(texto || '').replace(/,/g, '.')
  const regex = /(-?\d+(?:\.\d+)?)\s*([a-záéíóúñ]+)?/gi
  const tokens = []
  let match

  while ((match = regex.exec(normalized)) !== null) {
    const value = parseFloat(match[1])
    if (!Number.isFinite(value)) continue
    const unitRaw = match[2] || ''
    const unitInfo = getUnitInfo(unitRaw)
    tokens.push({
      value,
      unitRaw: unitInfo ? unitRaw.toLowerCase() : '',
      unitInfo
    })
  }
  return tokens
}

/**
 * Convierte paquete y cantidad usada a la misma unidad base y valida compatibilidad.
 */
export function resolvePackageAndUsageUnits({
  packValue,
  packUnit = '',
  useValue,
  useUnit = ''
}) {
  const pVal = Number(packValue)
  const uVal = Number(useValue)

  if (!Number.isFinite(pVal) || pVal <= 0) {
    return { valid: false, feedback: 'Lo que trae el paquete debe ser mayor a 0.' }
  }
  if (!Number.isFinite(uVal) || uVal <= 0) {
    return { valid: false, feedback: 'La cantidad utilizada debe ser mayor a 0.' }
  }

  const pInfo = getUnitInfo(packUnit)
  const uInfo = getUnitInfo(useUnit)

  if (pInfo && uInfo) {
    if (pInfo.family !== uInfo.family) {
      return {
        valid: false,
        feedback: `Unidades incompatibles: el paquete está en ${FAMILY_LABELS[pInfo.family]} (${pInfo.label}) y el uso en ${FAMILY_LABELS[uInfo.family]} (${uInfo.label}).`
      }
    }
    const packBase = pVal * pInfo.factor
    const useBase = uVal * uInfo.factor
    if (useBase > packBase + 1e-6) {
      return {
        valid: false,
        feedback: `Ojo: indicaste que el paquete trae ${pVal}${pInfo.label} pero usaste ${uVal}${uInfo.label}. Revisa las cantidades.`
      }
    }
    return {
      valid: true,
      family: pInfo.family,
      packDisplay: `${pVal}${pInfo.label}`,
      useDisplay: `${uVal}${uInfo.label}`,
      packBase,
      useBase
    }
  }

  // Si solo uno tiene unidad o ninguno tiene unidad
  if (uVal > pVal) {
    return {
      valid: false,
      feedback: `Ojo: indicaste que el paquete trae ${pVal}${pInfo ? pInfo.label : ''} pero usaste ${uVal}${uInfo ? uInfo.label : ''}. Revisa cuál es el total del paquete y cuánto usaste.`
    }
  }

  const fallbackLabel = (pInfo || uInfo)?.label || ''
  return {
    valid: true,
    family: (pInfo || uInfo)?.family || 'unidad',
    packDisplay: `${pVal}${fallbackLabel}`,
    useDisplay: `${uVal}${fallbackLabel}`,
    packBase: pVal,
    useBase: uVal
  }
}

export function getUnitTokensPatternRegex() {
  const keys = Object.keys(UNIT_DEFINITIONS)
    .sort((a, b) => b.length - a.length)
    .join('|')
  return new RegExp(`\\b(${keys})\\b`, 'gi')
}
