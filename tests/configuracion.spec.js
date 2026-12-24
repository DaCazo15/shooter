import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const { mockInvoke, mockSignOut, mockUpdateUser } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
  mockSignOut: vi.fn(),
  mockUpdateUser: vi.fn()
}))

vi.mock('../src/config/supabase', () => ({
  isSupabaseConfigured: () => true,
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: null } })),
      getUser: vi.fn(async () => ({ data: { user: null } })),
      onAuthStateChange: vi.fn(),
      updateUser: mockUpdateUser,
      signOut: mockSignOut
    },
    functions: {
      invoke: mockInvoke
    },
    rpc: vi.fn(async () => ({ data: null, error: null })),
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: vi.fn(async () => ({ data: null })) })) })),
      upsert: vi.fn(async () => ({ error: null }))
    }))
  }
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() })
}))

import { useAuthStore } from '../src/stores/authStore'
import { useToast } from '../src/composables/useToast'
import { OFFLINE_INTERNET_REQUIRED_MSG, useOfflineSync } from '../src/composables/useOfflineSync'
import { writeCachedCollection, readCachedCollection, clearOfflineDataForTests } from '../src/utils/offlineSync'
import ConfiguracionComponent from '../src/components/features/configuracion/ConfiguracionComponent.vue'

describe('ConfiguracionComponent & deleteAccount', () => {
  const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine')

  function setOnlineState(online) {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => online
    })
    useOfflineSync().initOfflineListeners()
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
  }

  beforeEach(async () => {
    setActivePinia(createPinia())
    if (typeof localStorage !== 'undefined') localStorage.clear()
    await clearOfflineDataForTests()
    mockInvoke.mockReset()
    mockSignOut.mockReset().mockResolvedValue({ error: null })
    mockUpdateUser.mockReset().mockResolvedValue({ error: null })
    const { toasts, dismissToast } = useToast()
    for (const t of [...toasts.value]) dismissToast(t.id)
    setOnlineState(true)
  })

  afterEach(() => {
    if (originalOnLineDescriptor) {
      Object.defineProperty(Navigator.prototype, 'onLine', originalOnLineDescriptor)
    } else {
      delete navigator.onLine
    }
  })

  it('muestra las 4 pestañas nuevas sin el botón de Onboarding ni textos legales de tienda', () => {
    const wrapper = mount(ConfiguracionComponent, {
      global: { stubs: ['router-link'] }
    })

    expect(wrapper.find('[data-testid="settings-tab-general"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="settings-tab-seguridad"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="settings-tab-legal"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="settings-tab-cuenta"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Ir al Intro / Onboarding')
    expect(wrapper.text()).not.toContain('Modo demo:')
  })

  it('inhabilita eliminar cuenta y cambiar contraseña en gris cuando no hay conexión', async () => {
    const wrapper = mount(ConfiguracionComponent, {
      global: { stubs: ['router-link'] }
    })

    await wrapper.find('[data-testid="settings-tab-cuenta"]').trigger('click')
    setOnlineState(false)
    await nextTick()

    const deleteBtn = wrapper.find('[data-testid="settings-delete-account-open-btn"]')
    expect(deleteBtn.classes()).toContain('grayscale')
    await deleteBtn.trigger('click')
    expect(wrapper.find('[data-testid="settings-delete-confirm-input"]').exists()).toBe(false)
    expect(useToast().toasts.value.some((t) => t.message === OFFLINE_INTERNET_REQUIRED_MSG)).toBe(true)

    await wrapper.find('[data-testid="settings-tab-seguridad"]').trigger('click')
    const passBtn = wrapper.find('[data-testid="settings-change-password-btn"]')
    expect(passBtn.classes()).toContain('grayscale')
  })

  it('elimina la cuenta en Supabase mediante Edge Function y limpia caché offline del usuario', async () => {
    const authStore = useAuthStore()
    const uid = '11111111-1111-4111-8111-111111111111'
    authStore.user = { ...authStore.user, uid, email: 'owner@wanterz.com', businessName: 'Luna Taller' }
    authStore.isAuthenticated = true
    authStore.onboardingCompletado = true

    await writeCachedCollection(uid, 'catalogo', [{ id: 'p1', titulo: 'Vela' }])
    mockInvoke.mockResolvedValue({ data: { ok: true }, error: null })

    const wrapper = mount(ConfiguracionComponent, {
      global: { stubs: ['router-link'] }
    })

    await wrapper.find('[data-testid="settings-tab-cuenta"]').trigger('click')
    await wrapper.find('[data-testid="settings-delete-account-open-btn"]').trigger('click')

    const confirmBtn = wrapper.find('[data-testid="settings-delete-confirm-btn"]')
    expect(confirmBtn.attributes('disabled')).toBeDefined()

    await wrapper.find('[data-testid="settings-delete-confirm-input"]').setValue('ELIMINAR')
    expect(wrapper.find('[data-testid="settings-delete-confirm-btn"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-testid="settings-delete-confirm-btn"]').trigger('click')

    await vi.waitFor(() => {
      expect(mockInvoke).toHaveBeenCalledWith('delete-account', {
        body: { confirmation: 'ELIMINAR' }
      })
      expect(authStore.isAuthenticated).toBe(false)
      expect(authStore.user.uid).toBe('')
    })
    expect(await readCachedCollection(uid, 'catalogo')).toEqual([])
  })
})
