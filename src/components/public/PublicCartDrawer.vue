<script setup>
import { ref } from 'vue'
import { useCartStore } from '../../stores/cartStore'
import { useWhatsApp } from '../../composables/useWhatsApp'
import { usePedidos } from '../../composables/usePedidos'

const props = defineProps({
  ownerUid: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['pedido-creado'])

const cartStore = useCartStore()
const { finalizarCompraWhatsApp } = useWhatsApp()
const { registrarPedidoWeb } = usePedidos()

const nombreCliente = ref('')
const telefonoCliente = ref('')
const notaEntrega = ref('')
const procesando = ref(false)
const pedidoGenerado = ref(null)

const puedeSumarItem = (item) => {
  if (item.stock === null || item.stock === undefined) return true
  return cartStore.totalCantidadProducto(item.id) < Number(item.stock)
}

const handleComprarPorWhatsApp = async () => {
  if (cartStore.items.length === 0 || procesando.value) return
  procesando.value = true

  const itemsSnapshot = cartStore.items.map(i => ({ ...i }))
  const totalSnapshot = cartStore.subtotal
  let codigoPedido = ''

  try {
    const res = await registrarPedidoWeb({
      storeUid: props.ownerUid,
      clienteNombre: nombreCliente.value,
      clienteTelefono: telefonoCliente.value,
      items: itemsSnapshot,
      nota: notaEntrega.value
    })
    codigoPedido = res?.codigo || ''
    if (codigoPedido) {
      pedidoGenerado.value = { codigo: codigoPedido, total: totalSnapshot }
    }
    emit('pedido-creado', res)
  } catch (err) {
    console.warn('No se pudo pre-registrar el pedido web:', err?.message || err)
  } finally {
    finalizarCompraWhatsApp({
      items: itemsSnapshot,
      total: totalSnapshot,
      codigoPedido,
      nombreCliente: nombreCliente.value,
      notaEntrega: notaEntrega.value
    })
    cartStore.vaciarCarrito()
    procesando.value = false
  }
}
</script>

<template>
  <div>
    <div
      v-if="cartStore.drawerAbierto"
      @click="cartStore.cerrarDrawer()"
      class="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
    ></div>

    <aside
      v-if="cartStore.drawerAbierto"
      aria-label="Carrito de compras"
      data-testid="public-cart-drawer"
      class="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-store-surface shadow-2xl border-l border-store-border flex flex-col"
    >
      <div class="px-5 py-4 border-b border-store-border flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-store-surface-alt text-store-primary flex items-center justify-center">
            <i class="bi bi-bag-check-fill text-base"></i>
          </div>
          <div>
            <h3 class="font-serif-title font-bold text-base text-store-ink">Tu Carrito</h3>
            <p class="text-[11px] text-gray-500">
              {{ cartStore.totalItems }} {{ cartStore.totalItems === 1 ? 'producto' : 'productos' }}
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="cartStore.cerrarDrawer()"
          aria-label="Cerrar carrito"
          class="p-2 rounded-xl text-gray-400 hover:text-store-ink hover:bg-store-bg transition cursor-pointer"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-5 space-y-3">
        <div
          v-if="pedidoGenerado"
          data-testid="web-order-created-banner"
          class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1"
        >
          <p class="text-xs font-bold flex items-center gap-1.5">
            <i class="bi bi-check-circle-fill text-emerald-600"></i>
            <span>Pedido #{{ pedidoGenerado.codigo }} registrado por confirmar</span>
          </p>
          <p class="text-[11px] text-emerald-800">
            Se abrió WhatsApp con tu resumen (${{ Number(pedidoGenerado.total || 0).toFixed(2) }}). Confírmalo directo en el chat con el taller.
          </p>
        </div>

        <div v-if="cartStore.items.length === 0" class="text-center py-16 space-y-2">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-store-surface-alt text-store-primary flex items-center justify-center text-xl">
            <i class="bi bi-cart"></i>
          </div>
          <p class="text-sm font-bold text-store-ink">Tu carrito está vacío</p>
          <p class="text-xs text-gray-500">Agrega productos del catálogo para hacer tu pedido por WhatsApp.</p>
        </div>

        <div
          v-for="item in cartStore.items"
          :key="item.key || item.id"
          class="flex items-center gap-3 p-3 rounded-2xl border border-store-border bg-store-bg/60"
        >
          <img
            v-if="item.imagen"
            :src="item.imagen"
            :alt="item.titulo"
            class="w-14 h-14 rounded-xl object-cover shrink-0 bg-gray-100"
          />
          <div
            v-else
            class="w-14 h-14 rounded-xl bg-store-surface-alt text-store-primary flex items-center justify-center shrink-0"
          >
            <i class="bi bi-bag"></i>
          </div>

          <div class="flex-1 min-w-0">
            <h4 class="text-xs font-bold text-store-ink truncate">{{ item.titulo }}</h4>
            <p v-if="item.variante" class="text-[10px] font-semibold text-store-primary">
              Opción: {{ item.variante }}
            </p>
            <p class="text-[11px] text-gray-500">${{ Number(item.precio || 0).toFixed(2) }} c/u</p>

            <div class="flex items-center gap-2 mt-2">
              <button
                type="button"
                @click="cartStore.actualizarCantidad(item.key || item.id, item.cantidad - 1)"
                aria-label="Restar cantidad"
                class="w-6 h-6 rounded-lg border border-store-border bg-store-surface text-xs font-bold text-store-ink hover:bg-store-surface-alt cursor-pointer"
              >
                -
              </button>
              <span class="text-xs font-bold text-store-ink min-w-5 text-center">{{ item.cantidad }}</span>
              <button
                type="button"
                :disabled="!puedeSumarItem(item)"
                @click="cartStore.actualizarCantidad(item.key || item.id, item.cantidad + 1)"
                aria-label="Sumar cantidad"
                class="w-6 h-6 rounded-lg border border-store-border bg-store-surface text-xs font-bold text-store-ink hover:bg-store-surface-alt cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                +
              </button>
              <span v-if="item.stock !== null && item.stock !== undefined" class="text-[10px] text-gray-400">
                (máx. {{ item.stock }})
              </span>
            </div>
          </div>

          <div class="text-right space-y-2 shrink-0">
            <p class="text-xs font-black text-store-ink">
              ${{ (Number(item.precio || 0) * Number(item.cantidad || 0)).toFixed(2) }}
            </p>
            <button
              type="button"
              @click="cartStore.eliminarProducto(item.key || item.id)"
              aria-label="Quitar producto"
              class="text-xs text-red-400 hover:text-red-600 cursor-pointer"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>

      <div v-if="cartStore.items.length > 0" class="p-5 border-t border-store-border bg-store-surface space-y-3">
        <div class="grid grid-cols-1 gap-2">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              v-model="nombreCliente"
              type="text"
              placeholder="Tu nombre (opcional)"
              class="w-full px-3 py-2 text-xs bg-store-bg border border-store-border rounded-xl focus:outline-none focus:ring-2 focus:ring-store-primary"
            />
            <input
              v-model="telefonoCliente"
              type="text"
              placeholder="Tu WhatsApp (opcional)"
              class="w-full px-3 py-2 text-xs bg-store-bg border border-store-border rounded-xl focus:outline-none focus:ring-2 focus:ring-store-primary"
            />
          </div>
          <input
            v-model="notaEntrega"
            type="text"
            placeholder="Dirección o nota de entrega (opcional)"
            class="w-full px-3 py-2 text-xs bg-store-bg border border-store-border rounded-xl focus:outline-none focus:ring-2 focus:ring-store-primary"
          />
        </div>

        <div class="flex items-center justify-between pt-1">
          <span class="text-xs font-semibold text-gray-600">Total estimado</span>
          <span class="text-lg font-black text-store-ink">${{ cartStore.subtotal.toFixed(2) }}</span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="cartStore.vaciarCarrito()"
            class="px-3.5 py-2.5 rounded-xl border border-store-border text-xs font-bold text-gray-600 hover:bg-store-bg transition cursor-pointer"
          >
            Vaciar
          </button>
          <button
            type="button"
            data-testid="checkout-whatsapp-btn"
            :disabled="procesando"
            @click="handleComprarPorWhatsApp"
            class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <i :class="procesando ? 'bi bi-arrow-repeat animate-spin' : 'bi bi-whatsapp text-sm'"></i>
            <span>{{ procesando ? 'Registrando...' : 'Comprar por WhatsApp' }}</span>
          </button>
        </div>
      </div>
    </aside>
  </div>
</template>
