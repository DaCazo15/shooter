import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('../src/config/supabase', () => ({
  supabase: null,
  isSupabaseConfigured: () => false
}))

vi.mock('../src/utils/platform', () => ({
  isNativeMobile: () => false,
  setStatusBarAppearance: () => {}
}))

vi.mock('../src/views/onboarding/IntroView.vue', () => ({ default: { template: '<div>Intro</div>' } }))
vi.mock('../src/views/auth/LoginView.vue', () => ({ default: { template: '<div>Login</div>' } }))
vi.mock('../src/views/dashboard/DashboardLayout.vue', () => ({
  default: { template: '<div><router-view /></div>' }
}))
vi.mock('../src/components/features/calculadora/CalculadoraComponent.vue', () => ({
  default: { template: '<div>Calc</div>' }
}))
vi.mock('../src/components/features/pedidos/PedidosComponent.vue', () => ({
  default: { template: '<div>Pedidos</div>' }
}))
vi.mock('../src/components/features/cmd/CmdComponent.vue', () => ({
  default: { template: '<div>Builder</div>' }
}))

vi.mock('../src/composables/useCopiloto', async () => {
  const { ref } = await import('vue')
  return {
    useCopiloto: () => ({
      mensajes: ref([]),
      cargando: ref(false),
      modoIA: ref('local'),
      obtenerDiagnostico: vi.fn(),
      detenerContexto: vi.fn(),
      enviarMensaje: vi.fn(),
      reiniciarConversacion: vi.fn()
    })
  }
})

import router from '../src/router'
import { useAuthStore } from '../src/stores/authStore'
import { useToast } from '../src/composables/useToast'
import { OFFLINE_INTERNET_REQUIRED_MSG, useOfflineSync } from '../src/composables/useOfflineSync'
import CopilotoComponent from '../src/components/copiloto/CopilotoComponent.vue'
import AdminTabs from '../src/components/layout/AdminTabs.vue'
import AgendaTodoList from '../src/components/features/agenda/AgendaTodoList.vue'
import { auditarRespuestaCalculadora } from '../src/services/calculadoraAiAuditor'

describe('offlineGating (funciones con IA / internet clausuradas sin conexión)', () => {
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

  it('bloquea la entrada a dashboard-builder y dashboard-calculadora si está sin conexión y muestra la notificación exacta', async () => {
    const authStore = useAuthStore()
    authStore.user = { uid: 'user-1', email: 'test@wanterz.com', businessName: 'Mi Taller' }
    authStore.isAuthenticated = true
    vi.spyOn(authStore, 'initAuth').mockResolvedValue()

    await router.push({ name: 'dashboard-pedidos' })
    expect(router.currentRoute.value.name).toBe('dashboard-pedidos')

    setOnlineState(false)

    await router.push({ name: 'dashboard-builder' }).catch(() => {})
    expect(router.currentRoute.value.name).toBe('dashboard-pedidos')

    await router.push({ name: 'dashboard-calculadora' }).catch(() => {})
    expect(router.currentRoute.value.name).toBe('dashboard-pedidos')

    const { toasts } = useToast()
    expect(toasts.value.filter((t) => t.message === OFFLINE_INTERNET_REQUIRED_MSG).length).toBeGreaterThanOrEqual(2)
  })

  it('pone en gris los botones de CMD Builder y Calculadora en AdminTabs y avisa al presionarlo offline', async () => {
    const authStore = useAuthStore()
    authStore.user = { uid: 'user-1', email: 'test@wanterz.com', businessName: 'Mi Taller' }
    authStore.isAuthenticated = true
    vi.spyOn(authStore, 'initAuth').mockResolvedValue()

    await router.push({ name: 'dashboard-pedidos' })
    const wrapper = mount(AdminTabs, {
      global: { plugins: [router] }
    })

    setOnlineState(false)
    await nextTick()

    const cmdBtn = wrapper.findAll('button').find((b) => b.text().includes('CMD Builder'))
    const calcBtn = wrapper.findAll('button').find((b) => b.text().includes('Calculadora de Costos'))
    expect(cmdBtn).toBeTruthy()
    expect(calcBtn).toBeTruthy()
    expect(cmdBtn.classes()).toContain('grayscale')
    expect(calcBtn.classes()).toContain('grayscale')

    await calcBtn.trigger('click')
    expect(router.currentRoute.value.name).toBe('dashboard-pedidos')
    expect(useToast().toasts.value.some((t) => t.message === OFFLINE_INTERNET_REQUIRED_MSG)).toBe(true)
  })

  it('inhabilita wanter AI al perder conexión y mantiene abierto el panel si ya estaba dentro hasta cerrarlo', async () => {
    const wrapper = mount(CopilotoComponent)

    const triggerBtn = () => wrapper.find('button[aria-label="Abrir wanter AI IA"]')

    // Abrir estando online
    await triggerBtn().trigger('click')
    expect(wrapper.find('aside[aria-label="Panel de wanter AI"]').exists()).toBe(true)

    // Perder conexión estando dentro: no expulsa, deshabilita interior y botón queda en gris
    setOnlineState(false)
    await nextTick()

    expect(wrapper.find('aside[aria-label="Panel de wanter AI"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="copiloto-offline-banner"]').exists()).toBe(true)
    expect(triggerBtn().classes()).toContain('grayscale')
    expect(wrapper.find('input[placeholder="Requiere conexión a internet..."]').attributes('disabled')).toBeDefined()

    // Salir del panel y verificar que ya no permite volver a entrar
    await wrapper.find('button[aria-label="Cerrar panel de wanter AI"]').trigger('click')
    expect(wrapper.find('aside[aria-label="Panel de wanter AI"]').exists()).toBe(false)

    await triggerBtn().trigger('click')
    expect(wrapper.find('aside[aria-label="Panel de wanter AI"]').exists()).toBe(false)
    expect(useToast().toasts.value.some((t) => t.message === OFFLINE_INTERNET_REQUIRED_MSG)).toBe(true)
  })

  it('pone en gris el botón Minuta IA de Agenda y bloquea auditoría IA de calculadora sin conexión', async () => {
    setOnlineState(false)

    const agendaWrapper = mount(AgendaTodoList, {
      props: { tareas: [], modoTablero: false }
    })
    const minutaBtn = agendaWrapper.find('[data-testid="agenda-record-btn"]')
    expect(minutaBtn.classes()).toContain('grayscale')

    const res = await auditarRespuestaCalculadora({
      step: 'extras',
      userText: 'gaste algo aproximado luego te digo',
      productType: 'unico',
      useRemoteAi: true
    })
    expect(res.valid).toBe(false)
    expect(res.offlineBlocked).toBe(true)
  })
})
