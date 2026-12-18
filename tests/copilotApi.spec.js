import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@vercel/functions', () => ({
  metric: vi.fn()
}))

import { POST, OPTIONS, buildCorsHeaders, buildSystemPrompt, sanitizeMessages } from '../api/copilot.js'

describe('api/copilot (Ollama Cloud handler)', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    process.env.VITE_SUPABASE_URL = 'https://test.supabase.co'
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
    delete process.env.OLLAMA_API_KEY
  })

  afterEach(() => {
    process.env = { ...originalEnv }
    vi.restoreAllMocks()
  })

  it('responde preflight CORS correctamente para orígenes permitidos', async () => {
    expect(buildCorsHeaders('https://localhost')['Access-Control-Allow-Origin']).toBe('https://localhost')
    expect(buildCorsHeaders('https://wanter-preview.vercel.app')['Access-Control-Allow-Origin']).toBe('https://wanter-preview.vercel.app')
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
    const req = new Request('https://wanter.vercel.app/api/copilot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Hola' }] })
    })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('devuelve 503 con fallback:true si falta OLLAMA_API_KEY tras validar sesión', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-123' })
      })
    )

    const req = new Request('https://wanter.vercel.app/api/copilot', {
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

  it('reenvía el chat a Ollama Cloud con el contexto del negocio y devuelve la respuesta', async () => {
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

    const req = new Request('https://wanter.vercel.app/api/copilot', {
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
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://ollama.com/api/chat',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer ollama_secret_test'
        })
      })
    )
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
})
