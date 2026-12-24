export const DEFAULT_CLOUDFLARE_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast'
const AI_TIMEOUT_MS = 25000
const MAX_HISTORY_MESSAGES = 10
const MAX_MESSAGE_CHARS = 2000
const VISION_MODEL = '@cf/meta/llama-3.2-11b-vision-instruct'

function onlyDigits(value = '') {
  return String(value || '').replace(/\D/g, '')
}

function buildDateVariants(isoDate = '') {
  const clean = String(isoDate || '').trim().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return []
  const [yyyy, mm, dd] = clean.split('-')
  const yy = yyyy.slice(-2)
  return [
    clean,
    `${dd}/${mm}/${yyyy}`,
    `${dd}-${mm}-${yyyy}`,
    `${dd}/${mm}/${yy}`,
    `${dd}-${mm}-${yy}`
  ]
}

export function evaluateReceiptExtraction(extracted = {}, expected = {}) {
  const fullText = [
    extracted?.textoDetectado,
    extracted?.fechaComprobante,
    extracted?.referenciaDetectada,
    extracted?.cedulaDetectada,
    extracted?.telefonoDetectado,
    extracted?.cuentaDetectada,
    extracted?.montoDetectado
  ]
    .filter(Boolean)
    .join(' ')
  const lowerText = fullText.toLowerCase()
  const digitText = onlyDigits(fullText)

  const dateVariants = buildDateVariants(expected?.fechaHoyIso)
  const fechaHoyOk =
    dateVariants.length > 0 && dateVariants.some((v) => lowerText.includes(v.toLowerCase()))

  const receiverChecks = []

  if (expected?.cedula) {
    const cedulaDigits = onlyDigits(expected.cedula)
    if (cedulaDigits.length >= 5) {
      receiverChecks.push({ field: 'cedula', ok: digitText.includes(cedulaDigits) })
    }
  }

  if (expected?.telefono) {
    const telDigits = onlyDigits(expected.telefono)
    const telTail = telDigits.slice(-10)
    if (telTail.length >= 7) {
      receiverChecks.push({ field: 'telefono', ok: digitText.includes(telTail) || digitText.includes(telDigits.slice(-7)) })
    }
  }

  if (expected?.numeroCuenta) {
    const ctaDigits = onlyDigits(expected.numeroCuenta)
    if (ctaDigits.length >= 4) {
      const tail4 = ctaDigits.slice(-4)
      receiverChecks.push({ field: 'numeroCuenta', ok: digitText.includes(ctaDigits) || digitText.includes(tail4) })
    }
  }

  if (expected?.identificadorCrypto) {
    const idClean = String(expected.identificadorCrypto).trim().toLowerCase()
    if (idClean.length >= 3) {
      receiverChecks.push({ field: 'identificadorCrypto', ok: lowerText.includes(idClean) })
    }
  }

  const receptorOk = receiverChecks.length > 0 && receiverChecks.every((c) => c.ok)

  const refClean = String(expected?.referencia || '').trim().replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
  const refTail = refClean.length > 6 ? refClean.slice(-6) : refClean
  const refOk = Boolean(refTail && lowerText.replace(/[^a-z0-9]/g, '').includes(refTail))

  return {
    datosVerificadosAuto: Boolean(fechaHoyOk && receptorOk),
    fechaHoyOk,
    receptorOk,
    referenciaOk: refOk,
    fechaDetectada: String(extracted?.fechaComprobante || '').slice(0, 40),
    referenciaDetectada: String(extracted?.referenciaDetectada || '').slice(0, 60),
    checks: receiverChecks
  }
}

const ALLOWED_ORIGINS = new Set([
  'https://wanterz.com',
  'https://www.wanterz.com',
  'https://wanter.dcazorla-0190.workers.dev',
  'https://localhost',
  'http://localhost',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'capacitor://localhost'
])

function resolveAllowedOrigin(origin) {
  if (!origin) return 'https://wanterz.com'
  if (ALLOWED_ORIGINS.has(origin)) return origin
  if (/^https:\/\/[a-z0-9-]+\.wanterz\.com$/i.test(origin)) return origin
  if (/^https:\/\/[a-z0-9-]+\.dcazorla-0190\.workers\.dev$/i.test(origin)) return origin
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

export function buildMeetingMinutesPrompt(context = {}) {
  const businessName = String(context.businessName || 'Mi Taller').slice(0, 80)
  const hoyIso = String(context.hoyIso || new Date().toISOString().slice(0, 10)).slice(0, 10)

  return [
    `Eres Wanter AI, asistente ejecutivo para "${businessName}".`,
    `Fecha de referencia de hoy: ${hoyIso}.`,
    'Recibirás la transcripción de una reunión o nota de voz (máx 5 minutos) y debes extraer una minuta accionable devolviendo EXCLUSIVAMENTE un JSON válido (sin markdown, sin ```json, sin texto extra).',
    'Esquema obligatorio:',
    '{"titulo":string,"resumen":string,"checklist":[string],"fechaSugerida":string,"horaSugerida":string,"etiqueta":"clientes"|"taller"|"proveedores"|"ventas"|"general","prioridad":"alta"|"media"|"baja"}',
    'Reglas:',
    '- titulo: corto y claro (máx 65 caracteres).',
    '- resumen: 2 a 3 oraciones claras en español resumiendo acuerdos clave.',
    '- checklist: lista de 2 a 6 tareas concretas y accionables que salieron de la reunión.',
    '- fechaSugerida: formato YYYY-MM-DD solo si se mencionó una fecha/día (calculado desde hoy); si no, cadena vacía "".',
    '- horaSugerida: formato HH:MM (24h) si se mencionó hora; si no, "".'
  ].join('\n')
}

export function buildCalculatorAuditPrompt(context = {}) {
  const currency = String(context.currencySymbol || '$').slice(0, 6)
  const step = String(context.step || '').slice(0, 40)
  const productType = String(context.productType || 'unico').slice(0, 40)
  const hint = String(context.expectedHint || '').slice(0, 300)

  return [
    'Eres el auditor JSON de la Calculadora de Costos de Wanter.',
    'Tu única tarea es analizar la última respuesta del usuario según el paso actual del cálculo y devolver EXCLUSIVAMENTE un objeto JSON válido (sin markdown, sin ```json, sin texto extra).',
    `Moneda del negocio: "${currency}". Tipo de producto: "${productType}". Paso actual: "${step}".`,
    hint ? `Regla esperada: ${hint}` : '',
    'Esquema obligatorio:',
    '{"valid":boolean,"feedback":string,"parsedData":{"productType"?:string,"nombre"?:string,"cantidad"?:number,"costo"?:number,"esLote"?:boolean,"action"?:"finish_items"|"add_item","item"?:{"nombre":string,"tipo":"paquete"|"lote"|"unidad","precioPaquete"?:number,"unidadesPaquete"?:number,"cantidadUso"?:number,"costoFijoLote"?:number,"costoFijoUnidad"?:number},"horasTrabajo"?:number,"precioHora"?:number,"costoEmpaqueEnvio"?:number,"margen"?:number}}',
    'Reglas estrictas:',
    '- Si el usuario escribe algo incoherente, ofensivo, ambiguo o inválido (por ejemplo texto sin números cuando se espera un precio/margen, número negativo, o cantidad usada mayor a lo que trae el paquete), responde valid=false y da un feedback corto, amable y claro en español explicando qué dato falta.',
    '- En el paso "extras", si el usuario menciona varios gastos (ej. "2.5 de envío y 0.5 de empaque c/u"), debes SUMARLOS en costoEmpaqueEnvio (dividiendo entre la cantidad del lote solo si indica explícitamente que un gasto es por el lote/total).',
    '- Si valid=true, incluye parsedData con los números limpios extraídos y feedback vacío.'
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildSystemPrompt(context = {}) {
  const businessName = String(context.businessName || 'Mi Taller').slice(0, 80)
  const currency = String(context.currencySymbol || '$').slice(0, 6)
  const summary = JSON.stringify(context.summary || {}).slice(0, 3500)

  return [
    `Eres wanter AI, el asesor estratégico y operativo para "${businessName}" dentro de la app Wanter (taller, catálogo web, ventas, inventario, pedidos, caja y agenda).`,
    'Responde siempre en español claro, cercano y accionable, usando viñetas y negritas cuando ayuden.',
    `La moneda principal configurada del negocio es "${currency}".`,
    'Usa únicamente los datos reales proporcionados en el resumen JSON del negocio cuando cites cifras; si un dato falta o está en cero, dilo con honestidad sin inventar números.',
    `Resumen actual del negocio (JSON): ${summary}`
  ].join('\n')
}

function decodeBase64ToBytes(base64 = '') {
  const clean = String(base64 || '').replace(/^data:[^;]+;base64,/, '').trim()
  const binaryString = atob(clean)
  const bytes = new Uint8Array(binaryString.length)
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i)
  }
  return bytes
}

async function verifySupabaseToken(token, runtimeEnv) {
  if (!token) return null
  const supabaseUrl = (runtimeEnv.SUPABASE_URL || runtimeEnv.VITE_SUPABASE_URL || '').replace(/\/$/, '')
  const supabaseKey =
    runtimeEnv.SUPABASE_PUBLISHABLE_KEY ||
    runtimeEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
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

async function callWithTimeout(url, options) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timeoutId)
  }
}

async function invokeCloudflareBindingAI(aiBinding, systemPrompt, messages, runtimeEnv) {
  const model = runtimeEnv.CLOUDFLARE_AI_MODEL || DEFAULT_CLOUDFLARE_MODEL
  const data = await aiBinding.run(model, {
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    max_tokens: 700
  })
  const reply = String(data?.response || data?.choices?.[0]?.message?.content || '').trim()
  if (!reply) throw new Error('Workers AI binding devolvió respuesta vacía')
  return { reply, model, provider: 'cloudflare-ai' }
}

async function invokeCloudflareBindingWhisper(aiBinding, audioBase64) {
  const bytes = decodeBase64ToBytes(audioBase64)
  const data = await aiBinding.run('@cf/openai/whisper', { audio: Array.from(bytes) })
  const text = String(data?.text || data?.result?.text || '').trim()
  return { text, model: '@cf/openai/whisper', provider: 'cloudflare-ai' }
}

async function invokeCloudflareVisionReceipt(aiBinding, imageBase64, expected = {}, runtimeEnv = {}) {
  const cleanImage = imageBase64.startsWith('data:image/')
    ? imageBase64
    : `data:image/jpeg;base64,${imageBase64}`
  const prompt = [
    'Analiza este comprobante de pago bancario o cripto y devuelve ÚNICAMENTE un JSON válido (sin markdown):',
    '{"textoDetectado":string,"fechaComprobante":string,"referenciaDetectada":string,"cedulaDetectada":string,"telefonoDetectado":string,"cuentaDetectada":string,"montoDetectado":string}',
    `Fecha esperada de hoy: ${String(expected?.fechaHoyIso || '').slice(0, 10)}.`
  ].join('\n')

  const model = runtimeEnv.CLOUDFLARE_VISION_MODEL || VISION_MODEL
  let rawReply = ''

  if (aiBinding && typeof aiBinding.run === 'function') {
    const data = await aiBinding.run(model, {
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: cleanImage } }
          ]
        }
      ],
      max_tokens: 450
    })
    rawReply = String(data?.response || data?.choices?.[0]?.message?.content || '').trim()
  }

  let parsed = {}
  try {
    const cleaned = rawReply.replace(/```json|```/gi, '').trim()
    const match = cleaned.match(/\{[\s\S]*\}/)
    if (match) parsed = JSON.parse(match[0])
  } catch {
    parsed = {}
  }

  return {
    ocrAvailable: Boolean(rawReply),
    verification: evaluateReceiptExtraction(parsed, expected)
  }
}

async function invokeCloudflareRestAI(systemPrompt, messages, runtimeEnv) {
  const accountId = runtimeEnv.CLOUDFLARE_ACCOUNT_ID || ''
  const apiToken = runtimeEnv.CLOUDFLARE_API_TOKEN || ''
  const model = runtimeEnv.CLOUDFLARE_AI_MODEL || DEFAULT_CLOUDFLARE_MODEL

  const response = await callWithTimeout(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        max_tokens: 700
      })
    }
  )

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Cloudflare AI ${response.status}: ${detail.slice(0, 200)}`)
  }

  const data = await response.json()
  const reply = String(data?.choices?.[0]?.message?.content || '').trim()
  if (!reply) throw new Error('Cloudflare AI devolvió respuesta vacía')

  return { reply, model: data?.model || model, provider: 'cloudflare-ai' }
}

async function invokeCloudflareRestWhisper(audioBase64, runtimeEnv) {
  const accountId = runtimeEnv.CLOUDFLARE_ACCOUNT_ID || ''
  const apiToken = runtimeEnv.CLOUDFLARE_API_TOKEN || ''
  const binary = decodeBase64ToBytes(audioBase64)

  const response = await callWithTimeout(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/openai/whisper`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/octet-stream'
      },
      body: binary
    }
  )

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Cloudflare Whisper ${response.status}: ${detail.slice(0, 200)}`)
  }

  const data = await response.json()
  const text = String(data?.result?.text || '').trim()
  return { text, model: '@cf/openai/whisper', provider: 'cloudflare-ai' }
}

export async function handleCopilotPost(request, runtimeEnv = {}) {
  const origin = request.headers.get('origin') || ''
  const corsHeaders = buildCorsHeaders(origin)
  let mode = 'none'

  try {
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    const user = await verifySupabaseToken(token, runtimeEnv)

    if (!user?.id) {
      return {
        outcome: 'unauthorized',
        mode,
        response: Response.json(
          { error: 'UNAUTHORIZED', message: 'Sesión no válida.' },
          { status: 401, headers: corsHeaders }
        )
      }
    }

    const hasBindingAI = Boolean(runtimeEnv.AI && typeof runtimeEnv.AI.run === 'function')
    const hasCloudflareRest = Boolean(runtimeEnv.CLOUDFLARE_ACCOUNT_ID && runtimeEnv.CLOUDFLARE_API_TOKEN)

    if (!hasBindingAI && !hasCloudflareRest) {
      return {
        outcome: 'not_configured',
        mode,
        response: Response.json(
          { error: 'AI_NOT_CONFIGURED', fallback: true },
          { status: 503, headers: corsHeaders }
        )
      }
    }

    const body = await request.json().catch(() => ({}))

    if (body?.mode === 'verify_receipt') {
      const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : ''
      if (!imageBase64 || imageBase64.length > 6_000_000) {
        return {
          outcome: 'invalid_input',
          mode,
          response: Response.json(
            { error: 'INVALID_IMAGE', message: 'Comprobante vacío o demasiado pesado (máx 4 MB).' },
            { status: 400, headers: corsHeaders }
          )
        }
      }
      mode = 'cloudflare_vision_receipt'
      try {
        const visionRes = await invokeCloudflareVisionReceipt(runtimeEnv.AI, imageBase64, body?.expected || {}, runtimeEnv)
        return {
          outcome: 'success',
          mode,
          response: Response.json({ ok: true, ...visionRes }, { status: 200, headers: corsHeaders })
        }
      } catch (visionErr) {
        console.warn('Vision OCR no disponible, pasando a revisión en panel:', visionErr?.message || visionErr)
        return {
          outcome: 'success',
          mode,
          response: Response.json(
            {
              ok: true,
              ocrAvailable: false,
              verification: evaluateReceiptExtraction({}, body?.expected || {})
            },
            { status: 200, headers: corsHeaders }
          )
        }
      }
    }

    if (body?.mode === 'transcribe_audio') {
      const audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : ''
      if (!audioBase64 || audioBase64.length > 10_000_000) {
        return {
          outcome: 'invalid_input',
          mode,
          response: Response.json(
            { error: 'INVALID_AUDIO', message: 'Audio vacío o demasiado grande.' },
            { status: 400, headers: corsHeaders }
          )
        }
      }
      if (!hasBindingAI && !hasCloudflareRest) {
        return {
          outcome: 'not_configured',
          mode,
          response: Response.json(
            { error: 'WHISPER_NOT_CONFIGURED', fallback: true },
            { status: 503, headers: corsHeaders }
          )
        }
      }
      mode = hasBindingAI ? 'cloudflare_whisper_binding' : 'cloudflare_whisper'
      const whisperRes = hasBindingAI
        ? await invokeCloudflareBindingWhisper(runtimeEnv.AI, audioBase64)
        : await invokeCloudflareRestWhisper(audioBase64, runtimeEnv)
      return {
        outcome: 'success',
        mode,
        response: Response.json(whisperRes, { status: 200, headers: corsHeaders })
      }
    }

    const messages = sanitizeMessages(body?.messages)
    if (messages.length === 0) {
      return {
        outcome: 'invalid_input',
        mode,
        response: Response.json(
          { error: 'EMPTY_MESSAGES', message: 'Envía al menos un mensaje.' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    const requestMode =
      body?.mode === 'audit_calculator'
        ? 'audit_calculator'
        : body?.mode === 'meeting_minutes'
          ? 'meeting_minutes'
          : 'chat'
    const systemPrompt =
      requestMode === 'audit_calculator'
        ? buildCalculatorAuditPrompt(body?.context)
        : requestMode === 'meeting_minutes'
          ? buildMeetingMinutesPrompt(body?.context)
          : buildSystemPrompt(body?.context)

    let result = null

    if (hasBindingAI) {
      mode = 'cloudflare_ai_binding'
      try {
        result = await invokeCloudflareBindingAI(runtimeEnv.AI, systemPrompt, messages, runtimeEnv)
      } catch (cfErr) {
        console.error('Fallo Workers AI binding:', cfErr?.message || cfErr)
        if (!hasCloudflareRest) throw cfErr
      }
    }

    if (!result && hasCloudflareRest) {
      mode = 'cloudflare_ai'
      result = await invokeCloudflareRestAI(systemPrompt, messages, runtimeEnv)
    }

    if ((requestMode === 'audit_calculator' || requestMode === 'meeting_minutes') && result?.reply) {
      let parsedJson = null
      try {
        const cleaned = result.reply.replace(/```json|```/gi, '').trim()
        const match = cleaned.match(/\{[\s\S]*\}/)
        if (match) parsedJson = JSON.parse(match[0])
      } catch {
        parsedJson = null
      }
      return {
        outcome: 'success',
        mode,
        response: Response.json(
          requestMode === 'audit_calculator'
            ? { ...result, audit: parsedJson }
            : { ...result, minuta: parsedJson },
          { status: 200, headers: corsHeaders }
        )
      }
    }

    return {
      outcome: 'success',
      mode,
      response: Response.json(result, { status: 200, headers: corsHeaders })
    }
  } catch (error) {
    console.error('Error en /api/copilot:', error?.message || error)
    return {
      outcome: error?.name === 'AbortError' ? 'timeout' : 'upstream_error',
      mode,
      response: Response.json(
        { error: 'COPILOT_UPSTREAM_ERROR', fallback: true },
        { status: 502, headers: corsHeaders }
      )
    }
  }
}
