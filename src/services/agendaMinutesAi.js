import { supabase, isSupabaseConfigured } from '../config/supabase'
import { resolveCopilotEndpoint } from './copilotApi'

const AI_TIMEOUT_MS = 20000

const DIAS_MAP = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miercoles: 3,
  miércoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
  sábado: 6
}

function toIsoDate(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function detectarFechaYHora(texto = '', hoyIso = new Date().toISOString().slice(0, 10)) {
  const lower = texto.toLowerCase()
  let fechaSugerida = ''
  let horaSugerida = ''

  const isoMatch = texto.match(/\b(20\d{2}-\d{2}-\d{2})\b/)
  if (isoMatch) {
    fechaSugerida = isoMatch[1]
  } else if (/\bhoy\b/.test(lower)) {
    fechaSugerida = hoyIso
  } else if (/\bmañana\b/.test(lower)) {
    const dt = new Date(`${hoyIso}T00:00:00`)
    dt.setDate(dt.getDate() + 1)
    fechaSugerida = toIsoDate(dt)
  } else {
    for (const [diaNombre, targetDay] of Object.entries(DIAS_MAP)) {
      if (lower.includes(diaNombre)) {
        const dt = new Date(`${hoyIso}T00:00:00`)
        const current = dt.getDay()
        let delta = (targetDay - current + 7) % 7
        if (delta === 0) delta = 7
        dt.setDate(dt.getDate() + delta)
        fechaSugerida = toIsoDate(dt)
        break
      }
    }
  }

  const hora24Match = texto.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
  if (hora24Match) {
    horaSugerida = `${hora24Match[1].padStart(2, '0')}:${hora24Match[2]}`
  } else {
    const amPmMatch = lower.match(/\b(\d{1,2})\s*(am|pm)\b/)
    if (amPmMatch) {
      let hr = parseInt(amPmMatch[1], 10)
      if (amPmMatch[2] === 'pm' && hr < 12) hr += 12
      if (amPmMatch[2] === 'am' && hr === 12) hr = 0
      horaSugerida = `${String(hr).padStart(2, '0')}:00`
    }
  }

  return { fechaSugerida, horaSugerida }
}

function detectarEtiqueta(texto = '') {
  const lower = texto.toLowerCase()
  if (/(cliente|cotiz|entrega|pedido)/.test(lower)) return 'clientes'
  if (/(proveedor|compra|material|tela|harina|cinta|caja)/.test(lower)) return 'proveedores'
  if (/(taller|producc|armar|hornear|cortar|coser)/.test(lower)) return 'taller'
  if (/(venta|precio|promo|whatsapp|catálogo|catalogo)/.test(lower)) return 'ventas'
  return 'general'
}

/**
 * Parser determinístico local cuando no hay conexión o está en modo Demo.
 */
export function parsearMinutaLocal(transcripcion = '', hoyIso = new Date().toISOString().slice(0, 10)) {
  const limpio = String(transcripcion || '').replace(/\s+/g, ' ').trim()
  const { fechaSugerida, horaSugerida } = detectarFechaYHora(limpio, hoyIso)
  const etiqueta = detectarEtiqueta(limpio)
  const prioridad = /(urgente|hoy|mañana|prioridad|inmediato)/i.test(limpio) ? 'alta' : 'media'

  if (!limpio) {
    return {
      titulo: `Minuta de reunión (${hoyIso})`,
      resumen: 'Reunión registrada sin texto transcrito. Puedes editar los pendientes manualmente.',
      checklist: ['Revisar acuerdos principales de la reunión'],
      fechaSugerida,
      horaSugerida,
      etiqueta,
      prioridad,
      source: 'local'
    }
  }

  const oraciones = limpio
    .split(/(?<=[.!?;\n])\s+|\s*,\s*(?=(?:hay que|debemos|falta|enviar|comprar|preparar|cotizar|revisar|entregar|llamar|hacer)\b)/i)
    .map(s => s.replace(/^[•\-*\d.)\s]+/, '').trim())
    .filter(s => s.length >= 4)

  const primera = oraciones[0] || limpio
  const titulo = primera.length > 58 ? `${primera.slice(0, 55).trim()}...` : primera
  const resumen = oraciones.slice(0, 3).join(' ').slice(0, 320) || limpio.slice(0, 320)

  const checklist = (oraciones.length > 0 ? oraciones : [limpio])
    .slice(0, 6)
    .map(item => item.charAt(0).toUpperCase() + item.slice(1))

  return {
    titulo: `Minuta: ${titulo}`,
    resumen,
    checklist,
    fechaSugerida,
    horaSugerida,
    etiqueta,
    prioridad,
    source: 'local'
  }
}

export async function transcribirAudioRemoto(audioBlob) {
  if (!audioBlob || !isSupabaseConfigured() || !supabase) return ''
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return ''

  const { data } = await supabase.auth.getSession()
  const accessToken = data?.session?.access_token
  if (!accessToken) return ''

  const buffer = await audioBlob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  const audioBase64 = btoa(binary)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)
  try {
    const res = await fetch(resolveCopilotEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        mode: 'transcribe_audio',
        audioBase64,
        mimeType: audioBlob.type || 'audio/webm'
      }),
      signal: controller.signal
    })
    if (!res.ok) return ''
    const payload = await res.json()
    return String(payload?.text || '').trim()
  } catch {
    return ''
  } finally {
    clearTimeout(timeoutId)
  }
}

export async function generarMinutaDesdeTranscripcion(
  transcripcion,
  { businessName = 'Wanter', hoyIso = new Date().toISOString().slice(0, 10), useRemoteAi = true } = {}
) {
  const local = parsearMinutaLocal(transcripcion, hoyIso)
  const texto = String(transcripcion || '').trim()
  if (!texto || !useRemoteAi || !isSupabaseConfigured() || !supabase) return local
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return local

  const { data } = await supabase.auth.getSession()
  const accessToken = data?.session?.access_token
  if (!accessToken) return local

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)
  try {
    const response = await fetch(resolveCopilotEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        mode: 'meeting_minutes',
        messages: [{ role: 'user', content: texto.slice(0, 3500) }],
        context: { businessName, hoyIso }
      }),
      signal: controller.signal
    })

    if (!response.ok) return local
    const payload = await response.json()
    const m = payload?.minuta
    if (!m || typeof m !== 'object' || !m.titulo) return local

    return {
      titulo: String(m.titulo || local.titulo).slice(0, 90),
      resumen: String(m.resumen || local.resumen),
      checklist:
        Array.isArray(m.checklist) && m.checklist.length > 0
          ? m.checklist.map(c => String(c || '').trim()).filter(Boolean).slice(0, 8)
          : local.checklist,
      fechaSugerida: typeof m.fechaSugerida === 'string' ? m.fechaSugerida : local.fechaSugerida,
      horaSugerida: typeof m.horaSugerida === 'string' ? m.horaSugerida : local.horaSugerida,
      etiqueta: m.etiqueta || local.etiqueta,
      prioridad: m.prioridad || local.prioridad,
      source: payload.provider || 'ai'
    }
  } catch {
    return local
  } finally {
    clearTimeout(timeoutId)
  }
}
