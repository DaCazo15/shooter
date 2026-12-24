<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { DEFAULT_AVATAR_URL } from '../../../utils/constants'
import { useOfflineSync } from '../../../composables/useOfflineSync'

defineProps({
  user: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['logout'])
const router = useRouter()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const menuLinks = [
  { to: '/dashboard/perfil', icon: 'bi-person-gear', label: 'Configurar Cuenta' },
  { to: '/dashboard/suscripcion', icon: 'bi-gem', label: 'Suscripción', requiresOnline: true },
  { to: '/dashboard/configuracion', icon: 'bi-gear', label: 'Configuración' }
]

const menuAbierto = ref(false)
const dropdownRef = ref(null)

const cerrarMenu = () => {
  menuAbierto.value = false
}

const handleMenuLinkClick = (item) => {
  cerrarMenu()
  if (item.requiresOnline && !isOnline.value) {
    notifyOfflineRequired()
    return
  }
  router.push(item.to)
}

const handleClickOutside = (event) => {
  if (menuAbierto.value && dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    cerrarMenu()
  }
}

const handleKeydown = (event) => {
  if (event.key === 'Escape' && menuAbierto.value) {
    cerrarMenu()
  }
}

const handleLogoutClick = () => {
  cerrarMenu()
  emit('logout')
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="dropdownRef" class="relative">
    <button
      type="button"
      @click="menuAbierto = !menuAbierto"
      :aria-expanded="menuAbierto"
      aria-haspopup="menu"
      class="h-10 flex items-center gap-2.5 pl-1.5 pr-3 rounded-full bg-brand-ink-soft hover:bg-brand-ink-border border border-brand-ink-border transition focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
    >
      <img
        :src="user.avatarUrl || DEFAULT_AVATAR_URL"
        alt="Avatar"
        class="w-7 h-7 rounded-full object-cover border border-brand-primary"
      />
      <span class="text-xs font-semibold text-brand-surface hidden sm:block max-w-30 truncate">
        {{ user.displayName || 'Mi Perfil' }}
      </span>
      <i class="bi bi-chevron-down text-[10px] text-gray-400"></i>
    </button>

    <div
      v-if="menuAbierto"
      role="menu"
      class="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl py-2 border border-brand-border text-brand-ink z-50 animate-in fade-in zoom-in-95 duration-100"
    >
      <div class="px-4 py-3 border-b border-brand-surface bg-brand-surface/70 rounded-t-2xl">
        <p class="text-xs text-gray-500">Sesión iniciada como</p>
        <p class="text-sm font-bold text-brand-ink truncate">{{ user.businessName || 'Wanter Atelier' }}</p>
        <p class="text-xs text-brand-primary truncate">{{ user.email }}</p>
      </div>

      <div class="py-1">
        <button
          v-for="item in menuLinks"
          :key="item.to"
          type="button"
          :aria-disabled="Boolean(item.requiresOnline && !isOnline)"
          @click="handleMenuLinkClick(item)"
          class="w-full text-left flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition cursor-pointer"
          :class="item.requiresOnline && !isOnline
            ? 'text-zinc-400 bg-zinc-50 grayscale'
            : 'text-gray-700 hover:bg-brand-surface-alt hover:text-brand-primary'"
        >
          <i :class="['bi text-sm', item.requiresOnline && !isOnline ? 'text-zinc-400' : 'text-brand-primary', item.icon]"></i>
          <span class="flex-1">{{ item.label }}</span>
          <i v-if="item.requiresOnline && !isOnline" class="bi bi-wifi-off text-[11px]"></i>
        </button>
      </div>

      <div class="border-t border-gray-100 pt-1 mt-1">
        <button
          type="button"
          @click="handleLogoutClick"
          class="w-full text-left flex items-center gap-3 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition"
        >
          <i class="bi bi-box-arrow-right text-sm"></i>
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </div>
  </div>
</template>
