export const PLAN_CATALOG = {
  basico: { id: 'basico', nombre: 'Básico', mensual: 0, anual: 0 },
  medio: { id: 'medio', nombre: 'Medio', mensual: 12, anual: 115 },
  personalizado: { id: 'personalizado', nombre: 'Personalizado', mensual: 29, anual: 280 }
} as const

export const PAID_PROVIDERS = new Set(['binance_pay', 'okx_pay', 'stripe'])

const ALLOWED_RETURN_HOSTS = ['wanterz.com', 'www.wanterz.com', 'localhost', '127.0.0.1']

export function resolveAuthoritativePlan(planId: unknown, ciclo: unknown) {
  const cleanPlan = String(planId || '').toLowerCase()
  const cleanCiclo: 'mensual' | 'anual' =
    String(ciclo || '').toLowerCase() === 'anual' ? 'anual' : 'mensual'
  if (cleanPlan !== 'medio' && cleanPlan !== 'personalizado') {
    return null
  }
  const plan = PLAN_CATALOG[cleanPlan]
  const montoUsd = cleanCiclo === 'anual' ? plan.anual : plan.mensual
  if (!Number.isFinite(montoUsd) || montoUsd <= 0) return null
  return {
    planId: cleanPlan,
    nombre: plan.nombre,
    ciclo: cleanCiclo,
    montoUsd
  }
}

export function sanitizeReturnUrl(rawUrl: unknown): string {
  const fallback = 'https://wanterz.com/dashboard/suscripcion'
  if (!rawUrl || typeof rawUrl !== 'string') return fallback
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol === 'capacitor:' && parsed.hostname === 'localhost') {
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.slice(0, 240)
    }
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return fallback
    }
    const hostOk =
      ALLOWED_RETURN_HOSTS.includes(parsed.hostname) || /^[a-z0-9-]+\.wanterz\.com$/i.test(parsed.hostname)
    if (!hostOk) return fallback
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.slice(0, 240)
  } catch {
    return fallback
  }
}

export function generateTradeReference(provider: string): string {
  const prefix =
    provider === 'binance_pay'
      ? 'wntbp'
      : provider === 'okx_pay'
        ? 'wntok'
        : provider === 'pago_movil'
          ? 'wntpm'
          : provider === 'transferencia'
            ? 'wnttr'
            : 'wntst'
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${prefix}${hex}`
}

export function timingSafeEqualStrings(a = '', b = ''): boolean {
  const left = new TextEncoder().encode(String(a))
  const right = new TextEncoder().encode(String(b))
  if (left.length !== right.length || left.length === 0) return false
  let diff = 0
  for (let i = 0; i < left.length; i++) {
    diff |= left[i] ^ right[i]
  }
  return diff === 0
}

export async function hmacShaHex(
  secret: string,
  message: string,
  algorithm: 'SHA-256' | 'SHA-512' = 'SHA-256',
  uppercase = false
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
  const hex = Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
  return uppercase ? hex.toUpperCase() : hex
}

export async function hmacSha256Base64(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))
  const bytes = new Uint8Array(sig)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

export function buildBinanceRequestSignature(
  secret: string,
  timestampMs: string,
  nonce: string,
  rawBody = ''
): Promise<string> {
  const payload = `${timestampMs}\n${nonce}\n${rawBody}\n`
  return hmacShaHex(secret, payload, 'SHA-512', true)
}

export function buildOkxRequestSignature(
  secret: string,
  timestampIso: string,
  method: string,
  requestPath: string,
  rawBody = ''
): Promise<string> {
  const payload = `${timestampIso}${method.toUpperCase()}${requestPath}${rawBody}`
  return hmacSha256Base64(secret, payload)
}

export function parseStripeSignatureHeader(header = ''): { timestamp: number; v1: string[] } {
  const parts = String(header || '').split(',').map((s) => s.trim())
  let timestamp = 0
  const v1: string[] = []
  for (const part of parts) {
    const eq = part.indexOf('=')
    if (eq <= 0) continue
    const k = part.slice(0, eq)
    const v = part.slice(eq + 1)
    if (k === 't') timestamp = Number(v)
    if (k === 'v1' && v) v1.push(v)
  }
  return { timestamp, v1 }
}

export async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string,
  nowSec = Math.floor(Date.now() / 1000)
): Promise<boolean> {
  if (!webhookSecret || !signatureHeader) return false
  const { timestamp, v1 } = parseStripeSignatureHeader(signatureHeader)
  if (!Number.isFinite(timestamp) || timestamp <= 0 || v1.length === 0) return false
  if (Math.abs(nowSec - timestamp) > 300) return false

  const expected = await hmacShaHex(webhookSecret, `${timestamp}.${rawBody}`, 'SHA-256', false)
  return v1.some((candidate) => timingSafeEqualStrings(candidate.toLowerCase(), expected))
}

export async function verifyRsaSha256Signature(
  pemPublicKey: string,
  payload: string,
  signatureBase64: string
): Promise<boolean> {
  if (!pemPublicKey || !signatureBase64) return false
  const cleanPem = pemPublicKey
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s+/g, '')
  const keyBytes = Uint8Array.from(atob(cleanPem), (c) => c.charCodeAt(0))
  const cryptoKey = await crypto.subtle.importKey(
    'spki',
    keyBytes.buffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  )
  const sigBytes = Uint8Array.from(atob(signatureBase64.trim()), (c) => c.charCodeAt(0))
  return crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, sigBytes, new TextEncoder().encode(payload))
}
