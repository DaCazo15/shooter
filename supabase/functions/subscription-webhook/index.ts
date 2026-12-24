import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4'
import {
  buildBinanceRequestSignature,
  hmacSha256Base64,
  timingSafeEqualStrings,
  verifyRsaSha256Signature,
  verifyStripeWebhookSignature
} from './billingCore.ts'

let binanceCertCache: { fetchedAt: number; certs: Array<{ certSerial: string; certPublic: string }> } = {
  fetchedAt: 0,
  certs: []
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
}

async function fetchBinanceCertificate(certSerial: string): Promise<string | null> {
  const now = Date.now()
  if (now - binanceCertCache.fetchedAt < 60_000) {
    const cached = binanceCertCache.certs.find((c) => c.certSerial === certSerial)
    if (cached?.certPublic) return cached.certPublic
  }

  const apiKey = Deno.env.get('BINANCE_PAY_API_KEY') ?? ''
  const apiSecret = Deno.env.get('BINANCE_PAY_API_SECRET') ?? ''
  if (!apiKey || !apiSecret) return null

  const baseUrl = (Deno.env.get('BINANCE_PAY_API_BASE') || 'https://bpay.binanceapi.com').replace(/\/$/, '')
  const rawBody = '{}'
  const timestamp = String(Date.now())
  const nonce = crypto.randomUUID().replace(/-/g, '')
  const signature = await buildBinanceRequestSignature(apiSecret, timestamp, nonce, rawBody)

  const res = await fetch(`${baseUrl}/binancepay/openapi/certificates-new`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'BinancePay-Timestamp': timestamp,
      'BinancePay-Nonce': nonce,
      'BinancePay-Certificate-SN': apiKey,
      'BinancePay-Signature': signature
    },
    body: rawBody
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok || data?.status !== 'SUCCESS' || !Array.isArray(data?.data)) return null

  binanceCertCache = { fetchedAt: now, certs: data.data }
  const found = binanceCertCache.certs.find((c) => c.certSerial === certSerial)
  return found?.certPublic || null
}

async function logSecurityWarning(
  adminClient: ReturnType<typeof createClient>,
  eventType: string,
  metadata: Record<string, unknown>
) {
  await adminClient.from('security_audit_logs').insert({
    user_id: null,
    event_type: eventType,
    severity: 'warning',
    metadata
  })
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return json({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (!supabaseUrl || !supabaseServiceKey) {
    return json({ ok: false, error: 'SERVER_CONFIG_ERROR' }, 500)
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey)
  const rawBody = await req.text()
  const url = new URL(req.url)

  const stripeSig = req.headers.get('stripe-signature') || ''
  const binanceSig = req.headers.get('binancepay-signature-new') || ''
  const okxSig = req.headers.get('ok-access-sign') || ''

  const providerHint = String(url.searchParams.get('provider') || '').toLowerCase()
  const provider =
    providerHint ||
    (stripeSig ? 'stripe' : binanceSig ? 'binance_pay' : okxSig ? 'okx_pay' : '')

  if (!provider) {
    return json({ ok: false, error: 'UNKNOWN_PROVIDER' }, 400)
  }

  // 1. Verificación Stripe Webhook (Visa)
  if (provider === 'stripe') {
    const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? ''
    const valid = await verifyStripeWebhookSignature(rawBody, stripeSig, secret)
    if (!valid) {
      await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'stripe' })
      return json({ ok: false, error: 'INVALID_STRIPE_SIGNATURE' }, 401)
    }

    const event = JSON.parse(rawBody || '{}')
    if (event?.type === 'checkout.session.completed' && event?.data?.object?.payment_status === 'paid') {
      const obj = event.data.object
      const ref = String(obj?.metadata?.referencia_externa || obj?.client_reference_id || '')
      if (ref) {
        const { error: rpcErr } = await adminClient.rpc('billing_activar_pago', {
          p_referencia_externa: ref,
          p_webhook_event_id: String(event.id || ''),
          p_payload_resumen: {
            provider: 'stripe',
            sessionId: obj.id || '',
            amountTotal: obj.amount_total || 0
          }
        })
        if (rpcErr) return json({ ok: false, error: rpcErr.message }, 500)
      }
    }

    return json({ ok: true, received: true })
  }

  // 2. Verificación Binance Pay Webhook (SHA256withRSA certificado rotativo)
  if (provider === 'binance_pay') {
    const timestamp = req.headers.get('binancepay-timestamp') || ''
    const nonce = req.headers.get('binancepay-nonce') || ''
    const certSerial = req.headers.get('binancepay-certificate-sn-new') || ''
    const sigNew = req.headers.get('binancepay-signature-new') || ''

    const tsMs = Number(timestamp)
    if (!tsMs || Math.abs(Date.now() - tsMs) > 300_000 || !nonce || !certSerial || !sigNew) {
      await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'binance_pay', reason: 'missing_headers_or_stale' })
      return json({ ok: false, error: 'INVALID_BINANCE_HEADERS' }, 401)
    }

    const certPublic = await fetchBinanceCertificate(certSerial)
    if (!certPublic) {
      await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'binance_pay', reason: 'cert_not_found' })
      return json({ ok: false, error: 'BINANCE_CERT_NOT_FOUND' }, 401)
    }

    const payloadToVerify = `${timestamp}\n${nonce}\n${rawBody}`
    const valid = await verifyRsaSha256Signature(certPublic, payloadToVerify, sigNew)
    if (!valid) {
      await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'binance_pay', reason: 'rsa_mismatch' })
      return json({ ok: false, error: 'INVALID_BINANCE_SIGNATURE' }, 401)
    }

    const event = JSON.parse(rawBody || '{}')
    if (event?.bizType === 'PAY' && event?.bizStatus === 'PAY_SUCCESS') {
      const bizData = typeof event.data === 'string' ? JSON.parse(event.data) : event.data || {}
      const ref = String(bizData?.merchantTradeNo || '')
      if (ref) {
        const { error: rpcErr } = await adminClient.rpc('billing_activar_pago', {
          p_referencia_externa: ref,
          p_webhook_event_id: String(event.bizIdStr || event.bizId || ''),
          p_payload_resumen: {
            provider: 'binance_pay',
            prepayId: bizData.prepayId || '',
            transactionId: bizData.transactionId || ''
          }
        })
        if (rpcErr) return json({ ok: false, error: rpcErr.message }, 500)
      }
    }

    return json({ returnCode: 'SUCCESS', returnMessage: null })
  }

  // 3. Verificación OKX Pay Webhook (HMAC-SHA256 Base64 + ventana de timestamp)
  if (provider === 'okx_pay') {
    const secret = Deno.env.get('OKX_WEBHOOK_SECRET') || Deno.env.get('OKX_API_SECRET') || ''
    const timestamp = req.headers.get('ok-access-timestamp') || ''
    const signature = req.headers.get('ok-access-sign') || ''

    if (!secret || !signature) {
      await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'okx_pay', reason: 'missing_secret_or_sig' })
      return json({ ok: false, error: 'INVALID_OKX_SIGNATURE' }, 401)
    }

    if (timestamp) {
      const parsedMs = Number.isFinite(Number(timestamp)) ? Number(timestamp) : Date.parse(timestamp)
      if (!Number.isFinite(parsedMs) || Math.abs(Date.now() - parsedMs) > 300_000) {
        await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'okx_pay', reason: 'stale_timestamp' })
        return json({ ok: false, error: 'STALE_OKX_TIMESTAMP' }, 401)
      }
    }

    const requestPath = `${url.pathname}${url.search}`
    const signedWithPath = timestamp ? await hmacSha256Base64(secret, `${timestamp}POST${requestPath}${rawBody}`) : ''
    const signedRawOnly = await hmacSha256Base64(secret, rawBody)
    const valid =
      (signedWithPath && timingSafeEqualStrings(signature, signedWithPath)) ||
      timingSafeEqualStrings(signature, signedRawOnly)

    if (!valid) {
      await logSecurityWarning(adminClient, 'webhook_signature_invalid', { provider: 'okx_pay', reason: 'hmac_mismatch' })
      return json({ ok: false, error: 'INVALID_OKX_SIGNATURE' }, 401)
    }

    const payload = JSON.parse(rawBody || '{}')
    const item = Array.isArray(payload?.data) ? payload.data[0] : payload?.data || payload
    const state = String(item?.status || item?.state || payload?.status || '').toLowerCase()
    const isPaid = ['paid', 'success', 'succeeded', 'completed', 'confirmed'].includes(state)
    const ref = String(item?.merchantPaymentId || item?.referencia_externa || '')

    if (isPaid && ref) {
      const { error: rpcErr } = await adminClient.rpc('billing_activar_pago', {
        p_referencia_externa: ref,
        p_webhook_event_id: String(item?.paymentId || item?.txHash || payload?.eventId || ''),
        p_payload_resumen: {
          provider: 'okx_pay',
          txHash: item?.txHash || '',
          paymentId: item?.paymentId || ''
        }
      })
      if (rpcErr) return json({ ok: false, error: rpcErr.message }, 500)
    }

    return json({ ok: true, received: true })
  }

  return json({ ok: false, error: 'UNSUPPORTED_PROVIDER' }, 400)
})
