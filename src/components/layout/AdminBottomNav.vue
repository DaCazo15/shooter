<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { useOfflineSync } from '../../composables/useOfflineSync'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { isOnline, notifyOfflineRequired } = useOfflineSync()
const masAbierto = ref(false)

const primaryTabs = [
  { name: 'dashboard-calculadora', path: '/dashboard/calculadora', label: 'Costos', icon: 'bi-calculator-fill', requiresOnline: true },
  { name: 'dashboard-pedidos', path: '/dashboard/pedidos', label: 'Pedidos', icon: 'bi-clipboard2-check-fill' },
  { name: 'dashboard-cuentas', path: '/dashboard/cuentas', label: 'Caja', icon: 'bi-wallet2' },
  { name: 'dashboard-catalogo', path: '/dashboard/catalogo', label: 'Catálogo', icon: 'bi-grid-fill' }
]

const extraTabs = [
  { name: 'dashboard-agenda', path: '/dashboard/agenda', label: 'Agenda, Calendario & To-Do', icon: 'bi-calendar2-check-fill' },
  { name: 'dashboard-taller', path: '/dashboard/taller', label: 'Taller · Editor de Tarjetas', icon: 'bi-palette2' },
  { name: 'dashboard-inventario', path: '/dashboard/inventario', label: 'Inventario & Proveedores', icon: 'bi-box-seam-fill' },
  { name: 'dashboard-clientes', path: '/dashboard/clientes', label: 'Clientes', icon: 'bi-people-fill' },
  { name: 'dashboard-builder', path: '/dashboard/builder', label: 'Constructor Web & Linktree', icon: 'bi-window-stack', requiresOnline: true }
]

const isActive = (item) => route.name === item.name || route.path.startsWith(item.path)
const isExtraActive = () => extraTabs.some(isActive)
const isLockedOffline = (item) => Boolean(item.requiresOnline && !isOnline.value)

const handleExtraClick = (item) => {
  masAbierto.value = false
  if (isLockedOffline(item)) {
    notifyOfflineRequired()
    return
  }
  router.push(item.path)
}

const handlePrimaryClick = (item) => {
  masAbierto.value = false
  if (isLockedOffline(item)) {
    notifyOfflineRequired()
    return
  }
  router.push(item.path)
}
</script>

<template>
  <!-- Overlay del menú "Más" -->
  <div
    v-if="masAbierto"
    @click="masAbierto = false"
    class="fixed inset-0 bg-black/30 z-40 md:hidden"
  ></div>

  <!-- Menú flotante con módulos secundarios -->
  <div
    v-if="masAbierto"
    class="fixed bottom-20 right-4 left-4 bg-white rounded-2xl border border-brand-border shadow-2xl p-2 z-50 md:hidden space-y-1"
  >
    <button
      v-for="item in extraTabs"
      :key="item.name"
      type="button"
      :aria-disabled="isLockedOffline(item)"
      @click="handleExtraClick(item)"
      class="w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition cursor-pointer"
      :class="isLockedOffline(item)
        ? 'bg-zinc-100 text-zinc-400 grayscale'
        : isActive(item)
          ? 'bg-brand-primary text-white'
          : 'text-brand-ink hover:bg-brand-surface-alt'"
    >
      <i :class="['bi text-base', item.icon]"></i>
      <span class="flex-1">{{ item.label }}</span>
      <i
        v-if="isLockedOffline(item)"
        class="bi bi-wifi-off text-xs opacity-85"
      ></i>
      <i
        v-else-if="item.name === 'dashboard-builder' && !authStore.canUseCmd"
        class="bi bi-lock-fill text-xs opacity-75"
      ></i>
    </button>
  </div>

  <!-- Barra de navegación inferior móvil -->
  <nav
    aria-label="Navegación móvil"
    class="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-brand-border z-40 md:hidden pb-safe shadow-lg"
  >
    <div class="grid grid-cols-5 h-16">
      <button
        v-for="item in primaryTabs"
        :key="item.name"
        type="button"
        :aria-disabled="isLockedOffline(item)"
        @click="handlePrimaryClick(item)"
        class="flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition cursor-pointer"
        :class="isLockedOffline(item)
          ? 'text-zinc-400 bg-zinc-100/70 grayscale'
          : isActive(item)
            ? 'text-brand-primary'
            : 'text-gray-500'"
      >
        <i :class="['bi text-lg leading-none', isLockedOffline(item) ? 'bi-wifi-off' : item.icon]"></i>
        <span>{{ item.label }}</span>
      </button>

      <button
        type="button"
        @click="masAbierto = !masAbierto"
        class="flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition"
        :class="masAbierto || isExtraActive() ? 'text-brand-primary' : 'text-gray-500'"
      >
        <i class="bi bi-grid-3x3-gap-fill text-lg leading-none"></i>
        <span>Más</span>
      </button>
    </div>
  </nav>
</template>
