import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
  })
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '')
  const binary = atob(clean)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

async function getFirebaseAccessToken(serviceAccount: {
  client_email: string
  private_key: string
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600
    })
  )

  const unsignedJwt = `${header}.${payload}`
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(serviceAccount.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(unsignedJwt)
  )

  const assertion = `${unsignedJwt}.${base64UrlEncode(new Uint8Array(signature))}`
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Google OAuth error (${res.status}): ${errText}`)
  }

  const data = await res.json()
  return data.access_token
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Método no permitido' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const webhookSecret = Deno.env.get('PUSH_WEBHOOK_SECRET') ?? ''
  const firebaseSaRaw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_JSON') ?? ''

  if (!supabaseUrl || !supabaseServiceKey) {
    return jsonResponse({ ok: false, error: 'Entorno Supabase incompleto' }, 500)
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey)
  const payload = await req.json().catch(() => null)
  if (!payload || typeof payload !== 'object') {
    return jsonResponse({ ok: false, error: 'Body JSON inválido' }, 400)
  }

  // Soporta Database Webhook ({ record: { ... } }) o llamada directa ({ user_id, titulo, mensaje })
  const record = payload.record && typeof payload.record === 'object' ? payload.record : payload
  const titulo = String(record.titulo || 'Wanter')
  const mensaje = String(record.mensaje || '')
  const enlace = String(record.enlace || '/dashboard')
  const tipo = String(record.tipo || 'sistema')
  const notificationId = String(record.id || '')

  let targetUserId = ''
  const authHeader = req.headers.get('authorization') || ''
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim()
  const incomingSecret = req.headers.get('x-webhook-secret') || ''

  const isServiceCall =
    (webhookSecret && incomingSecret === webhookSecret) ||
    (bearerToken && bearerToken === supabaseServiceKey)

  if (isServiceCall) {
    targetUserId = String(record.user_id || '')
  } else if (bearerToken) {
    const userClient = createClient(supabaseUrl, supabaseAnonKey || supabaseServiceKey, {
      global: { headers: { Authorization: `Bearer ${bearerToken}` } }
    })
    const { data: userData, error: authErr } = await userClient.auth.getUser()
    if (authErr || !userData?.user) {
      return jsonResponse({ ok: false, error: 'No autorizado' }, 401)
    }
    targetUserId = userData.user.id
  } else {
    return jsonResponse({ ok: false, error: 'Falta autorización' }, 401)
  }

  if (!targetUserId || !mensaje) {
    return jsonResponse({ ok: false, error: 'user_id y mensaje son obligatorios' }, 400)
  }

  if (!firebaseSaRaw) {
    return jsonResponse(
      {
        ok: false,
        configured: false,
        error: 'FIREBASE_SERVICE_ACCOUNT_JSON no configurado en Supabase Secrets.'
      },
      503
    )
  }

  let serviceAccount: { project_id: string; client_email: string; private_key: string }
  try {
    serviceAccount = JSON.parse(firebaseSaRaw)
  } catch {
    return jsonResponse({ ok: false, error: 'FIREBASE_SERVICE_ACCOUNT_JSON inválido' }, 500)
  }

  const { data: tokens, error: tokensErr } = await adminClient
    .from('device_tokens')
    .select('id, token, plataforma')
    .eq('user_id', targetUserId)
    .eq('activo', true)

  if (tokensErr) {
    return jsonResponse({ ok: false, error: tokensErr.message }, 500)
  }

  if (!tokens || tokens.length === 0) {
    return jsonResponse({ ok: true, sent: 0, message: 'Usuario sin dispositivos registrados' })
  }

  const accessToken = await getFirebaseAccessToken(serviceAccount)
  const fcmUrl = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`

  const staleIds: string[] = []
  let sent = 0
  const failures: Array<{ id: string; error: string }> = []

  await Promise.all(
    tokens.map(async (device) => {
      const fcmRes = await fetch(fcmUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: {
            token: device.token,
            notification: {
              title: titulo,
              body: mensaje
            },
            data: {
              enlace,
              tipo,
              notification_id: notificationId
            },
            android: {
              priority: 'high',
              notification: {
                channel_id: 'wanter_alerts'
              }
            }
          }
        })
      })

      if (fcmRes.ok) {
        sent += 1
        return
      }

      const errData = await fcmRes.json().catch(() => ({}))
      const status = errData?.error?.details?.[0]?.errorCode || errData?.error?.status || ''
      if (status === 'UNREGISTERED' || status === 'NOT_FOUND' || fcmRes.status === 404) {
        staleIds.push(device.id)
      } else {
        failures.push({ id: device.id, error: errData?.error?.message || `HTTP ${fcmRes.status}` })
      }
    })
  )

  if (staleIds.length > 0) {
    await adminClient
      .from('device_tokens')
      .update({ activo: false })
      .in('id', staleIds)
  }

  return jsonResponse({
    ok: true,
    sent,
    deactivated: staleIds.length,
    failures
  })
})
