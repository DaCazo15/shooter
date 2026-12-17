<script setup>
import { useCmdStore } from '../../stores/cmdStore'
import { useWhatsApp } from '../../composables/useWhatsApp'

const cmdStore = useCmdStore()
const { contactarWhatsApp } = useWhatsApp()
</script>

<template>
  <header class="bg-store-surface/85 backdrop-blur-md border-b border-store-border sticky top-0 z-30">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <img
          :src="cmdStore.logoUrl || '/logo.png'"
          alt="Logo"
          class="w-8 h-8 rounded-lg object-contain shadow-xs"
        />
        <span class="font-serif-title text-xl font-bold tracking-tight text-store-ink">
          {{ cmdStore.tituloSitio || 'Wanter Atelier' }}
        </span>
      </div>

      <div class="flex items-center gap-4">
        <a
          href="#catalogo"
          class="text-xs font-bold text-gray-700 hover:text-store-primary transition hidden sm:inline-block"
        >
          Catálogo
        </a>
        <router-link
          :to="{ name: 'public-linktree', params: { subdominio: cmdStore.subdominio || 'wanter' } }"
          class="text-xs font-bold text-gray-700 hover:text-store-primary transition hidden sm:inline-block"
        >
          Enlaces &amp; Redes
        </router-link>
        <button
          @click="contactarWhatsApp()"
          class="px-4 py-2 bg-store-primary hover:bg-store-primary-hover text-white text-xs font-bold rounded-full shadow-sm transition flex items-center gap-1.5"
        >
          <i class="bi bi-whatsapp"></i> Contactar
        </button>
      </div>
    </div>
  </header>
</template>
