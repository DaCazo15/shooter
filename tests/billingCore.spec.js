import { describe, it, expect } from 'vitest'
import {
  buildBinanceRequestSignature,
  buildOkxRequestSignature,
  generateTradeReference,
  hmacShaHex,
  resolveAuthoritativePlan,
  sanitizeReturnUrl,
  verifyRsaSha256Signature,
  verifyStripeWebhookSignature
} from '../supabase/functions/_shared/billingCore.ts'
import { mapMetodoToBackendProvider } from '../src/composables/useSuscripcion.js'
import { evaluateReceiptExtraction } from '../api/copilotCore.js'

describe('billingCore (Binance Pay, OKX Pay y Stripe Visa)', () => {
  it('calcula precios autoritativos solo para planes pagos y bloquea plan gratuito o inválido', () => {
    expect(resolveAuthoritativePlan('basico', 'mensual')).toBeNull()
    expect(resolveAuthoritativePlan('inexistente', 'anual')).toBeNull()
    expect(resolveAuthoritativePlan('medio', 'mensual')).toEqual({
      planId: 'medio',
      nombre: 'Medio',
      ciclo: 'mensual',
      montoUsd: 12
    })
    expect(resolveAuthoritativePlan('medio', 'anual')).toEqual({
      planId: 'medio',
      nombre: 'Medio',
      ciclo: 'anual',
      montoUsd: 115
    })
    expect(resolveAuthoritativePlan('personalizado', 'anual')).toEqual({
      planId: 'personalizado',
      nombre: 'Personalizado',
      ciclo: 'anual',
      montoUsd: 280
    })
  })

  it('mapea métodos del frontend hacia proveedores reales del backend', () => {
    expect(mapMetodoToBackendProvider('binance_pay')).toBe('binance_pay')
    expect(mapMetodoToBackendProvider('okx_pay')).toBe('okx_pay')
    expect(mapMetodoToBackendProvider('visa')).toBe('stripe')
  })

  it('sanitiza returnUrl permitiendo solo dominios propios y capacitor', () => {
    expect(sanitizeReturnUrl('https://wanterz.com/dashboard/suscripcion')).toBe('https://wanterz.com/dashboard/suscripcion')
    expect(sanitizeReturnUrl('https://luna.wanterz.com/dashboard/suscripcion?evil=1')).toBe('https://luna.wanterz.com/dashboard/suscripcion')
    expect(sanitizeReturnUrl('capacitor://localhost/dashboard/suscripcion')).toBe('capacitor://localhost/dashboard/suscripcion')
    expect(sanitizeReturnUrl('https://atacante.evil.com/phish')).toBe('https://wanterz.com/dashboard/suscripcion')
  })

  it('genera referencias alfanuméricas <= 32 caracteres compatibles con Binance merchantTradeNo', () => {
    const ref = generateTradeReference('binance_pay')
    expect(ref).toMatch(/^wntbp[0-9a-f]{24}$/)
    expect(ref.length).toBeLessThanOrEqual(32)
  })

  it('firma solicitudes Binance Pay (HMAC-SHA512 hex mayúsculas) y OKX Pay (HMAC-SHA256 Base64)', async () => {
    const binanceSig = await buildBinanceRequestSignature('sec-bin', '1798120000000', 'abc123', '{"amount":"12.00"}')
    expect(binanceSig).toMatch(/^[0-9A-F]{128}$/)

    const okxSig = await buildOkxRequestSignature(
      'sec-okx',
      '2026-12-24T10:00:00.000Z',
      'POST',
      '/api/v6/pay/onchainos-payment/create',
      '{"fiatAmount":"12.00"}'
    )
    expect(okxSig.length).toBe(44)
    expect(okxSig.endsWith('=')).toBe(true)
  })

  it('verifica firmas HMAC-SHA256 de webhooks Stripe con protección de timestamp y tamper', async () => {
    const secret = 'whsec_test_secret_123'
    const rawBody = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' })
    const nowSec = 1798123000
    const digest = await hmacShaHex(secret, `${nowSec}.${rawBody}`, 'SHA-256', false)
    const header = `t=${nowSec},v1=${digest}`

    expect(await verifyStripeWebhookSignature(rawBody, header, secret, nowSec + 10)).toBe(true)
    expect(await verifyStripeWebhookSignature(rawBody + ' ', header, secret, nowSec + 10)).toBe(false)
    expect(await verifyStripeWebhookSignature(rawBody, header, secret, nowSec + 400)).toBe(false)
  })

  it('evalúa datos del receptor, fecha de hoy y referencia en comprobantes OCR', () => {
    const okResult = evaluateReceiptExtraction(
      {
        textoDetectado: 'Pago Móvil BDV Fecha 24/12/2026 Cedula V-24567890 Tel 0414-1234567 Ref 88392011',
        fechaComprobante: '24/12/2026',
        referenciaDetectada: '88392011'
      },
      {
        fechaHoyIso: '2026-12-24',
        cedula: 'V-24.567.890',
        telefono: '04141234567',
        referencia: '88392011'
      }
    )
    expect(okResult.datosVerificadosAuto).toBe(true)
    expect(okResult.fechaHoyOk).toBe(true)
    expect(okResult.receptorOk).toBe(true)
    expect(okResult.referenciaOk).toBe(true)

    const wrongDateResult = evaluateReceiptExtraction(
      {
        textoDetectado: 'Pago Móvil BDV Fecha 20/12/2026 Cedula 24567890 Tel 04141234567 Ref 88392011',
        fechaComprobante: '20/12/2026'
      },
      {
        fechaHoyIso: '2026-12-24',
        cedula: '24567890',
        telefono: '04141234567',
        referencia: '88392011'
      }
    )
    expect(wrongDateResult.datosVerificadosAuto).toBe(false)
    expect(wrongDateResult.fechaHoyOk).toBe(false)
  })

  it('verifica firmas RSA-SHA256 de webhooks Binance Pay y rechaza payloads manipulados', async () => {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256'
      },
      true,
      ['sign', 'verify']
    )

    const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey)
    const b64Key = btoa(String.fromCharCode(...new Uint8Array(spki)))
    const pem = `-----BEGIN PUBLIC KEY-----\n${b64Key}\n-----END PUBLIC KEY-----`

    const payload = '1798123000000\nnonce123\n{"bizStatus":"PAY_SUCCESS"}'
    const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keyPair.privateKey, new TextEncoder().encode(payload))
    const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sigBuf)))

    expect(await verifyRsaSha256Signature(pem, payload, sigB64)).toBe(true)
    expect(await verifyRsaSha256Signature(pem, payload + 'x', sigB64)).toBe(false)
  })
})
