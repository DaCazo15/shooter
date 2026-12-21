import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: vi.fn().mockResolvedValue({ display: 'denied' }),
    requestPermissions: vi.fn().mockResolvedValue({ display: 'denied' }),
    schedule: vi.fn().mockResolvedValue(undefined)
  }
}))

vi.mock('../src/utils/resolverUid', () => ({
  resolverUid: () => 'demo-user-1'
}))

import { usePedidos } from '../src/composables/usePedidos'

describe('usePedidos', () => {
  beforeEach(() => {
    vi.stubGlobal('confirm', () => true)
  })

  it('crea pedidos con anticipo 50% y acredita la cuenta si se pasa registrarMovimiento', async () => {
    const store = usePedidos()
    const registrarMov = vi.fn().mockResolvedValue(undefined)

    await store.crearPedido(
      {
        clienteNombre: 'Carlos',
        clienteTelefono: '+584121112233',
        descripcion: 'Pulsera cuero',
        total: 60,
        abonoInicial: 30,
        cuentaId: 'cuenta_1',
        estadoTaller: 'pendiente'
      },
      registrarMov
    )

    expect(store.pedidos.value).toHaveLength(1)
    expect(store.totalCobradoPedidos.value).toBe(30)
    expect(store.totalPorCobrar.value).toBe(30)
    expect(store.pedidosActivos.value).toBe(1)
    expect(registrarMov).toHaveBeenCalledWith({
      cuentaId: 'cuenta_1',
      tipo: 'ingreso',
      monto: 30,
      concepto: 'Anticipo pedido: Carlos',
      categoria: 'Abono de pedido'
    })
  })

  it('registra abonos adicionales y actualiza estado en taller', async () => {
    const store = usePedidos()
    await store.crearPedido({
      clienteNombre: 'Elena',
      descripcion: 'Velas',
      total: 50,
      abonoInicial: 25
    })

    const id = store.pedidos.value[0].id
    await store.registrarAbono(id, { monto: 25, nota: 'Saldo final' })
    await store.cambiarEstadoTaller(id, 'entregado')

    expect(store.totalPorCobrar.value).toBe(0)
    expect(store.pedidosActivos.value).toBe(0)
  })

  it('registra pedidos web por confirmar con código único y permite confirmarlos', async () => {
    window.localStorage.clear()
    const store = usePedidos()

    const res = await store.registrarPedidoWeb({
      storeUid: 'demo-user-1',
      clienteNombre: 'Sofía Web',
      clienteTelefono: '+584140001122',
      items: [{ id: 'p1', titulo: 'Vela', variante: 'Lavanda', precio: 11, cantidad: 2 }],
      nota: 'Envío expreso'
    })

    expect(res.codigo).toMatch(/^WNT-/)
    expect(store.pedidos.value[0].codigoPedido).toBe(res.codigo)
    expect(store.pedidos.value[0].porConfirmar).toBe(true)
    expect(store.pedidos.value[0].origen).toBe('web')
    expect(store.pedidos.value[0].descripcion).toContain('[Lavanda]')

    await store.confirmarPedidoWeb(res.id)
    expect(store.pedidos.value[0].porConfirmar).toBe(false)
    expect(store.pedidos.value[0].estadoTaller).toBe('en_proceso')
  })

  it('reserva stock al crear pedido web pendiente y lo restaura al eliminar el pedido no entregado', async () => {
    window.localStorage.setItem(
      'wanter_demo_catalogo_v1',
      JSON.stringify([{ id: 'franela_1', titulo: 'Franelas', stock: 6, precio: 15.75 }])
    )
    const store = usePedidos()

    const res = await store.registrarPedidoWeb({
      storeUid: 'demo-user-1',
      clienteNombre: 'Comprador Web',
      items: [{ id: 'franela_1', titulo: 'Franelas', precio: 15.75, cantidad: 2 }]
    })

    let cat = JSON.parse(window.localStorage.getItem('wanter_demo_catalogo_v1'))
    expect(cat[0].stock).toBe(4)

    await store.eliminarPedido(res.id)
    cat = JSON.parse(window.localStorage.getItem('wanter_demo_catalogo_v1'))
    expect(cat[0].stock).toBe(6)
  })
})
