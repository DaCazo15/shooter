import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { handleCopilotPost, buildCorsHeaders, buildSystemPrompt, sanitizeMessages } from '../api/copilotCore.js'
import cloudflareWorker, { resetCopilotRateLimitForTests } from '../worker/index.js'

const POST = (req) => handleCopilotPost(req, process.env).then((res) => res.response)
const OPTIONS = (req) =>
  new Response(null, {
    status: 204,
    headers: buildCorsHeaders(req.headers.get('origin') || '')
  })

describe('api/copilot (Cloudflare Workers AI + Ollama Cloud)', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    resetCopilotRateLimitForTests()
    process.env.VITE_SUPABASE_URL = 'https://test.supabase.co'
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
    delete process.env.CLOUDFLARE_ACCOUNT_ID
    delete process.env.CLOUDFLARE_API_TOKEN
    delete process.env.CLOUDFLARE_AI_MODEL
    delete process.env.OLLAMA_API_KEY
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  it('responde preflight CORS correctamente para orígenes permitidos', async () => {
    expect(buildCorsHeaders('https://localhost')['Access-Control-Allow-Origin']).toBe('https://localhost')
    expect(buildCorsHeaders('https://wanterz.com')['Access-Control-Allow-Origin']).toBe('https://wanterz.com')
    expect(buildCorsHeaders('https://mitienda.wanterz.com')['Access-Control-Allow-Origin']).toBe('https://mitienda.wanterz.com')
    expect(buildCorsHeaders('https://wanter-preview.vercel.app')['Access-Control-Allow-Origin']).toBeUndefined()
    expect(buildCorsHeaders('https://evil.example')['Access-Control-Allow-Origin']).toBeUndefined()

    const req = {
      headers: {
        get: (name) => (name.toLowerCase() === 'origin' ? 'https://localhost' : null)
      }
    }
    const res = await OPTIONS(req)
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('https://localhost')
  })

  it('rechaza con 401 si no viene un token Bearer válido', async () => {
    const req = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Hola' }] })
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('devuelve 503 con fallback:true si no hay proveedor de IA configurado', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-123' })
      })
    )

    const req = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt'
      },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Hola' }] })
    })

    const res = await POST(req)
    const json = await res.json()
    expect(res.status).toBe(503)
    expect(json.fallback).toBe(true)
  })

  it('usa Cloudflare Workers AI cuando están configurados Account ID y API Token', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'cf_acct_123'
    process.env.CLOUDFLARE_API_TOKEN = 'cfut_secret_test'
    process.env.CLOUDFLARE_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fast'

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-123' })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: '@cf/meta/llama-3.1-8b-instruct-fast',
          choices: [{ message: { role: 'assistant', content: 'Tu inventario actual tiene 2 alertas.' } }]
        })
      })

    vi.stubGlobal('fetch', fetchMock)

    const req = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt'
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: '¿Cómo está mi inventario hoy?' }],
        context: {
          businessName: 'Taller Sol',
          currencySymbol: '$',
          summary: { inventario: { stockBajoCount: 2 } }
        }
      })
    })

    const res = await POST(req)
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.reply).toBe('Tu inventario actual tiene 2 alertas.')
    expect(json.provider).toBe('cloudflare-ai')
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.cloudflare.com/client/v4/accounts/cf_acct_123/ai/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer cfut_secret_test'
        })
      })
    )
  })

  it('usa Ollama Cloud como respaldo si Cloudflare no está configurado', async () => {
    process.env.OLLAMA_API_KEY = 'ollama_secret_test'
    process.env.OLLAMA_MODEL = 'deepseek-v4.1-flash'

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-123' })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: 'deepseek-v4.1-flash',
          message: { role: 'assistant', content: 'Tienes $20 por cobrar esta semana.' }
        })
      })

    vi.stubGlobal('fetch', fetchMock)

    const req = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt'
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: '¿Cuánto me deben?' }],
        context: {
          businessName: 'Taller Sol',
          currencySymbol: '$',
          summary: { pedidos: { totalPorCobrar: 20 } }
        }
      })
    })

    const res = await POST(req)
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.reply).toBe('Tienes $20 por cobrar esta semana.')
    expect(json.provider).toBe('ollama-cloud')
  })

  it('sanitiza historial y construye el prompt de sistema con el resumen del taller', () => {
    const msgs = sanitizeMessages([
      { role: 'system', content: 'hack' },
      { role: 'user', content: '  Hola  ' },
      { role: 'assistant', content: '' }
    ])
    expect(msgs).toEqual([{ role: 'user', content: 'Hola' }])

    const prompt = buildSystemPrompt({
      businessName: 'Wanter Craft',
      currencySymbol: '€',
      summary: { inventario: { totalInsumos: 4 } }
    })
    expect(prompt).toContain('Wanter Craft')
    expect(prompt).toContain('totalInsumos')
  })

  it('soporta mode=audit_calculator y devuelve JSON auditado estructurado', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'cf_acct_123'
    process.env.CLOUDFLARE_API_TOKEN = 'cfut_secret_test'

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-123' })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: '@cf/meta/llama-3.1-8b-instruct-fast',
          choices: [{
            message: {
              role: 'assistant',
              content: '{"valid":true,"feedback":"","parsedData":{"action":"add_item","item":{"nombre":"Harina de trigo","tipo":"paquete","precioPaquete":4,"unidadesPaquete":1000,"cantidadUso":500}}}'
            }
          }]
        })
      })

    vi.stubGlobal('fetch', fetchMock)

    const req = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt'
      },
      body: JSON.stringify({
        mode: 'audit_calculator',
        messages: [{ role: 'user', content: 'medio kilo de harina de una bolsa de 1kg que costo 4' }],
        context: { step: 'insumo', productType: 'reposteria', currencySymbol: '$' }
      })
    })

    const res = await POST(req)
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.audit?.valid).toBe(true)
    expect(json.audit?.parsedData?.item?.nombre).toBe('Harina de trigo')
  })

  it('soporta mode=meeting_minutes y devuelve minuta estructurada', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'cf_acct_123'
    process.env.CLOUDFLARE_API_TOKEN = 'cfut_secret_test'

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-123' })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          model: '@cf/meta/llama-3.1-8b-instruct-fast',
          choices: [{
            message: {
              role: 'assistant',
              content: '{"titulo":"Reunión entrega navideña","resumen":"Se acordó entregar 15 cajas el viernes.","checklist":["Comprar cajas kraft","Confirmar dirección de envío"],"fechaSugerida":"2026-12-25","horaSugerida":"10:00","etiqueta":"clientes","prioridad":"alta"}'
            }
          }]
        })
      })

    vi.stubGlobal('fetch', fetchMock)

    const req = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt'
      },
      body: JSON.stringify({
        mode: 'meeting_minutes',
        messages: [{ role: 'user', content: 'Acordamos entregar 15 cajas el viernes a las 10 am' }],
        context: { businessName: 'Wanter Taller', hoyIso: '2026-12-20' }
      })
    })

    const res = await POST(req)
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.minuta?.titulo).toBe('Reunión entrega navideña')
    expect(json.minuta?.checklist).toHaveLength(2)
  })

  it('enruta peticiones en Cloudflare Worker usando binding env.AI y env.ASSETS', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-cf-1' })
      })
    )

    const aiRunMock = vi.fn().mockResolvedValueOnce({
      response: 'Respuesta directa desde Workers AI binding.'
    })
    const assetsFetchMock = vi.fn().mockResolvedValueOnce(new Response('<html>SPA</html>', { status: 200 }))

    const mockEnv = {
      SUPABASE_URL: 'https://test.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      CLOUDFLARE_AI_MODEL: '@cf/meta/llama-3.1-8b-instruct-fast',
      AI: { run: aiRunMock },
      ASSETS: { fetch: assetsFetchMock }
    }

    const apiReq = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        Origin: 'https://wanterz.com',
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt'
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Hola Wanter' }]
      })
    })

    const apiRes = await cloudflareWorker.fetch(apiReq, mockEnv)
    const apiJson = await apiRes.json()
    expect(apiRes.status).toBe(200)
    expect(apiRes.headers.get('access-control-allow-origin')).toBe('https://wanterz.com')
    expect(apiJson.reply).toBe('Respuesta directa desde Workers AI binding.')
    expect(aiRunMock).toHaveBeenCalledTimes(1)

    const subReq = {
      url: 'https://mitienda.wanterz.com/api/copilot',
      method: 'OPTIONS',
      headers: {
        get: (name) => (name.toLowerCase() === 'origin' ? 'https://mitienda.wanterz.com' : null)
      }
    }
    const subRes = await cloudflareWorker.fetch(subReq, mockEnv)
    expect(subRes.status).toBe(204)
    expect(subRes.headers.get('access-control-allow-origin')).toBe('https://mitienda.wanterz.com')

    const spaReq = new Request('https://wanterz.com/dashboard/catalogo')
    const spaRes = await cloudflareWorker.fetch(spaReq, mockEnv)
    expect(spaRes.status).toBe(200)
    expect(assetsFetchMock).toHaveBeenCalledWith(spaReq)
    expect(spaRes.headers.get('content-security-policy')).toContain("default-src 'self'")
    expect(spaRes.headers.get('strict-transport-security')).toContain('max-age=31536000')
    expect(spaRes.headers.get('x-content-type-options')).toBe('nosniff')
    expect(spaRes.headers.get('x-frame-options')).toBe('DENY')
    expect(spaRes.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
    expect(spaRes.headers.get('permissions-policy')).toContain('microphone=(self)')
    expect(spaRes.headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups')
  })

  it('aplica rate limit por IP (429 + Retry-After) en /api/copilot cuando se superan 20 peticiones por minuto', async () => {
    const mockEnv = {
      SUPABASE_URL: 'https://test.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      ASSETS: { fetch: vi.fn() }
    }

    for (let i = 0; i < 20; i += 1) {
      const req = new Request('https://wanterz.com/api/copilot', {
        method: 'POST',
        headers: {
          Origin: 'https://wanterz.com',
          'cf-connecting-ip': '203.0.113.42',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'Hola' }] })
      })
      const res = await cloudflareWorker.fetch(req, mockEnv)
      expect(res.status).toBe(401)
    }

    const blockedReq = new Request('https://wanterz.com/api/copilot', {
      method: 'POST',
      headers: {
        Origin: 'https://wanterz.com',
        'cf-connecting-ip': '203.0.113.42',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Hola' }] })
    })
    const blockedRes = await cloudflareWorker.fetch(blockedReq, mockEnv)
    expect(blockedRes.status).toBe(429)
    expect(Number(blockedRes.headers.get('retry-after'))).toBeGreaterThanOrEqual(1)
  })
})
