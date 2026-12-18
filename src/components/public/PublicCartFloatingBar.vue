<script setup>
import { useCartStore } from '../../stores/cartStore'

const cartStore = useCartStore()
</script>

<template>
  <div
    v-if="cartStore.totalItems > 0 && !cartStore.drawerAbierto"
    data-testid="floating-cart-bar"
    class="fixed bottom-5 left-4 right-22 md:right-auto md:max-w-sm z-40"
  >
    <button
      type="button"
      @click="cartStore.abrirDrawer()"
      class="w-full px-4 py-3 rounded-2xl bg-store-ink text-store-bg shadow-2xl border border-white/15 flex items-center justify-between gap-3 hover:opacity-95 transition cursor-pointer"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-8 h-8 rounded-xl bg-store-primary text-white text-xs font-black flex items-center justify-center shrink-0">
          {{ cartStore.totalItems }}
        </span>
        <div class="text-left truncate">
          <p class="text-[11px] font-bold leading-tight">Ver carrito ({{ cartStore.totalItems }})</p>
          <p class="text-xs font-black leading-tight">${{ cartStore.subtotal.toFixed(2) }}</p>
        </div>
      </div>

      <span class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
        <i class="bi bi-whatsapp"></i> Finalizar
      </span>
    </button>
  </div>
</template>
