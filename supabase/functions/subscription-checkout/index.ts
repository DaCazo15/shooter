import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4'
import {
  PAID_PROVIDERS,
  buildBinanceRequestSignature,
  buildOkxRequestSignature,
  generateTradeReference,
  resolveAuthoritativePlan,
  sanitizeReturnUrl
} from './billingCore.ts'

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

function resolveAllowedOrigin(origin: string): string {
  if (!origin) return 'https://wanterz.com'
  if (ALLOWED_ORIGINS.has(origin)) return origin
  if (/^https:\/\/[a-z0-9-]+\.wanterz\.com$/i.test(origin)) return origin
  return 'https://wanterz.com'
}

function buildCorsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': resolveAllowedOrigin(origin),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  }
}

function jsonResponse(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...buildCorsHeaders(origin), 'Content-Type': 'application/json' }
  })
}

function getProviderReadiness() {
  const hasBinance = Boolean(Deno.env.get('BINANCE_PAY_API_KEY') && Deno.env.get('BINANCE_PAY_API_SECRET'))
  const hasOkx = Boolean(
    Deno.env.get('OKX_API_KEY') &&
      Deno.env.get('OKX_API_SECRET') &&
      Deno.env.get('OKX_API_PASSPHRASE') &&
      Deno.env.get('OKX_MERCHANT_TO')
  )
  const hasStripe = Boolean(Deno.env.get('STRIPE_SECRET_KEY'))

  return {
    binance_pay: hasBinance,
    okx_pay: hasOkx,
    stripe: hasStripe
  }
}

function missingEnvForProvider(proveedor: string): string[] {
  if (proveedor === 'binance_pay') {
    return ['BINANCE_PAY_API_KEY', 'BINANCE_PAY_API_SECRET'].filter((k) => !Deno.env.get(k))
  }
  if (proveedor === 'okx_pay') {
    return ['OKX_API_KEY', 'OKX_API_SECRET', 'OKX_API_PASSPHRASE', 'OKX_MERCHANT_TO'].filter(
      (k) => !Deno.env.get(k)
    )
  }
  if (proveedor === 'stripe') {
    return ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'].filter((k) => !Deno.env.get(k))
  }
  return []
}

function randomNonce(length = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

async function createBinancePayOrder(params: {
  referencia: string
  montoUsd: number
  planNombre: string
  ciclo: string
  returnUrl: string
  webhookUrl: string
}) {
  const apiKey = Deno.env.get('BINANCE_PAY_API_KEY') ?? ''
  const apiSecret = Deno.env.get('BINANCE_PAY_API_SECRET') ?? ''
  const baseUrl = (Deno.env.get('BINANCE_PAY_API_BASE') || 'https://bpay.binanceapi.com').replace(/\/$/, '')

  const payload = {
    env: { terminalType: 'WEB' },
    merchantTradeNo: params.referencia,
    orderAmount: params.montoUsd.toFixed(2),
    currency: 'USDT',
    goods: {
      goodsType: '02',
      goodsCategory: 'Z000',
      referenceGoodsId: `wanter_${params.ciclo}`,
      goodsName: `Wanter Plan ${params.planNombre} (${params.ciclo})`
    },
    returnUrl: `${params.returnUrl}?pago=ok&ref=${params.referencia}`,
    cancelUrl: `${params.returnUrl}?pago=cancelado&ref=${params.referencia}`,
    webhookUrl: params.webhookUrl
  }

  const rawBody = JSON.stringify(payload)
  const timestamp = String(Date.now())
  const nonce = randomNonce(32)
  const signature = await buildBinanceRequestSignature(apiSecret, timestamp, nonce, rawBody)

  const res = await fetch(`${baseUrl}/binancepay/openapi/v3/order`, {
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
  if (!res.ok || data?.status !== 'SUCCESS' || !data?.data?.checkoutUrl) {
    throw new Error(data?.errorMessage || `Binance Pay HTTP ${res.status}`)
  }

  return {
    moneda: 'USDT',
    checkoutUrl: String(data.data.checkoutUrl || ''),
    qrUrl: String(data.data.qrcodeLink || ''),
    expiraAt: data.data.expireTime ? new Date(Number(data.data.expireTime)).toISOString() : null,
    resumen: {
      prepayId: data.data.prepayId || '',
      universalUrl: data.data.universalUrl || ''
    }
  }
}

async function createOkxPayOrder(params: {
  referencia: string
  montoUsd: number
  planNombre: string
  ciclo: string
  returnUrl: string
}) {
  const apiKey = Deno.env.get('OKX_API_KEY') ?? ''
  const apiSecret = Deno.env.get('OKX_API_SECRET') ?? ''
  const passphrase = Deno.env.get('OKX_API_PASSPHRASE') ?? ''
  const receiverAddress = Deno.env.get('OKX_MERCHANT_TO') ?? ''
  const baseUrl = (Deno.env.get('OKX_API_BASE') || 'https://www.okx.com').replace(/\/$/, '')
  const requestPath = Deno.env.get('OKX_PAY_CREATE_PATH') || '/api/v6/pay/onchainos-payment/create'

  const payload = {
    merchantPaymentId: params.referencia,
    to: receiverAddress,
    fiatAmount: params.montoUsd.toFixed(2),
    fiatCurrency: 'USD',
    memo: `Wanter Plan ${params.planNombre} (${params.ciclo})`,
    returnUrl: `${params.returnUrl}?pago=ok&ref=${params.referencia}`
  }

  const rawBody = JSON.stringify(payload)
  const timestamp = new Date().toISOString()
  const sign = await buildOkxRequestSignature(apiSecret, timestamp, 'POST', requestPath, rawBody)

  const res = await fetch(`${baseUrl}${requestPath}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'OK-ACCESS-KEY': apiKey,
      'OK-ACCESS-SIGN': sign,
      'OK-ACCESS-PASSPHRASE': passphrase,
      'OK-ACCESS-TIMESTAMP': timestamp
    },
    body: rawBody
  })

  const data = await res.json().catch(() => ({}))
  const row = Array.isArray(data?.data) ? data.data[0] : data?.data
  const checkoutUrl = String(row?.checkoutUrl || row?.paymentUrl || row?.url || '')
  if (!res.ok || (data?.code && String(data.code) !== '0') || !checkoutUrl) {
    throw new Error(data?.msg || `OKX Pay HTTP ${res.status}`)
  }

  return {
    moneda: 'USDT',
    checkoutUrl,
    qrUrl: String(row?.qrCodeUrl || row?.qrcode || ''),
    expiraAt: row?.expireTime ? new Date(Number(row.expireTime)).toISOString() : null,
    resumen: {
      okxPaymentId: row?.paymentId || row?.orderId || ''
    }
  }
}

async function createStripeCheckoutOrder(params: {
  referencia: string
  userId: string
  userEmail: string
  planId: string
  planNombre: string
  ciclo: string
  montoUsd: number
  returnUrl: string
}) {
  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY') ?? ''
  const form = new URLSearchParams()
  form.set('mode', 'payment')
  form.set('payment_method_types[0]', 'card')
  form.set('line_items[0][price_data][currency]', 'usd')
  form.set('line_items[0][price_data][unit_amount]', String(Math.round(params.montoUsd * 100)))
  form.set('line_items[0][price_data][product_data][name]', `Wanter Plan ${params.planNombre} (${params.ciclo})`)
  form.set('line_items[0][quantity]', '1')
  form.set('client_reference_id', params.referencia)
  if (params.userEmail) form.set('customer_email', params.userEmail)
  form.set('metadata[referencia_externa]', params.referencia)
  form.set('metadata[user_id]', params.userId)
  form.set('metadata[plan_id]', params.planId)
  form.set('metadata[ciclo]', params.ciclo)
  form.set('success_url', `${params.returnUrl}?pago=ok&ref=${params.referencia}&session_id={CHECKOUT_SESSION_ID}`)
  form.set('cancel_url', `${params.returnUrl}?pago=cancelado&ref=${params.referencia}`)

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.url) {
    throw new Error(data?.error?.message || `Stripe HTTP ${res.status}`)
  }

  return {
    moneda: 'USD',
    checkoutUrl: String(data.url),
    qrUrl: '',
    expiraAt: data.expires_at ? new Date(Number(data.expires_at) * 1000).toISOString() : null,
    resumen: {
      stripeSessionId: data.id || ''
    }
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') ?? ''

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(origin) })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405, origin)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse({ ok: false, error: 'SERVER_CONFIG_ERROR' }, 500, origin)
  }

  const authHeader = req.headers.get('authorization') ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, origin)
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  })

  const { data: userData, error: userErr } = await userClient.auth.getUser(token)
  const user = userData?.user
  if (userErr || !user?.id) {
    return jsonResponse({ ok: false, error: 'INVALID_SESSION' }, 401, origin)
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey)
  const body = await req.json().catch(() => ({}))
  const action = String(body?.action || 'status')
  const readiness = getProviderReadiness()

  if (action === 'status') {
    const [{ data: subRow }, { data: pagosRows }, { data: cobroRows }] = await Promise.all([
      userClient.from('suscripciones').select('*').eq('user_id', user.id).maybeSingle(),
      userClient
        .from('pagos_suscripcion')
        .select('id, plan_id, ciclo, proveedor, monto_usd, moneda, estado, referencia_externa, numero_referencia, comprobante_url, datos_verificados_auto, verificacion_detalle, checkout_url, qr_url, pagado_at, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5),
      userClient
        .from('config_cobro_plataforma')
        .select('proveedor, titulo, titular, cedula_rif, telefono, banco, numero_cuenta, identificador_crypto, red_crypto, instrucciones')
        .eq('activo', true)
    ])

    const configCobro: Record<string, Record<string, unknown>> = {}
    for (const row of cobroRows || []) {
      configCobro[row.proveedor] = row
    }

    return jsonResponse(
      {
        ok: true,
        subscription: subRow || {
          user_id: user.id,
          plan_id: 'basico',
          ciclo: 'mensual',
          estado: 'activa',
          proveedor_actual: 'system',
          vence_at: null
        },
        recentPayments: pagosRows || [],
        configCobro,
        providersConfigured: readiness,
        webhookEndpoint: `${supabaseUrl}/functions/v1/subscription-webhook`
      },
      200,
      origin
    )
  }

  if (action === 'submit_manual_proof') {
    const resolvedPlan = resolveAuthoritativePlan(body?.planId, body?.ciclo)
    if (!resolvedPlan) {
      return jsonResponse(
        { ok: false, error: 'INVALID_PLAN', message: 'Solo los planes Medio y Personalizado aceptan comprobante.' },
        400,
        origin
      )
    }

    const proveedor = String(body?.proveedor || '').toLowerCase()
    const allowedManual = new Set(['pago_movil', 'transferencia', 'binance_pay', 'okx_pay'])
    if (!allowedManual.has(proveedor)) {
      return jsonResponse({ ok: false, error: 'INVALID_PROVIDER', message: 'Método manual no válido.' }, 400, origin)
    }

    const numeroReferencia = String(body?.numeroReferencia || '').trim().slice(0, 64)
    if (numeroReferencia.length < 4) {
      return jsonResponse(
        { ok: false, error: 'INVALID_REFERENCE', message: 'Ingresa un número de referencia válido (mínimo 4 caracteres).' },
        400,
        origin
      )
    }

    const comprobantePath = String(body?.comprobantePath || '').trim().slice(0, 260)
    if (!comprobantePath || !comprobantePath.startsWith(`${user.id}/`)) {
      return jsonResponse(
        { ok: false, error: 'INVALID_PROOF', message: 'Adjunta la captura o comprobante del pago.' },
        400,
        origin
      )
    }

    const { data: existingRef } = await adminClient
      .from('pagos_suscripcion')
      .select('id, estado')
      .eq('proveedor', proveedor)
      .ilike('numero_referencia', numeroReferencia)
      .in('estado', ['en_verificacion', 'pagado'])
      .maybeSingle()

    if (existingRef?.id) {
      return jsonResponse(
        {
          ok: false,
          error: 'DUPLICATE_REFERENCE',
          message: 'Ese número de referencia ya fue enviado anteriormente para verificación.'
        },
        409,
        origin
      )
    }

    const verificacion = body?.verificacion && typeof body.verificacion === 'object' ? body.verificacion : {}
    const datosVerificadosAuto = Boolean(verificacion?.datosVerificadosAuto)
    const moneda = proveedor === 'binance_pay' || proveedor === 'okx_pay' ? 'USDT' : 'VES'
    const referencia = generateTradeReference(proveedor)

    const { error: insertErr } = await adminClient.from('pagos_suscripcion').insert({
      user_id: user.id,
      plan_id: resolvedPlan.planId,
      ciclo: resolvedPlan.ciclo,
      proveedor,
      monto_usd: resolvedPlan.montoUsd,
      moneda,
      estado: 'en_verificacion',
      referencia_externa: referencia,
      numero_referencia: numeroReferencia,
      comprobante_url: comprobantePath,
      datos_verificados_auto: datosVerificadosAuto,
      verificacion_detalle: {
        fechaHoyOk: Boolean(verificacion?.fechaHoyOk),
        receptorOk: Boolean(verificacion?.receptorOk),
        referenciaOk: Boolean(verificacion?.referenciaOk),
        ocrAvailable: Boolean(body?.ocrAvailable),
        enviadoEn: new Date().toISOString()
      },
      payload_resumen: {
        tipoFlujo: 'comprobante_y_referencia',
        numeroReferencia
      }
    })

    if (insertErr) {
      return jsonResponse({ ok: false, error: 'DB_INSERT_FAILED', detail: insertErr.message }, 500, origin)
    }

    return jsonResponse(
      {
        ok: true,
        payment: {
          referenciaExterna: referencia,
          numeroReferencia,
          proveedor,
          planId: resolvedPlan.planId,
          ciclo: resolvedPlan.ciclo,
          montoUsd: resolvedPlan.montoUsd,
          estado: 'en_verificacion',
          datosVerificadosAuto
        }
      },
      200,
      origin
    )
  }

  if (action === 'create') {
    const resolvedPlan = resolveAuthoritativePlan(body?.planId, body?.ciclo)
    if (!resolvedPlan) {
      return jsonResponse(
        { ok: false, error: 'INVALID_PLAN', message: 'Solo los planes Medio y Personalizado requieren pasarela.' },
        400,
        origin
      )
    }

    const proveedor = String(body?.proveedor || '').toLowerCase()
    if (!PAID_PROVIDERS.has(proveedor)) {
      return jsonResponse(
        { ok: false, error: 'INVALID_PROVIDER', message: 'Proveedor de pago no soportado.' },
        400,
        origin
      )
    }

    const missingEnv = missingEnvForProvider(proveedor)
    if (missingEnv.length > 0) {
      return jsonResponse(
        {
          ok: false,
          configured: false,
          error: 'PROVIDER_NOT_CONFIGURED',
          proveedor,
          missingSecrets: missingEnv,
          webhookUrl: `${supabaseUrl}/functions/v1/subscription-webhook?provider=${proveedor}`,
          message: `Falta configurar las credenciales de ${proveedor} en Supabase Edge Function Secrets.`
        },
        503,
        origin
      )
    }

    const referencia = generateTradeReference(proveedor)
    const safeReturnUrl = sanitizeReturnUrl(body?.returnUrl)
    const webhookUrl = `${supabaseUrl}/functions/v1/subscription-webhook?provider=${proveedor}`

    try {
      const orderResult =
        proveedor === 'binance_pay'
          ? await createBinancePayOrder({
              referencia,
              montoUsd: resolvedPlan.montoUsd,
              planNombre: resolvedPlan.nombre,
              ciclo: resolvedPlan.ciclo,
              returnUrl: safeReturnUrl,
              webhookUrl
            })
          : proveedor === 'okx_pay'
            ? await createOkxPayOrder({
                referencia,
                montoUsd: resolvedPlan.montoUsd,
                planNombre: resolvedPlan.nombre,
                ciclo: resolvedPlan.ciclo,
                returnUrl: safeReturnUrl
              })
            : await createStripeCheckoutOrder({
                referencia,
                userId: user.id,
                userEmail: user.email || '',
                planId: resolvedPlan.planId,
                planNombre: resolvedPlan.nombre,
                ciclo: resolvedPlan.ciclo,
                montoUsd: resolvedPlan.montoUsd,
                returnUrl: safeReturnUrl
              })

      const { error: insertErr } = await adminClient.from('pagos_suscripcion').insert({
        user_id: user.id,
        plan_id: resolvedPlan.planId,
        ciclo: resolvedPlan.ciclo,
        proveedor,
        monto_usd: resolvedPlan.montoUsd,
        moneda: orderResult.moneda,
        estado: 'pendiente',
        referencia_externa: referencia,
        checkout_url: orderResult.checkoutUrl,
        qr_url: orderResult.qrUrl,
        expira_at: orderResult.expiraAt,
        payload_resumen: orderResult.resumen
      })

      if (insertErr) {
        return jsonResponse({ ok: false, error: 'DB_INSERT_FAILED', detail: insertErr.message }, 500, origin)
      }

      return jsonResponse(
        {
          ok: true,
          configured: true,
          order: {
            referenciaExterna: referencia,
            proveedor,
            planId: resolvedPlan.planId,
            ciclo: resolvedPlan.ciclo,
            montoUsd: resolvedPlan.montoUsd,
            moneda: orderResult.moneda,
            checkoutUrl: orderResult.checkoutUrl,
            qrUrl: orderResult.qrUrl,
            expiraAt: orderResult.expiraAt
          }
        },
        200,
        origin
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error creando orden de pago'
      return jsonResponse({ ok: false, error: 'PROVIDER_ORDER_FAILED', message: msg }, 502, origin)
    }
  }

  return jsonResponse({ ok: false, error: 'UNKNOWN_ACTION' }, 400, origin)
})
