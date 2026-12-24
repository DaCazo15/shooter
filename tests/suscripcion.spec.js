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
vi.mock('../src/components/features/pedidos/PedidosComponent.vue', () => ({
  default: { template: '<div>Pedidos</div>' }
}))
vi.mock('../src/components/features/calculadora/CalculadoraComponent.vue', () => ({
  default: { template: '<div>Calc</div>' }
}))

import router from '../src/router'
import { useAuthStore } from '../src/stores/authStore'
import { useToast } from '../src/composables/useToast'
import { OFFLINE_INTERNET_REQUIRED_MSG, useOfflineSync } from '../src/composables/useOfflineSync'
import NavbarProfileDropdown from '../src/components/layout/navbar/NavbarProfileDropdown.vue'
import SuscripcionComponent from '../src/components/features/suscripcion/SuscripcionComponent.vue'
import SuscripcionPasarelaComponent from '../src/components/features/suscripcion/SuscripcionPasarelaComponent.vue'

describe('Menú de perfil, Suscripción y Pasarela Binance/OKX', () => {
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

    const authStore = useAuthStore()
    authStore.user = {
      uid: 'user-1',
      email: 'owner@wanterz.com',
      displayName: 'Ana',
      businessName: 'Atelier Luna'
    }
    authStore.isAuthenticated = true
    vi.spyOn(authStore, 'initAuth').mockResolvedValue()
  })

  afterEach(() => {
    if (originalOnLineDescriptor) {
      Object.defineProperty(Navigator.prototype, 'onLine', originalOnLineDescriptor)
    } else {
      delete navigator.onLine
    }
  })

  it('muestra Configurar Cuenta, Suscripción y Configuración sin Abrir CMD y bloquea Suscripción offline', async () => {
    await router.push({ name: 'dashboard-pedidos' })
    const wrapper = mount(NavbarProfileDropdown, {
      props: {
        user: { displayName: 'Ana', businessName: 'Atelier Luna', email: 'owner@wanterz.com' }
      },
      global: { plugins: [router] }
    })

    await wrapper.find('button[aria-haspopup="menu"]').trigger('click')
    const menuText = wrapper.find('[role="menu"]').text()
    expect(menuText).toContain('Configurar Cuenta')
    expect(menuText).toContain('Suscripción')
    expect(menuText).toContain('Configuración')
    expect(menuText).not.toContain('Abrir CMD')

    setOnlineState(false)
    await nextTick()

    const subBtn = wrapper.findAll('[role="menu"] button').find((b) => b.text().includes('Suscripción'))
    expect(subBtn).toBeTruthy()
    expect(subBtn.classes()).toContain('grayscale')

    await subBtn.trigger('click')
    expect(router.currentRoute.value.name).toBe('dashboard-pedidos')
    expect(useToast().toasts.value.some((t) => t.message === OFFLINE_INTERNET_REQUIRED_MSG)).toBe(true)
  })

  it('renderiza plan actual y los 3 planes en línea con navegación hacia la pasarela y botón volver', async () => {
    await router.push({ name: 'dashboard-suscripcion' })
    const wrapper = mount(SuscripcionComponent, {
      global: { plugins: [router] }
    })

    expect(wrapper.find('[data-testid="suscripcion-back-btn"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="current-plan-card"]').text()).toContain('Plan Básico')
    expect(wrapper.find('[data-testid="plan-card-basico"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="plan-card-medio"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="plan-card-personalizado"]').exists()).toBe(true)

    const pushSpy = vi.spyOn(router, 'push')
    await wrapper.find('[data-testid="select-plan-basico"]').trigger('click')
    expect(pushSpy).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="select-plan-basico"]').text()).toBe('Plan Actual')

    await wrapper.find('[data-testid="select-plan-medio"]').trigger('click')
    expect(pushSpy).toHaveBeenCalledWith({
      name: 'dashboard-suscripcion-pago',
      query: { plan: 'medio', ciclo: 'mensual' }
    })
  })

  it('redirige fuera de la pasarela si se intenta abrir el plan gratuito', async () => {
    const replaceSpy = vi.spyOn(router, 'replace')
    await router.push({ name: 'dashboard-suscripcion-pago', query: { plan: 'basico', ciclo: 'mensual' } })
    mount(SuscripcionPasarelaComponent, {
      global: { plugins: [router] }
    })

    expect(replaceSpy).toHaveBeenCalledWith({ name: 'dashboard-suscripcion' })
  })

  it('muestra selector personalizado limitado a 3 filas con scroll y formulario de comprobante + referencia', async () => {
    await router.push({ name: 'dashboard-suscripcion-pago', query: { plan: 'medio', ciclo: 'mensual' } })
    const wrapper = mount(SuscripcionPasarelaComponent, {
      global: { plugins: [router] }
    })

    expect(wrapper.find('[data-testid="pasarela-back-btn"]').exists()).toBe(true)
    const trigger = wrapper.find('[data-testid="payment-method-select-trigger"]')
    expect(trigger.exists()).toBe(true)
    expect(trigger.text()).toContain('Pago Móvil')

    await trigger.trigger('click')
    const listbox = wrapper.find('[data-testid="payment-method-listbox"]')
    expect(listbox.exists()).toBe(true)
    expect(listbox.classes()).toContain('max-h-[192px]')
    expect(listbox.classes()).toContain('overflow-y-auto')

    expect(wrapper.find('[data-testid="payment-method-pago_movil"]').text()).toContain('Pago Móvil')
    expect(wrapper.find('[data-testid="payment-method-transferencia"]').text()).toContain('Transferencia Bancaria')
    expect(wrapper.find('[data-testid="payment-method-binance_pay"]').text()).toContain('Binance Pay')
    expect(wrapper.find('[data-testid="payment-method-okx_pay"]').text()).toContain('OKX Pay')
    expect(wrapper.find('[data-testid="payment-method-visa"]').text()).toContain('Visa')

    // El flujo manual muestra inputs de referencia y capture
    expect(wrapper.find('[data-testid="pasarela-referencia-input"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="pasarela-comprobante-input"]').exists()).toBe(true)

    // Al elegir Visa oculta el formulario de comprobante manual
    await wrapper.find('[data-testid="payment-method-visa"]').trigger('click')
    expect(wrapper.find('[data-testid="payment-method-listbox"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="pasarela-referencia-input"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="pasarela-submit-btn"]').text()).toContain('Pagar con Visa')

    const pushSpy = vi.spyOn(router, 'push')
    await wrapper.find('[data-testid="pasarela-back-btn"]').trigger('click')
    expect(pushSpy).toHaveBeenCalledWith({ name: 'dashboard-suscripcion' })
  })
})
