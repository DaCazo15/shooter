<script setup>
import { computed } from 'vue'
import { useCmdStore } from '../../stores/cmdStore'
import { useCartStore } from '../../stores/cartStore'
import { useWhatsApp } from '../../composables/useWhatsApp'
import { buildPublicStoreLinks, isWanterzHost } from '../../utils/subdomain'

const cmdStore = useCmdStore()
const cartStore = useCartStore()
const { contactarWhatsApp } = useWhatsApp()
const storeLinks = computed(() => buildPublicStoreLinks(cmdStore.subdominio || cmdStore.tituloSitio))
const enDominioWanterz = computed(() => isWanterzHost())
</script>

<template>
  <header class="bg-store-surface/85 backdrop-blur-md border-b border-store-border sticky top-0 z-30">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <span class="font-serif-title text-lg sm:text-xl font-bold tracking-tight text-store-ink truncate block">
          {{ cmdStore.tituloSitio || 'Mi Tienda' }}
        </span>
      </div>

      <div class="flex items-center gap-4">
        <a
          href="#catalogo"
          class="text-xs font-bold text-gray-700 hover:text-store-primary transition hidden sm:inline-block"
        >
          Catálogo
        </a>
        <a
          v-if="enDominioWanterz"
          :href="storeLinks.linktreeUrl"
          class="text-xs font-bold text-gray-700 hover:text-store-primary transition hidden sm:inline-block"
        >
          Enlaces &amp; Redes
        </a>
        <router-link
          v-else
          :to="{ name: 'public-linktree', params: { subdominio: storeLinks.slug } }"
          class="text-xs font-bold text-gray-700 hover:text-store-primary transition hidden sm:inline-block"
        >
          Enlaces &amp; Redes
        </router-link>
        <button
          v-if="cmdStore.tipoSitio === 'ecommerce'"
          type="button"
          data-testid="navbar-cart-btn"
          @click="cartStore.abrirDrawer()"
          class="relative px-3.5 py-2 bg-store-surface-alt hover:bg-store-border text-store-ink text-xs font-bold rounded-full border border-store-border transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-cart3 text-sm text-store-primary"></i>
          <span class="hidden sm:inline">Carrito</span>
          <span
            v-if="cartStore.totalItems > 0"
            data-testid="navbar-cart-count"
            class="min-w-5 h-5 px-1.5 rounded-full bg-store-primary text-white text-[10px] font-extrabold inline-flex items-center justify-center"
          >
            {{ cartStore.totalItems }}
          </span>
        </button>

        <button
          @click="contactarWhatsApp()"
          class="px-4 py-2 bg-store-primary hover:bg-store-primary-hover text-white text-xs font-bold rounded-full shadow-sm transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-whatsapp"></i> Contactar
        </button>
      </div>
    </div>
  </header>
</template>
