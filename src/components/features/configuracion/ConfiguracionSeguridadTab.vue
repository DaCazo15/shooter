<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const nuevaPassword = ref('')
const confirmarPassword = ref('')
const cerrandoGlobal = ref(false)

const passwordValida = computed(() => {
  return nuevaPassword.value.length >= 6 && nuevaPassword.value === confirmarPassword.value
})

const handleCambiarPassword = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (nuevaPassword.value.length < 6) {
    toast.warning('La nueva contraseña debe tener al menos 6 caracteres')
    return
  }
  if (nuevaPassword.value !== confirmarPassword.value) {
    toast.warning('Las contraseñas no coinciden')
    return
  }

  const ok = await authStore.updatePassword(nuevaPassword.value)
  if (ok) {
    nuevaPassword.value = ''
    confirmarPassword.value = ''
    toast.success('Contraseña actualizada correctamente')
  } else {
    toast.error(authStore.errorMessage || 'No se pudo actualizar la contraseña')
  }
}

const handleCerrarSesionActual = async () => {
  await authStore.logout()
  router.push({ name: 'login' })
}

const handleCerrarTodasSesiones = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  cerrandoGlobal.value = true
  try {
    const ok = await authStore.logoutAllDevices()
    if (ok) {
      toast.info('Se cerraron todas las sesiones activas de tu cuenta')
      router.push({ name: 'login' })
    } else {
      toast.error(authStore.errorMessage || 'No se pudieron cerrar las demás sesiones')
    }
  } finally {
    cerrandoGlobal.value = false
  }
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <!-- Cambiar contraseña -->
    <form
      @submit.prevent="handleCambiarPassword"
      class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-3.5"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-key-fill text-brand-primary"></i>
          <span>Cambiar Contraseña</span>
        </h2>
        <span
          v-if="!isOnline"
          class="px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-600 text-[10px] font-bold flex items-center gap-1"
        >
          <i class="bi bi-wifi-off"></i> Offline
        </span>
      </div>

      <p class="text-xs text-gray-500">
        Actualiza tu clave de acceso sin cerrar sesión. Mínimo 6 caracteres.
      </p>

      <div :class="!isOnline ? 'opacity-60 grayscale' : ''" class="space-y-2.5">
        <div>
          <label class="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
            Nueva contraseña
          </label>
          <input
            v-model="nuevaPassword"
            type="password"
            minlength="6"
            autocomplete="new-password"
            :disabled="!isOnline"
            placeholder="Mínimo 6 caracteres"
            class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none disabled:cursor-not-allowed"
          />
        </div>

        <div>
          <label class="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
            Confirmar nueva contraseña
          </label>
          <input
            v-model="confirmarPassword"
            type="password"
            minlength="6"
            autocomplete="new-password"
            :disabled="!isOnline"
            placeholder="Repite la nueva contraseña"
            class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none disabled:cursor-not-allowed"
          />
        </div>
      </div>

      <div class="pt-1 flex justify-end">
        <button
          type="submit"
          :disabled="authStore.isLoading || (isOnline && !passwordValida)"
          data-testid="settings-change-password-btn"
          class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          :class="!isOnline
            ? 'bg-zinc-200 text-zinc-500 grayscale'
            : 'bg-brand-primary hover:bg-brand-primary-hover text-white disabled:opacity-45 disabled:cursor-not-allowed'"
        >
          <i :class="!isOnline ? 'bi bi-wifi-off' : 'bi bi-shield-lock-fill'"></i>
          <span>{{ authStore.isLoading ? 'Actualizando...' : 'Actualizar contraseña' }}</span>
        </button>
      </div>
    </form>

    <!-- Acceso, verificación y sesiones -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-4">
      <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
        <i class="bi bi-shield-check text-brand-primary"></i>
        <span>Acceso &amp; Sesiones Activas</span>
      </h2>

      <div class="space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-brand-surface border border-brand-border">
          <span class="text-gray-500">Correo principal</span>
          <span class="font-bold text-brand-ink truncate max-w-48">{{ authStore.user?.email || 'No registrado' }}</span>
        </div>

        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-brand-surface border border-brand-border">
          <span class="text-gray-500">Verificación CMD Web</span>
          <span
            class="font-bold px-2 py-0.5 rounded-full text-[11px]"
            :class="authStore.canUseCmd ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
          >
            {{ authStore.canUseCmd ? 'Verificado' : 'Pendiente' }}
          </span>
        </div>
      </div>

      <div v-if="!authStore.canUseCmd" class="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
        <span>Completa tu teléfono y cédula/RIF para publicar tu tienda web.</span>
        <router-link
          to="/dashboard/perfil"
          class="font-bold underline shrink-0 text-amber-900"
        >
          Ir a Perfil
        </router-link>
      </div>

      <div class="pt-1 flex flex-wrap gap-2">
        <button
          type="button"
          @click="handleCerrarSesionActual"
          class="px-3.5 py-2 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition cursor-pointer"
        >
          <i class="bi bi-box-arrow-right mr-1"></i>Cerrar sesión aquí
        </button>

        <button
          type="button"
          :disabled="cerrandoGlobal"
          data-testid="settings-logout-all-btn"
          @click="handleCerrarTodasSesiones"
          class="px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          :class="!isOnline
            ? 'bg-zinc-200 text-zinc-500 grayscale'
            : 'bg-brand-ink hover:bg-zinc-800 text-white disabled:opacity-50'"
        >
          <i :class="!isOnline ? 'bi bi-wifi-off' : 'bi bi-display'"></i>
          <span>{{ cerrandoGlobal ? 'Cerrando...' : 'Cerrar en todos los dispositivos' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
