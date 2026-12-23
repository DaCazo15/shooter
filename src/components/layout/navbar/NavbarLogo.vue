<script setup>
import { computed } from 'vue'
import { useOfflineSync } from '../../../composables/useOfflineSync'

const { isOnline } = useOfflineSync()
const homeRoute = computed(() => (isOnline.value ? '/dashboard/calculadora' : '/dashboard/pedidos'))
</script>

<template>
  <router-link :to="homeRoute" class="flex items-center gap-3 group">
    <img
      src="/logo.png"
      alt="Wanter Logo"
      class="w-12 h-12 object-contain rounded-xl shadow-md group-hover:scale-105 transition transform"
    />
    <div>
      <span class="font-serif-title text-xl font-bold tracking-tight text-brand-surface block leading-none">
        Wanter
      </span>
      <span class="text-[10px] tracking-widest uppercase font-semibold text-brand-primary-light">
        Business Studio
      </span>
    </div>
  </router-link>
</template>
