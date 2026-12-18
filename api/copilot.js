import { metric } from '@vercel/functions'

const DEFAULT_OLLAMA_BASE_URL = 'https://ollama.com/api'
const DEFAULT_OLLAMA_MODEL = 'deepseek-v4.1-flash'
const OLLAMA_TIMEOUT_MS = 25000
const MAX_HISTORY_MESSAGES = 10
const MAX_MESSAGE_CHARS = 2000

const ALLOWED_ORIGINS = new Set([
  'https://wanter.vercel.app',
  'https://localhost',
  'http://localhost',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'capacitor://localhost'
])

function resolveAllowedOrigin(origin) {
  if (!origin) return 'https://wanter.vercel.app'
  if (ALLOWED_ORIGINS.has(origin)) return origin
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return origin
  return ''
}

export function buildCorsHeaders(origin) {
  const allowedOrigin = resolveAllowedOrigin(origin)
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin'
  }
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin
  }
  return headers
}

export function sanitizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return []
  return rawMessages
    .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, MAX_MESSAGE_CHARS)
    }))
    .filter((item) => item.content.length > 0)
    .slice(-MAX_HISTORY_MESSAGES)
}

export function buildSystemPrompt(context = {}) {
  const businessName = String(context.businessName || 'Mi Taller').slice(0, 80)
  const currency = String(context.currencySymbol || '$').slice(0, 6)
  const summary = JSON.stringify(context.summary || {}).slice(0, 3500)

  return [
    `Eres Wanter Copilot, el asesor estratégico y operativo para "${businessName}" dentro de la app Wanter (taller, catálogo web, ventas, inventario, pedidos, caja y agenda).`,
    'Responde siempre en español claro, cercano y accionable, usando viñetas y negritas cuando ayuden.',
    `La moneda principal configurada del negocio es "${currency}".`,
    'Usa únicamente los datos reales proporcionados en el resumen JSON del negocio cuando cites cifras; si un dato falta o está en cero, dilo con honestidad sin inventar números.',
    `Resumen actual del negocio (JSON): ${summary}`
  ].join('\n')
}

async function verifySupabaseToken(token) {
  if (!token) return null
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
  if (!supabaseUrl || !supabaseKey) return null

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseKey
    }
  })

  if (!response.ok) return null
  return response.json()
}

export async function OPTIONS(request) {
  const origin = request.headers.get('origin') || ''
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(origin)
  })
}

export async function POST(request) {
  const startedAt = performance.now()
  const origin = request.headers.get('origin') || ''
  const corsHeaders = buildCorsHeaders(origin)
  let outcome = 'error'

  try {
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    const user = await verifySupabaseToken(token)

    if (!user?.id) {
      outcome = 'unauthorized'
      return Response.json(
        { error: 'UNAUTHORIZED', message: 'Sesión no válida.' },
        { status: 401, headers: corsHeaders }
      )
    }

    const apiKey = process.env.OLLAMA_API_KEY || ''
    if (!apiKey) {
      outcome = 'not_configured'
      return Response.json(
        { error: 'OLLAMA_NOT_CONFIGURED', fallback: true },
        { status: 503, headers: corsHeaders }
      )
    }

    const body = await request.json().catch(() => ({}))
    const messages = sanitizeMessages(body?.messages)
    if (messages.length === 0) {
      outcome = 'invalid_input'
      return Response.json(
        { error: 'EMPTY_MESSAGES', message: 'Envía al menos un mensaje.' },
        { status: 400, headers: corsHeaders }
      )
    }

    const baseUrl = (process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL).replace(/\/$/, '')
    const model = process.env.OLLAMA_MODEL || DEFAULT_OLLAMA_MODEL
    const systemPrompt = buildSystemPrompt(body?.context)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS)

    let ollamaResponse
    try {
      ollamaResponse = await fetch(`${baseUrl}/chat`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
          stream: false
        }),
        signal: controller.signal
      })
    } finally {
      clearTimeout(timeoutId)
    }

    if (!ollamaResponse.ok) {
      const detail = await ollamaResponse.text().catch(() => '')
      console.error('Error Ollama Cloud:', ollamaResponse.status, detail.slice(0, 300))
      outcome = 'upstream_error'
      return Response.json(
        { error: 'OLLAMA_UPSTREAM_ERROR', fallback: true },
        { status: 502, headers: corsHeaders }
      )
    }

    const data = await ollamaResponse.json()
    const reply = String(data?.message?.content || '').trim()

    if (!reply) {
      outcome = 'empty_reply'
      return Response.json(
        { error: 'OLLAMA_EMPTY_RESPONSE', fallback: true },
        { status: 502, headers: corsHeaders }
      )
    }

    outcome = 'success'
    return Response.json(
      {
        reply,
        model: data?.model || model,
        provider: 'ollama-cloud'
      },
      { status: 200, headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error en /api/copilot:', error?.message || error)
    outcome = error?.name === 'AbortError' ? 'timeout' : 'error'
    return Response.json(
      { error: 'COPILOT_INTERNAL_ERROR', fallback: true },
      { status: 500, headers: corsHeaders }
    )
  } finally {
    const durationMs = Math.round(performance.now() - startedAt)
    metric('copilot.request', 1, { outcome, mode: 'ollama_cloud' })
    metric('copilot.latency_ms', durationMs, { outcome })
  }
}
