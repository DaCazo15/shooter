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

  it('construye el mensaje estructurado de compra por WhatsApp con variantes y código', () => {
    const msg = construirMensajeCompraWhatsApp({
      tituloSitio: 'Wanter Atelier',
      codigoPedido: 'WNT-9042',
      items: [
        { titulo: 'Pulsera Perlas', variante: 'Dorado', precio: 12, cantidad: 2 },
        { titulo: 'Collar Sol', precio: 18, cantidad: 1 }
      ],
      total: 42,
      nombreCliente: 'Ana Pérez',
      notaEntrega: 'Entrega centro'
    })

    expect(msg).toContain('Wanter Atelier')
    expect(msg).toContain('#WNT-9042')
    expect(msg).toContain('2x Pulsera Perlas [Dorado] ($12.00 c/u) = $24.00')
    expect(msg).toContain('Total del pedido: $42.00')
    expect(msg).toContain('Cliente: Ana Pérez')
    expect(msg).toContain('Entrega / Nota: Entrega centro')
  })

  it('respeta límite de stock máximo entre variantes del mismo producto', () => {
    const cart = useCartStore()
    cart.setTiendaActiva('mi-tienda')

    const agotado = cart.agregarProducto({ id: 'p0', titulo: 'Agotado', precio: 10, stock: 0 }, 1)
    expect(agotado.ok).toBe(false)
    expect(agotado.reason).toBe('agotado')

    const prod = { id: 'p3', titulo: 'Vela', precio: 11, stock: 3 }
    expect(cart.agregarProducto(prod, 2, 'Vainilla').ok).toBe(true)
    const capRes = cart.agregarProducto(prod, 2, 'Canela')
    expect(capRes.ok).toBe(true)
    expect(capRes.capped).toBe(true)
    expect(cart.totalCantidadProducto('p3')).toBe(3)

    const bloqueado = cart.agregarProducto(prod, 1, 'Lavanda')
    expect(bloqueado.ok).toBe(false)
    expect(bloqueado.reason).toBe('sin_stock_disponible')
  })
})
