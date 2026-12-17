import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid', () => ({
  resolverUid: () => 'demo-user-1'
}))

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: vi.fn().mockResolvedValue({ display: 'denied' }),
    requestPermissions: vi.fn().mockResolvedValue({ display: 'denied' }),
    schedule: vi.fn().mockResolvedValue(undefined)
  }
}))

vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    checkPermissions: vi.fn().mockResolvedValue({ receive: 'denied' }),
    requestPermissions: vi.fn().mockResolvedValue({ receive: 'denied' }),
    register: vi.fn().mockResolvedValue(undefined),
    createChannel: vi.fn().mockResolvedValue(undefined),
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn() })
  }
}))

import { useNotificaciones } from '../src/composables/useNotificaciones'

describe('useNotificaciones', () => {
  beforeEach(() => {
    const store = useNotificaciones()
    store.notificaciones.value = []
  })

  it('crea notificaciones, cuenta no leídas y permite marcar como leídas', async () => {
    const store = useNotificaciones()

    await store.crearNotificacion({
      tipo: 'stock_bajo',
      titulo: 'Stock crítico',
      mensaje: 'Quedan 2 metros de cinta.',
      enlace: '/dashboard/inventario'
    })
    await store.crearNotificacion({
      tipo: 'pedido_listo',
      titulo: 'Pedido listo',
      mensaje: 'Entregar a María.',
      enlace: '/dashboard/pedidos'
    })

    expect(store.notificaciones.value).toHaveLength(2)
    expect(store.noLeidasCount.value).toBe(2)

    await store.marcarComoLeida(store.notificaciones.value[0].id)
    expect(store.noLeidasCount.value).toBe(1)

    await store.marcarTodasLeidas()
    expect(store.noLeidasCount.value).toBe(0)

    await store.eliminarNotificacion(store.notificaciones.value[0].id)
    expect(store.notificaciones.value).toHaveLength(1)
  })
})
