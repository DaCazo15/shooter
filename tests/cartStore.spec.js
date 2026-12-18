import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCartStore } from '../src/stores/cartStore'
import { construirMensajeCompraWhatsApp } from '../src/composables/useWhatsApp'

describe('cartStore & WhatsApp checkout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('agrega productos, actualiza cantidades y calcula subtotal por tienda', () => {
    const cart = useCartStore()
    cart.setTiendaActiva('mi-tienda')

    cart.agregarProducto({ id: 'p1', titulo: 'Pulsera Perlas', precio: 12 }, 2)
    cart.agregarProducto({ id: 'p2', titulo: 'Collar Sol', precio: 18 }, 1)

    expect(cart.totalItems).toBe(3)
    expect(cart.subtotal).toBe(42)

    cart.actualizarCantidad('p1', 1)
    expect(cart.totalItems).toBe(2)
    expect(cart.subtotal).toBe(30)

    cart.actualizarCantidad('p1', 0)
    expect(cart.items).toHaveLength(1)
    expect(cart.subtotal).toBe(18)
  })

  it('aísla carritos entre tiendas distintas', () => {
    const cart = useCartStore()
    cart.setTiendaActiva('tienda-a')
    cart.agregarProducto({ id: 'p1', titulo: 'Vela', precio: 10 }, 1)

    cart.setTiendaActiva('tienda-b')
    expect(cart.items).toHaveLength(0)

    cart.setTiendaActiva('tienda-a')
    expect(cart.totalItems).toBe(1)
  })

  it('construye el mensaje estructurado de compra por WhatsApp', () => {
    const msg = construirMensajeCompraWhatsApp({
      tituloSitio: 'Wanter Atelier',
      items: [
        { titulo: 'Pulsera Perlas', precio: 12, cantidad: 2 },
        { titulo: 'Collar Sol', precio: 18, cantidad: 1 }
      ],
      total: 42,
      nombreCliente: 'Ana Pérez',
      notaEntrega: 'Entrega centro'
    })

    expect(msg).toContain('Wanter Atelier')
    expect(msg).toContain('2x Pulsera Perlas ($12.00 c/u) = $24.00')
    expect(msg).toContain('Total del pedido: $42.00')
    expect(msg).toContain('Cliente: Ana Pérez')
    expect(msg).toContain('Entrega / Nota: Entrega centro')
  })
})
