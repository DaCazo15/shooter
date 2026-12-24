import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '../config/supabase'
import { useAuthStore } from '../stores/authStore'
import { useOfflineSync } from './useOfflineSync'

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export function mapMetodoToBackendProvider(metodoId = '') {
  const clean = String(metodoId || '').toLowerCase()
  if (clean === 'visa' || clean === 'stripe') return 'stripe'
  if (clean === 'okx_pay') return 'okx_pay'
  if (clean === 'pago_movil') return 'pago_movil'
  if (clean === 'transferencia') return 'transferencia'
  return 'binance_pay'
}

export function getFechaHoyCaracasIso() {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' })
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'))
    reader.readAsDataURL(file)
  })
}

export function useSuscripcion() {
  const authStore = useAuthStore()
  const { isOnline } = useOfflineSync()

  const cargando = ref(false)
  const procesando = ref(false)
  const statusLoaded = ref(false)
  const suscripcionActual = ref({
    plan_id: authStore.user?.planId || 'basico',
    ciclo: 'mensual',
    estado: 'activa',
    proveedor_actual: 'system',
    vence_at: authStore.user?.planExpiresAt || null
  })
  const pagosRecientes = ref([])
  const configCobro = ref({})
  const providersConfigured = ref({
    binance_pay: false,
    okx_pay: false,
    stripe: false
  })
  const ultimaOrden = ref(null)

  async function callCheckoutFunction(payload) {
    if (!isSupabaseConfigured() || !supabase || !SUPABASE_URL) {
      return { ok: false, error: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase no está configurado.' }
    }

    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData?.session?.access_token
    if (!token) {
      return { ok: false, error: 'UNAUTHORIZED', message: 'Inicia sesión para gestionar tu suscripción.' }
    }

    const res = await fetch(`${SUPABASE_URL}/functions/v1/subscription-checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        apikey: SUPABASE_KEY
      },
      body: JSON.stringify(payload)
    })

    const data = await res.json().catch(() => ({}))
    return { status: res.status, ...data }
  }

  async function cargarEstadoSuscripcion() {
    if (!isOnline.value || !isSupabaseConfigured() || !supabase) return null
    cargando.value = true
    try {
      const data = await callCheckoutFunction({ action: 'status' })
      if (data?.ok && data.subscription) {
        suscripcionActual.value = data.subscription
        pagosRecientes.value = Array.isArray(data.recentPayments) ? data.recentPayments : []
        if (data.configCobro && typeof data.configCobro === 'object') {
          configCobro.value = data.configCobro
        }
        if (data.providersConfigured) {
          providersConfigured.value = data.providersConfigured
        }
        statusLoaded.value = true
        if (authStore.user) {
          authStore.user.planId = data.subscription.plan_id || 'basico'
          authStore.user.planExpiresAt = data.subscription.vence_at || null
        }
      }
      return data
    } catch {
      return null
    } finally {
      cargando.value = false
    }
  }

  async function preVerificarCapturaOCR(imageBase64, receptorEsperado, numeroReferencia) {
    if (!isSupabaseConfigured() || !supabase) {
      return { ocrAvailable: false, verification: { datosVerificadosAuto: false } }
    }
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData?.session?.access_token
      if (!token) return { ocrAvailable: false, verification: { datosVerificadosAuto: false } }

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mode: 'verify_receipt',
          imageBase64,
          expected: {
            fechaHoyIso: getFechaHoyCaracasIso(),
            cedula: receptorEsperado?.cedula_rif || '',
            telefono: receptorEsperado?.telefono || '',
            numeroCuenta: receptorEsperado?.numero_cuenta || '',
            identificadorCrypto: receptorEsperado?.identificador_crypto || '',
            referencia: numeroReferencia
          }
        })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.ok) {
        return { ocrAvailable: false, verification: { datosVerificadosAuto: false } }
      }
      return {
        ocrAvailable: Boolean(data.ocrAvailable),
        verification: data.verification || { datosVerificadosAuto: false }
      }
    } catch {
      return { ocrAvailable: false, verification: { datosVerificadosAuto: false } }
    }
  }

  async function enviarComprobantePago({ planId, ciclo, metodoId, numeroReferencia, archivo }) {
    if (!isOnline.value) {
      return { ok: false, error: 'OFFLINE', message: 'Necesitas conexión a internet.' }
    }
    const refClean = String(numeroReferencia || '').trim()
    if (refClean.length < 4) {
      return { ok: false, error: 'INVALID_REFERENCE', message: 'Ingresa el número de referencia (mínimo 4 dígitos).' }
    }
    if (!archivo) {
      return { ok: false, error: 'MISSING_FILE', message: 'Adjunta la captura o comprobante del pago.' }
    }
    if (archivo.size > 5 * 1024 * 1024) {
      return { ok: false, error: 'FILE_TOO_LARGE', message: 'El comprobante no puede superar 5 MB.' }
    }
    const allowedMime = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedMime.includes(archivo.type)) {
      return { ok: false, error: 'INVALID_MIME', message: 'Solo se permiten imágenes JPG, PNG o WebP.' }
    }

    procesando.value = true
    try {
      const proveedor = mapMetodoToBackendProvider(metodoId)
      const receptor = configCobro.value?.[proveedor] || {}
      const imageDataUrl = await fileToDataUrl(archivo)
      const ocrResult = await preVerificarCapturaOCR(imageDataUrl, receptor, refClean)

      if (!isSupabaseConfigured() || !supabase) {
        return { ok: false, error: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase no está configurado.' }
      }

      const { data: sessionData } = await supabase.auth.getSession()
      const uid = sessionData?.session?.user?.id || authStore.user?.uid
      if (!uid) {
        return { ok: false, error: 'UNAUTHORIZED', message: 'Inicia sesión para enviar el comprobante.' }
      }

      const ext = archivo.type === 'image/png' ? 'png' : archivo.type === 'image/webp' ? 'webp' : 'jpg'
      const storagePath = `${uid}/${Date.now()}_${refClean.replace(/[^a-zA-Z0-9_-]/g, '')}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('wanter-comprobantes')
        .upload(storagePath, archivo, { contentType: archivo.type, upsert: false })

      if (uploadErr) {
        return {
          ok: false,
          error: 'UPLOAD_FAILED',
          message: uploadErr.message || 'No se pudo subir la captura. Verifica permisos de Storage.'
        }
      }

      const submitRes = await callCheckoutFunction({
        action: 'submit_manual_proof',
        planId,
        ciclo,
        proveedor,
        numeroReferencia: refClean,
        comprobantePath: storagePath,
        ocrAvailable: ocrResult.ocrAvailable,
        verificacion: ocrResult.verification
      })

      if (submitRes?.ok && submitRes.payment) {
        pagosRecientes.value = [submitRes.payment, ...pagosRecientes.value].slice(0, 5)
      }

      return submitRes
    } catch (err) {
      return {
        ok: false,
        error: 'SUBMIT_ERROR',
        message: err?.message || 'Error al enviar el comprobante.'
      }
    } finally {
      procesando.value = false
    }
  }

  async function iniciarPago({ planId, ciclo, metodoId, returnUrl }) {
    if (!isOnline.value) {
      return { ok: false, error: 'OFFLINE', message: 'Necesitas conexión a internet.' }
    }
    procesando.value = true
    try {
      const proveedor = mapMetodoToBackendProvider(metodoId)
      const data = await callCheckoutFunction({
        action: 'create',
        planId,
        ciclo,
        proveedor,
        returnUrl: returnUrl || `${window.location.protocol}//${window.location.host}/dashboard/suscripcion`
      })
      if (data?.ok && data.order) {
        ultimaOrden.value = data.order
      }
      return data
    } catch (err) {
      return {
        ok: false,
        error: 'NETWORK_ERROR',
        message: err?.message || 'No se pudo conectar con la pasarela.'
      }
    } finally {
      procesando.value = false
    }
  }

  return {
    cargando,
    procesando,
    statusLoaded,
    suscripcionActual,
    pagosRecientes,
    configCobro,
    providersConfigured,
    ultimaOrden,
    cargarEstadoSuscripcion,
    enviarComprobantePago,
    iniciarPago
  }
}
