<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'

const route = useRoute()
const authStore = useAuthStore()
const masAbierto = ref(false)

const primaryTabs = [
  { name: 'dashboard-calculadora', path: '/dashboard/calculadora', label: 'Costos', icon: 'bi-calculator-fill' },
  { name: 'dashboard-pedidos', path: '/dashboard/pedidos', label: 'Pedidos', icon: 'bi-clipboard2-check-fill' },
  { name: 'dashboard-cuentas', path: '/dashboard/cuentas', label: 'Caja', icon: 'bi-wallet2' },
  { name: 'dashboard-catalogo', path: '/dashboard/catalogo', label: 'Catálogo', icon: 'bi-grid-fill' }
]

const extraTabs = [
  { name: 'dashboard-agenda', path: '/dashboard/agenda', label: 'Agenda, Calendario & To-Do', icon: 'bi-calendar2-check-fill' },
  { name: 'dashboard-taller', path: '/dashboard/taller', label: 'Taller · Editor de Tarjetas', icon: 'bi-palette2' },
  { name: 'dashboard-inventario', path: '/dashboard/inventario', label: 'Inventario & Proveedores', icon: 'bi-box-seam-fill' },
  { name: 'dashboard-clientes', path: '/dashboard/clientes', label: 'Clientes', icon: 'bi-people-fill' },
  { name: 'dashboard-builder', path: '/dashboard/builder', label: 'Constructor Web & Linktree', icon: 'bi-window-stack' }
]

const isActive = (item) => route.name === item.name || route.path.startsWith(item.path)
const isExtraActive = () => extraTabs.some(isActive)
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
    <router-link
      v-for="item in extraTabs"
      :key="item.name"
      :to="item.path"
      @click="masAbierto = false"
      class="flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition"
      :class="isActive(item)
        ? 'bg-brand-primary text-white'
        : 'text-brand-ink hover:bg-brand-surface-alt'"
    >
      <i :class="['bi text-base', item.icon]"></i>
      <span class="flex-1">{{ item.label }}</span>
      <i
        v-if="item.name === 'dashboard-builder' && !authStore.canUseCmd"
        class="bi bi-lock-fill text-xs opacity-75"
      ></i>
    </router-link>
  </div>

  <!-- Barra de navegación inferior móvil -->
  <nav
    aria-label="Navegación móvil"
    class="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-brand-border z-40 md:hidden pb-safe shadow-lg"
  >
    <div class="grid grid-cols-5 h-16">
      <router-link
        v-for="item in primaryTabs"
        :key="item.name"
        :to="item.path"
        @click="masAbierto = false"
        class="flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition"
        :class="isActive(item) ? 'text-brand-primary' : 'text-gray-500'"
      >
        <i :class="['bi text-lg leading-none', item.icon]"></i>
        <span>{{ item.label }}</span>
      </router-link>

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
