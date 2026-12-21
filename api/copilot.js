import { metric } from '@vercel/functions'
import {
  buildCorsHeaders,
  sanitizeMessages,
  buildMeetingMinutesPrompt,
  buildCalculatorAuditPrompt,
  buildSystemPrompt,
  handleCopilotPost
} from './copilotCore.js'

export {
  buildCorsHeaders,
  sanitizeMessages,
  buildMeetingMinutesPrompt,
  buildCalculatorAuditPrompt,
  buildSystemPrompt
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
  let outcome = 'error'
  let mode = 'none'

  try {
    const res = await handleCopilotPost(request, process.env)
    outcome = res.outcome
    mode = res.mode
    return res.response
  } finally {
    const durationMs = Math.round(performance.now() - startedAt)
    metric('copilot.request', 1, { outcome, mode })
    metric('copilot.latency_ms', durationMs, { outcome, mode })
  }
}
