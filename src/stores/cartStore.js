import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export function buildCartItemKey(productoId, variante = '') {
  const varClean = String(variante || '').trim()
  return varClean ? `${productoId}::${varClean}` : String(productoId)
}

function parseStockLimite(stock) {
  if (stock === undefined || stock === null || stock === '') return null
  const num = Number(stock)
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : null
}

export const useCartStore = defineStore('cart', () => {
  const tiendaActiva = ref('wanter')
  const carritosPorTienda = ref({})
  const drawerAbierto = ref(false)

  const setTiendaActiva = (clave) => {
    const normalizada = String(clave || 'wanter').toLowerCase().trim() || 'wanter'
    tiendaActiva.value = normalizada
    if (!Array.isArray(carritosPorTienda.value[normalizada])) {
      carritosPorTienda.value[normalizada] = []
    }
  }

  const items = computed(() => carritosPorTienda.value[tiendaActiva.value] || [])

  const totalItems = computed(() =>
    items.value.reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0)
  )

  const subtotal = computed(() =>
    items.value.reduce(
      (acc, item) => acc + (Number(item.precio) || 0) * (Number(item.cantidad) || 0),
      0
    )
  )

  const totalCantidadProducto = (productoId) =>
    items.value
      .filter((item) => item.id === productoId)
      .reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0)

  const cantidadDe = (productoId, variante = '') => {
    const key = buildCartItemKey(productoId, variante)
    const found = items.value.find((item) => (item.key || item.id) === key)
    return found ? Number(found.cantidad) || 0 : 0
  }

  const asegurarLista = () => {
    if (!Array.isArray(carritosPorTienda.value[tiendaActiva.value])) {
      carritosPorTienda.value[tiendaActiva.value] = []
    }
    return carritosPorTienda.value[tiendaActiva.value]
  }

  const agregarProducto = (producto, cantidad = 1, variante = '') => {
    if (!producto || !producto.id) return { ok: false, reason: 'invalid' }

    const stockMax = parseStockLimite(producto.stock)
    if (stockMax !== null && stockMax <= 0) {
      return { ok: false, reason: 'agotado', disponible: 0 }
    }

    const lista = asegurarLista()
    const varClean = String(variante || '').trim()
    const itemKey = buildCartItemKey(producto.id, varClean)
    const existente = lista.find((item) => (item.key || item.id) === itemKey)
    const incrementoSolicitado = Math.max(1, Number(cantidad) || 1)

    let incrementoAplicado = incrementoSolicitado
    let capped = false

    if (stockMax !== null) {
      const enCarritoTotal = totalCantidadProducto(producto.id)
      const restante = Math.max(0, stockMax - enCarritoTotal)
      if (restante <= 0) {
        return { ok: false, reason: 'sin_stock_disponible', disponible: stockMax }
      }
      if (incrementoSolicitado > restante) {
        incrementoAplicado = restante
        capped = true
      }
    }

    if (existente) {
      existente.cantidad += incrementoAplicado
      if (stockMax !== null) existente.stock = stockMax
    } else {
      lista.push({
        key: itemKey,
        id: producto.id,
        titulo: producto.titulo || producto.nombre || 'Producto',
        precio: Number(producto.precio) || 0,
        imagen: producto.imagen || '',
        categoria: producto.categoria || '',
        variante: varClean,
        stock: stockMax,
        cantidad: incrementoAplicado
      })
    }

    return { ok: true, capped }
  }

  const actualizarCantidad = (itemKeyOrId, nuevaCantidad) => {
    const lista = asegurarLista()
    const idx = lista.findIndex((item) => (item.key || item.id) === itemKeyOrId)
    if (idx === -1) return { ok: false }

    const qty = Math.floor(Number(nuevaCantidad) || 0)
    if (qty <= 0) {
      lista.splice(idx, 1)
      return { ok: true, removed: true }
    }

    const target = lista[idx]
    const stockMax = parseStockLimite(target.stock)
    if (stockMax !== null) {
      const otrasVariantesQty = lista
        .filter((item, i) => i !== idx && item.id === target.id)
        .reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0)
      const maxPermitido = Math.max(0, stockMax - otrasVariantesQty)
      if (qty > maxPermitido) {
        target.cantidad = maxPermitido
        return { ok: true, capped: true, maxPermitido }
      }
    }

    target.cantidad = qty
    return { ok: true, capped: false }
  }

  const eliminarProducto = (itemKeyOrId) => {
    const lista = asegurarLista()
    carritosPorTienda.value[tiendaActiva.value] = lista.filter(
      (item) => (item.key || item.id) !== itemKeyOrId
    )
  }

  const vaciarCarrito = () => {
    carritosPorTienda.value[tiendaActiva.value] = []
  }

  const abrirDrawer = () => {
    drawerAbierto.value = true
  }

  const cerrarDrawer = () => {
    drawerAbierto.value = false
  }

  const toggleDrawer = () => {
    drawerAbierto.value = !drawerAbierto.value
  }

  return {
    tiendaActiva,
    carritosPorTienda,
    drawerAbierto,
    items,
    totalItems,
    subtotal,
    totalCantidadProducto,
    cantidadDe,
    setTiendaActiva,
    agregarProducto,
    actualizarCantidad,
    eliminarProducto,
    vaciarCarrito,
    abrirDrawer,
    cerrarDrawer,
    toggleDrawer
  }
}, {
  persist: {
    paths: ['carritosPorTienda']
  }
})
