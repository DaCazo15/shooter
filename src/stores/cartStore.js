import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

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

  const cantidadDe = (productoId) => {
    const found = items.value.find((item) => item.id === productoId)
    return found ? Number(found.cantidad) || 0 : 0
  }

  const asegurarLista = () => {
    if (!Array.isArray(carritosPorTienda.value[tiendaActiva.value])) {
      carritosPorTienda.value[tiendaActiva.value] = []
    }
    return carritosPorTienda.value[tiendaActiva.value]
  }

  const agregarProducto = (producto, cantidad = 1) => {
    if (!producto || !producto.id) return
    const lista = asegurarLista()
    const existente = lista.find((item) => item.id === producto.id)
    const incremento = Math.max(1, Number(cantidad) || 1)

    if (existente) {
      existente.cantidad += incremento
    } else {
      lista.push({
        id: producto.id,
        titulo: producto.titulo || producto.nombre || 'Producto',
        precio: Number(producto.precio) || 0,
        imagen: producto.imagen || '',
        categoria: producto.categoria || '',
        cantidad: incremento
      })
    }
  }

  const actualizarCantidad = (productoId, nuevaCantidad) => {
    const lista = asegurarLista()
    const idx = lista.findIndex((item) => item.id === productoId)
    if (idx === -1) return

    const qty = Number(nuevaCantidad) || 0
    if (qty <= 0) {
      lista.splice(idx, 1)
    } else {
      lista[idx].cantidad = qty
    }
  }

  const eliminarProducto = (productoId) => {
    const lista = asegurarLista()
    carritosPorTienda.value[tiendaActiva.value] = lista.filter(
      (item) => item.id !== productoId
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
