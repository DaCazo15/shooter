import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4'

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

async function listBucketFilesRecursive(
  adminClient: ReturnType<typeof createClient>,
  bucket: string,
  prefix: string
): Promise<string[]> {
  const paths: string[] = []
  const { data, error } = await adminClient.storage.from(bucket).list(prefix, { limit: 1000 })
  if (error || !Array.isArray(data)) return paths

  for (const item of data) {
    if (!item?.name) continue
    const fullPath = prefix ? `${prefix}/${item.name}` : item.name
    if (item.id) {
      paths.push(fullPath)
    } else {
      const nested = await listBucketFilesRecursive(adminClient, bucket, fullPath)
      paths.push(...nested)
    }
  }
  return paths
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
  const uid = userData?.user?.id
  if (userErr || !uid) {
    return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, origin)
  }

  const body = await req.json().catch(() => ({}))
  const confirmation = String(body?.confirmation || '').trim().toUpperCase()
  if (confirmation !== 'ELIMINAR') {
    return jsonResponse(
      { ok: false, error: 'CONFIRMATION_REQUIRED', message: 'Confirmación inválida.' },
      400,
      origin
    )
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey)

  try {
    // 1. Limpiar archivos propios en Storage (wanter-media/<uid>/...)
    const files = await listBucketFilesRecursive(adminClient, 'wanter-media', uid)
    if (files.length > 0) {
      await adminClient.storage.from('wanter-media').remove(files)
    }

    // 2. Registrar auditoría (security_audit_logs tiene ON DELETE SET NULL)
    await adminClient.from('security_audit_logs').insert({
      user_id: uid,
      event_type: 'account_deleted',
      severity: 'warning',
      metadata: { source: 'app_settings' }
    })

    // 3. Eliminar usuario en Auth (tablas en public hacen ON DELETE CASCADE)
    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(uid)
    if (deleteErr) {
      return jsonResponse(
        { ok: false, error: 'DELETE_FAILED', message: deleteErr.message },
        500,
        origin
      )
    }

    return jsonResponse({ ok: true }, 200, origin)
  } catch (err) {
    return jsonResponse(
      { ok: false, error: 'INTERNAL_ERROR', message: String(err?.message || err) },
      500,
      origin
    )
  }
})
