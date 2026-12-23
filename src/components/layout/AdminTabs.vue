<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { useOfflineSync } from '../../composables/useOfflineSync'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const navItems = [
  { name: 'dashboard-calculadora', path: '/dashboard/calculadora', label: 'Calculadora de Costos', icon: 'bi bi-calculator-fill', requiresOnline: true },
  { name: 'dashboard-pedidos', path: '/dashboard/pedidos', label: 'Pedidos & Abonos', icon: 'bi bi-clipboard2-check-fill' },
  { name: 'dashboard-cuentas', path: '/dashboard/cuentas', label: 'Caja & Cuentas', icon: 'bi bi-wallet2' },
  { name: 'dashboard-catalogo', path: '/dashboard/catalogo', label: 'Catálogo', icon: 'bi bi-grid-fill' },
  { name: 'dashboard-inventario', path: '/dashboard/inventario', label: 'Inventario', icon: 'bi bi-box-seam-fill' },
  { name: 'dashboard-clientes', path: '/dashboard/clientes', label: 'Clientes', icon: 'bi bi-people-fill' },
  { name: 'dashboard-agenda', path: '/dashboard/agenda', label: 'Agenda & To-Do', icon: 'bi bi-calendar2-check-fill' },
  { name: 'dashboard-taller', path: '/dashboard/taller', label: 'Taller', icon: 'bi bi-palette2' },
  { name: 'dashboard-builder', path: '/dashboard/builder', label: 'CMD Builder', icon: 'bi bi-window-stack', requiresOnline: true }
]

const isActive = (item) => {
  return route.name === item.name || route.path.startsWith(item.path)
}

const isLockedOffline = (item) => Boolean(item.requiresOnline && !isOnline.value)

const handleTabClick = (item) => {
  if (isLockedOffline(item)) {
    notifyOfflineRequired()
    return
  }
  router.push(item.path)
}
</script>

<template>
  <div class="hidden md:block bg-white border-b border-brand-border shadow-xs sticky top-16 z-30 overflow-x-auto">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <nav class="flex space-x-2 sm:space-x-4 py-3 min-w-max">
        <button
          v-for="item in navItems"
          :key="item.name"
          type="button"
          @click="handleTabClick(item)"
          :aria-disabled="isLockedOffline(item)"
          class="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer"
          :class="isLockedOffline(item)
            ? 'bg-zinc-200/80 text-zinc-400 grayscale'
            : isActive(item)
              ? 'bg-brand-primary text-white shadow-sm shadow-brand-primary/30 scale-[1.02]'
              : 'text-gray-600 hover:text-brand-primary hover:bg-brand-surface-alt'"
        >
          <i :class="item.icon" class="text-sm"></i>
          <span>{{ item.label }}</span>
          <i
            v-if="isLockedOffline(item)"
            class="bi bi-wifi-off text-[11px] opacity-85"
            title="Requiere conexión a internet"
          ></i>
          <i
            v-else-if="item.name === 'dashboard-builder' && !authStore.canUseCmd"
            class="bi bi-lock-fill text-[11px] opacity-80"
            title="Requiere teléfono y cédula (V, J, E)"
          ></i>
        </button>
      </nav>
    </div>
  </div>
</template>
