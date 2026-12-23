import { buildCorsHeaders, handleCopilotPost } from '../api/copilotCore.js'

const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 20
const MAX_RATE_BUCKET_KEYS = 2000
const ipRateBuckets = new Map()

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://onrpcqrnxtflbbsfxkne.supabase.co wss://onrpcqrnxtflbbsfxkne.supabase.co https://api.openverse.org https://accounts.google.com https://cloudflareinsights.com https://wanterz.com https://*.wanterz.com blob:",
  "media-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ')

export function applySecurityHeaders(response, { isApi = false } = {}) {
  const headers = new Headers(response.headers)
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), payment=()')
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  if (!isApi) {
    headers.set('Content-Security-Policy', CSP_POLICY)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  })
}

export function checkCopilotRateLimit(request, now = Date.now()) {
  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'

  if (ipRateBuckets.size > MAX_RATE_BUCKET_KEYS) {
    for (const [k, v] of ipRateBuckets.entries()) {
      if (now - v.windowStart >= RATE_LIMIT_WINDOW_MS) ipRateBuckets.delete(k)
    }
  }

  const entry = ipRateBuckets.get(ip)
  if (!entry || now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
    ipRateBuckets.set(ip, { windowStart: now, count: 1 })
    return { allowed: true, remaining: RATE_LIMIT_MAX_REQUESTS - 1, retryAfterSec: 0 }
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - entry.windowStart)) / 1000))
    return { allowed: false, remaining: 0, retryAfterSec }
  }

  entry.count += 1
  return { allowed: true, remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - entry.count), retryAfterSec: 0 }
}

export function resetCopilotRateLimitForTests() {
  ipRateBuckets.clear()
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api/copilot') {
      const origin = request.headers.get('origin') || ''

      if (request.method === 'OPTIONS') {
        return applySecurityHeaders(
          new Response(null, {
            status: 204,
            headers: buildCorsHeaders(origin)
          }),
          { isApi: true }
        )
      }

      if (request.method === 'POST') {
        const startedAt = Date.now()
        const limit = checkCopilotRateLimit(request, startedAt)
        if (!limit.allowed) {
          console.warn(
            JSON.stringify({
              event: 'copilot.rate_limited',
              outcome: 'rate_limited',
              retryAfterSec: limit.retryAfterSec
            })
          )
          return applySecurityHeaders(
            Response.json(
              { error: 'RATE_LIMITED', message: 'Demasiadas peticiones. Intenta en unos segundos.' },
              {
                status: 429,
                headers: {
                  ...buildCorsHeaders(origin),
                  'Retry-After': String(limit.retryAfterSec)
                }
              }
            ),
            { isApi: true }
          )
        }

        const { outcome, mode, response } = await handleCopilotPost(request, env)
        console.info(
          JSON.stringify({
            event: 'copilot.request',
            outcome,
            mode,
            durationMs: Date.now() - startedAt
          })
        )
        return applySecurityHeaders(response, { isApi: true })
      }

      return applySecurityHeaders(
        new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
          status: 405,
          headers: {
            'Content-Type': 'application/json',
            ...buildCorsHeaders(origin)
          }
        }),
        { isApi: true }
      )
    }

    const assetResponse = await env.ASSETS.fetch(request)
    return applySecurityHeaders(assetResponse, { isApi: false })
  }
}
