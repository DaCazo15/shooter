import { supabase, isSupabaseConfigured } from '../config/supabase'
import { resolveCopilotEndpoint } from './copilotApi'
import { parseLocalStepReply } from '../utils/calculadoraChatEngine'

const AUDIT_TIMEOUT_MS = 12000

async function consultarAuditoriaRemota({ step, userText, productType, currencySymbol, expectedHint }) {
  if (!isSupabaseConfigured() || !supabase) return null
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null

  const { data } = await supabase.auth.getSession()
  const accessToken = data?.session?.access_token
  if (!accessToken) return null

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), AUDIT_TIMEOUT_MS)

  try {
    const response = await fetch(resolveCopilotEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        mode: 'audit_calculator',
        messages: [{ role: 'user', content: userText }],
        context: {
          step,
          productType,
          currencySymbol,
          expectedHint
        }
      }),
      signal: controller.signal
    })

    if (!response.ok) return null
    const payload = await response.json()
    if (payload?.audit && typeof payload.audit.valid === 'boolean') {
      return { ...payload.audit, source: payload.provider || 'ai' }
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Audita y normaliza la respuesta del usuario en la calculadora conversacional.
 * Usa validación determinística inmediata en cliente y recurre a Wanter AI (/api/copilot)
 * cuando la entrada es lenguaje natural complejo o ambigua.
 */
export async function auditarRespuestaCalculadora({
  step,
  userText,
  productType = 'unico',
  draft = {},
  currencySymbol = '$',
  useRemoteAi = true
}) {
  const localResult = parseLocalStepReply(step, userText, { productType, draft })

  if (localResult.valid) {
    return {
      valid: true,
      parsedData: localResult.parsedData,
      feedback: '',
      source: 'local'
    }
  }

  if (useRemoteAi && localResult.needsAi) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        valid: false,
        parsedData: null,
        offlineBlocked: true,
        feedback: 'Sin conexión a internet para interpretar texto libre con IA. Ingresa valores numéricos o usa las opciones rápidas.',
        source: 'offline'
      }
    }

    const aiResult = await consultarAuditoriaRemota({
      step,
      userText,
      productType,
      currencySymbol,
      expectedHint: localResult.feedback
    })
    if (aiResult) {
      if (aiResult.valid && aiResult.parsedData) {
        return {
          valid: true,
          parsedData: aiResult.parsedData,
          feedback: '',
          source: aiResult.source
        }
      }
      if (!aiResult.valid && aiResult.feedback) {
        return {
          valid: false,
          parsedData: null,
          feedback: aiResult.feedback,
          source: aiResult.source
        }
      }
    }
  }

  return {
    valid: false,
    parsedData: null,
    feedback: localResult.feedback,
    source: 'local'
  }
}
