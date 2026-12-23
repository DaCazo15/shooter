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

import { useNotificaciones, getLocalDateIso } from '../src/composables/useNotificaciones'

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

  it('alterna estado de alertas como interruptor rojo/verde al conceder permisos y apagar', async () => {
    const store = useNotificaciones()
    localStorage.removeItem('wanter_alertas_dispositivo')
    store.alertasActivas.value = false

    const requestPermissionMock = vi.fn().mockResolvedValue('granted')
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: requestPermissionMock
    })

    const onRes = await store.toggleAlertasDispositivo()
    expect(onRes).toEqual({ active: true, reason: 'enabled' })
    expect(store.alertasActivas.value).toBe(true)

    const offRes = await store.toggleAlertasDispositivo()
    expect(offRes).toEqual({ active: false, reason: 'disabled' })
    expect(store.alertasActivas.value).toBe(false)

    vi.unstubAllGlobals()
  })

  it('detecta entregas programadas para hoy sin duplicarlas el mismo día', async () => {
    const store = useNotificaciones()
    const hoyIso = getLocalDateIso()
    localStorage.removeItem(`wanter_entrega_notificada_${hoyIso}_ped_hoy_1`)

    const pedidos = [
      {
        id: 'ped_hoy_1',
        clienteNombre: 'Lucía Pérez',
        descripcion: 'Torta marmoleada 1kg',
        fechaEntrega: hoyIso,
        estadoTaller: 'en_proceso'
      },
      {
        id: 'ped_entregado_1',
        clienteNombre: 'Pedro Ruiz',
        descripcion: 'Ya entregado',
        fechaEntrega: hoyIso,
        estadoTaller: 'entregado'
      }
    ]

    const firstCount = await store.verificarRecordatoriosHoy({ pedidosList: pedidos })
    expect(firstCount).toBe(1)
    expect(store.notificaciones.value).toHaveLength(1)
    expect(store.notificaciones.value[0].tipo).toBe('entrega_hoy')
    expect(store.notificaciones.value[0].titulo).toContain('Lucía Pérez')

    const secondCount = await store.verificarRecordatoriosHoy({ pedidosList: pedidos })
    expect(secondCount).toBe(0)
    expect(store.notificaciones.value).toHaveLength(1)
  })
})
