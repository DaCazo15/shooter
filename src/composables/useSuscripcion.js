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
  return 'binance_pay'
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
        returnUrl: returnUrl || `${window.location.origin}/dashboard/suscripcion`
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
    providersConfigured,
    ultimaOrden,
    cargarEstadoSuscripcion,
    iniciarPago
  }
}
