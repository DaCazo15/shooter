import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../src/config/supabase', () => ({
  supabase: null,
  isSupabaseConfigured: () => false
}))

vi.mock('../src/utils/platform', () => ({
  isNativeMobile: () => false
}))

import { useAuthStore } from '../src/stores/authStore'

describe('authStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('guarda preferencias al completar onboarding', () => {
    const authStore = useAuthStore()
    expect(authStore.onboardingCompletado).toBe(false)

    authStore.completarOnboarding({
      businessName: 'Atelier Sol',
      currency: 'EUR',
      currencySymbol: '€'
    })

    expect(authStore.onboardingCompletado).toBe(true)
    expect(authStore.user.businessName).toBe('Atelier Sol')
    expect(authStore.user.currency).toBe('EUR')
    expect(authStore.user.currencySymbol).toBe('€')
  })

  it('rechaza login cuando Supabase no está configurado y no está en modo demo', async () => {
    const authStore = useAuthStore()
    const ok = await authStore.login('a@b.com', '123456')

    expect(ok).toBe(false)
    expect(authStore.isAuthenticated).toBe(false)
    expect(authStore.errorMessage).toContain('Supabase')
  })

  it('limpia sesión y usuario al hacer logout', async () => {
    const authStore = useAuthStore()
    authStore.isAuthenticated = true
    authStore.user.uid = 'u123'
    authStore.user.businessName = 'Mi Taller'

    await authStore.logout()

    expect(authStore.isAuthenticated).toBe(false)
    expect(authStore.user.uid).toBe('')
    expect(authStore.user.businessName).toBe('Mi Negocio')
  })

  it('mantiene googleProviderEnabled desactivado cuando Supabase no está configurado', async () => {
    const authStore = useAuthStore()
    const enabled = await authStore.checkGoogleProvider()
    expect(enabled).toBe(false)
    expect(authStore.googleProviderEnabled).toBe(false)
  })

  it('habilita CMD solo cuando hay teléfono y cédula/RIF válida (V, J, E)', async () => {
    const authStore = useAuthStore()
    expect(authStore.canUseCmd).toBe(false)

    await authStore.updateProfile({
      phone: '+584141234567',
      documentType: 'V',
      documentNumber: '123'
    })
    expect(authStore.canUseCmd).toBe(false)

    await authStore.updateProfile({
      phone: '+584141234567',
      documentType: 'J',
      documentNumber: '40123456'
    })
    expect(authStore.canUseCmd).toBe(true)
  })
})
