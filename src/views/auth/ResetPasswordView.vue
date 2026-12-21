<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'

const router = useRouter()
const authStore = useAuthStore()

const password = ref('')
const confirmPassword = ref('')
const localError = ref('')

const handleUpdatePassword = async () => {
  localError.value = ''
  if (password.value.length < 6) {
    localError.value = 'La nueva contraseña debe tener al menos 6 caracteres.'
    return
  }
  if (password.value !== confirmPassword.value) {
    localError.value = 'Las contraseñas no coinciden.'
    return
  }
  const ok = await authStore.updatePassword(password.value)
  if (ok) {
    setTimeout(() => {
      router.push({ name: 'login' })
    }, 1500)
  }
}
</script>

<template>
  <div class="min-h-[100dvh] flex flex-col bg-linear-to-br from-brand-ink via-brand-ink-soft to-brand-ink p-4 pt-safe-4 pb-safe-4">
    <div class="w-full max-w-md my-auto mx-auto bg-brand-surface rounded-3xl shadow-2xl overflow-hidden border border-brand-border/40">
      <div class="bg-linear-to-r from-brand-ink to-brand-ink-soft p-6 text-center text-white">
        <h1 class="text-xl font-bold font-serif-title text-brand-surface">Restablecer Contraseña</h1>
        <p class="text-[11px] uppercase tracking-widest text-brand-primary-light font-semibold mt-0.5">
          Enlace temporal de recuperación
        </p>
      </div>

      <div class="p-6 sm:p-7 space-y-4">
        <div v-if="localError || authStore.errorMessage" class="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
          {{ localError || authStore.errorMessage }}
        </div>
        <div v-if="authStore.infoMessage" class="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl">
          {{ authStore.infoMessage }}
        </div>

        <form @submit.prevent="handleUpdatePassword" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nueva Contraseña</label>
            <input
              v-model="password"
              type="password"
              required
              minlength="6"
              placeholder="Mínimo 6 caracteres"
              class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Confirmar Contraseña</label>
            <input
              v-model="confirmPassword"
              type="password"
              required
              minlength="6"
              placeholder="Repite la contraseña"
              class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-sm text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>

          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
          >
            Guardar Nueva Contraseña
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
