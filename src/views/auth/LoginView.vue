<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { isNativeMobile } from '../../utils/platform'

const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const recordarme = ref(true)
const modoRecuperacion = ref(false)
const esMovilNativo = isNativeMobile()

onMounted(() => {
  authStore.checkGoogleProvider()
})

const handleLogin = async () => {
  const exito = await authStore.login(email.value, password.value)
  if (exito) {
    router.push({ name: 'dashboard-calculadora' })
  }
}

const handleRecuperarClave = async () => {
  await authStore.requestPasswordReset(email.value)
}

const handleGoogleLogin = async () => {
  const exito = await authStore.loginWithGoogle()
  if (exito) {
    router.push({ name: 'dashboard-calculadora' })
  }
}
</script>

<template>
  <div class="min-h-[100dvh] flex flex-col bg-linear-to-br from-brand-ink via-brand-ink-soft to-brand-ink p-4 pt-safe-4 pb-safe-4 sm:p-6 sm:pt-safe-6 sm:pb-safe-6 lg:p-8 relative overflow-y-auto overflow-x-hidden">
    <div class="absolute -top-32 -left-32 w-96 h-96 bg-brand-primary/20 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-primary-light/15 rounded-full blur-3xl pointer-events-none"></div>

    <div class="w-full max-w-md my-auto mx-auto bg-brand-surface rounded-3xl shadow-2xl overflow-hidden border border-brand-border/40 relative z-10">
      <div class="bg-linear-to-r from-brand-ink to-brand-ink-soft p-8 text-center text-white relative">
        <div class="w-24 h-24 mx-auto mb-3 bg-brand-surface rounded-2xl p-1 flex items-center justify-center shadow-lg border border-brand-border">
          <img src="/logo.png" alt="Wanter Logo" class="w-full h-full object-contain rounded-xl" />
        </div>
        <h1 class="text-2xl font-bold tracking-tight font-serif-title text-brand-surface">
          Wanter
        </h1>
        <p class="text-xs uppercase tracking-widest text-brand-primary-light font-semibold mt-1">
          Business Suite &amp; Shop Builder
        </p>
      </div>

      <div class="p-8">
        <div class="mb-6 text-center">
          <h2 class="text-xl font-bold text-brand-ink">Iniciar Sesión</h2>
          <p class="text-xs text-gray-500 mt-1">Ingresa tus credenciales y accede a tu panel de control</p>
        </div>

        <div v-if="authStore.errorMessage" class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <i class="bi bi-exclamation-circle-fill text-red-500"></i>
          <span>{{ authStore.errorMessage }}</span>
        </div>
        <div v-if="authStore.infoMessage" class="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <i class="bi bi-check-circle-fill text-emerald-600"></i>
          <span>{{ authStore.infoMessage }}</span>
        </div>

        <form v-if="modoRecuperacion" @submit.prevent="handleRecuperarClave" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Correo Electrónico de tu cuenta
            </label>
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
                <i class="bi bi-envelope"></i>
              </span>
              <input
                v-model="email"
                type="email"
                required
                placeholder="tu@negocio.com"
                class="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-border rounded-xl text-sm text-brand-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition"
              />
            </div>
            <p class="text-[11px] text-gray-500 mt-1.5">
              Te enviaremos un enlace temporal que caduca automáticamente.
            </p>
          </div>

          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <i v-if="authStore.isLoading" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-envelope-check"></i>
            <span>Enviar enlace de recuperación</span>
          </button>

          <button
            type="button"
            @click="modoRecuperacion = false; authStore.errorMessage = ''; authStore.infoMessage = ''"
            class="w-full text-center text-xs font-bold text-gray-500 hover:text-brand-primary cursor-pointer"
          >
            Volver al inicio de sesión
          </button>
        </form>

        <form v-else @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Correo Electrónico
            </label>
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
                <i class="bi bi-envelope"></i>
              </span>
              <input
                v-model="email"
                type="email"
                required
                placeholder="tu@negocio.com"
                class="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-border rounded-xl text-sm text-brand-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition"
              />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Contraseña
            </label>
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
                <i class="bi bi-lock"></i>
              </span>
              <input
                v-model="password"
                type="password"
                required
                placeholder="••••••••"
                class="w-full pl-10 pr-4 py-2.5 bg-white border border-brand-border rounded-xl text-sm text-brand-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition"
              />
            </div>
          </div>

          <div class="flex items-center justify-between text-xs pt-1">
            <label class="flex items-center gap-2 cursor-pointer text-gray-600">
              <input
                v-model="recordarme"
                type="checkbox"
                class="rounded border-brand-border text-brand-primary focus:ring-brand-primary"
              />
              Recordar este equipo
            </label>
            <button
              type="button"
              @click="modoRecuperacion = true; authStore.errorMessage = ''; authStore.infoMessage = ''"
              class="text-brand-primary font-bold hover:underline cursor-pointer"
            >
              ¿Olvidaste tu clave?
            </button>
          </div>

          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <i v-if="authStore.isLoading" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-box-arrow-in-right"></i>
            {{ authStore.isLoading ? 'Iniciando sesión...' : 'Entrar a Wanter' }}
          </button>
        </form>

        <div v-if="!esMovilNativo && authStore.googleProviderEnabled" class="mt-4">
          <button
            type="button"
            @click="handleGoogleLogin"
            :disabled="authStore.isLoading"
            class="w-full py-2.5 bg-white hover:bg-brand-surface-alt text-brand-ink border border-brand-border font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <i class="bi bi-google text-brand-primary"></i>
            <span>Continuar con Google</span>
          </button>
        </div>

        <div class="mt-6 text-center text-xs text-gray-500 space-y-2">
          <p>
            ¿Aún no tienes cuenta?
            <router-link :to="{ name: 'register' }" class="text-brand-primary font-bold hover:underline">
              Regístrate gratis
            </router-link>
          </p>
          <p class="text-[11px] text-gray-400">
            <router-link :to="{ name: 'intro' }" class="hover:text-brand-primary transition">
              Ver intro &amp; onboarding
            </router-link>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
