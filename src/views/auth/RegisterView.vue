<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { useToast } from '../../composables/useToast'
import { useBusinessNameCheck } from '../../composables/useBusinessNameCheck'
import BusinessNameAvailability from '../../components/ui/BusinessNameAvailability.vue'
import { buildPublicStoreLinks, sanitizeBusinessName } from '../../utils/subdomain'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const displayName = ref('')
const businessName = ref(authStore.user.businessName !== 'Mi Negocio' ? authStore.user.businessName : '')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const localError = ref('')

const {
  checking: checkingBrand,
  available: brandAvailable,
  reason: brandReason,
  suggestions: brandSuggestions,
  verificarAhora: verificarMarcaAhora,
  programarVerificacion: programarVerificacionMarca
} = useBusinessNameCheck()

const actualizarNombreEmpresa = (val) => {
  const clean = sanitizeBusinessName(val)
  businessName.value = clean
  programarVerificacionMarca(clean)
}

const elegirSugerenciaEmpresa = (alt) => {
  businessName.value = sanitizeBusinessName(alt)
  verificarMarcaAhora(businessName.value)
}

onMounted(() => {
  if (businessName.value.trim()) {
    verificarMarcaAhora(businessName.value)
  }
})

const handleRegister = async () => {
  localError.value = ''
  const cleanBusiness = sanitizeBusinessName(businessName.value, { trim: true })
  if (!cleanBusiness) {
    localError.value = 'Ingresa un nombre válido para tu empresa (solo letras y números).'
    return
  }
  const check = await verificarMarcaAhora(cleanBusiness)
  if (check && check.available === false) {
    localError.value = 'Ese nombre de empresa ya está registrado o no está disponible. Elige una alternativa.'
    return
  }
  if (password.value.length < 6) {
    localError.value = 'La contraseña debe tener al menos 6 caracteres.'
    return
  }
  if (password.value !== confirmPassword.value) {
    localError.value = 'Las contraseñas no coinciden.'
    return
  }

  const res = await authStore.register({
    email: email.value.trim(),
    password: password.value,
    displayName: displayName.value.trim(),
    businessName: cleanBusiness
  })

  if (res?.ok) {
    if (res.needsConfirmation) {
      toast.info('Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.')
      router.push({ name: 'login' })
    } else {
      router.push({ name: 'dashboard-calculadora' })
    }
  }
}
</script>

<template>
  <div class="min-h-[100dvh] flex flex-col bg-linear-to-br from-brand-ink via-brand-ink-soft to-brand-ink p-4 pt-safe-4 pb-safe-4 relative overflow-y-auto overflow-x-hidden">
    <div class="absolute -top-32 -left-32 w-96 h-96 bg-brand-primary/20 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-primary-light/15 rounded-full blur-3xl pointer-events-none"></div>

    <div class="w-full max-w-md my-auto mx-auto bg-brand-surface rounded-3xl shadow-2xl overflow-hidden border border-brand-border/40 relative z-10">
      <div class="bg-linear-to-r from-brand-ink to-brand-ink-soft p-6 text-center text-white">
        <div class="w-20 h-20 mx-auto mb-2.5 bg-brand-surface rounded-2xl p-1 flex items-center justify-center shadow-lg border border-brand-border">
          <img src="/logo.png" alt="Wanter Logo" class="w-full h-full object-contain rounded-xl" />
        </div>
        <h1 class="text-xl font-bold tracking-tight font-serif-title text-brand-surface">Crear cuenta en Wanter</h1>
        <p class="text-[11px] uppercase tracking-widest text-brand-primary-light font-semibold mt-0.5">
          Suite para Creadores &amp; Talleres
        </p>
      </div>

      <div class="p-6 sm:p-7">
        <div v-if="localError || authStore.errorMessage" class="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <i class="bi bi-exclamation-circle-fill text-red-500"></i>
          <span>{{ localError || authStore.errorMessage }}</span>
        </div>

        <form @submit.prevent="handleRegister" class="space-y-3.5">
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Tu Nombre</label>
            <input
              v-model="displayName"
              type="text"
              required
              placeholder="Valeria Pérez"
              class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-xs text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre del Taller o Marca</label>
            <input
              :value="businessName"
              @input="actualizarNombreEmpresa($event.target.value)"
              type="text"
              required
              placeholder="Taller Luna"
              class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-xs text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
            <p class="text-[10px] text-gray-400 mt-1">
              Solo letras, números y espacios · Web: <span class="font-semibold text-brand-primary">{{ buildPublicStoreLinks(businessName || 'tu empresa').webHost }}</span>
            </p>
            <BusinessNameAvailability
              :checking="checkingBrand"
              :available="brandAvailable"
              :reason="brandReason"
              :suggestions="brandSuggestions"
              @select="elegirSugerenciaEmpresa"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Correo Electrónico</label>
            <input
              v-model="email"
              type="email"
              required
              placeholder="tu@negocio.com"
              class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-xs text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Contraseña</label>
              <input
                v-model="password"
                type="password"
                required
                minlength="6"
                placeholder="Mínimo 6 caracteres"
                class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-xs text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
            <div>
              <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Confirmar</label>
              <input
                v-model="confirmPassword"
                type="password"
                required
                minlength="6"
                placeholder="Repite la clave"
                class="w-full px-3.5 py-2.5 bg-white border border-brand-border rounded-xl text-xs text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full py-3 mt-1 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <i v-if="authStore.isLoading" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-check2-circle"></i>
            <span>{{ authStore.isLoading ? 'Creando cuenta...' : 'Crear mi cuenta' }}</span>
          </button>
        </form>

        <div class="mt-5 text-center text-xs text-gray-500">
          ¿Ya tienes cuenta?
          <router-link :to="{ name: 'login' }" class="text-brand-primary font-bold hover:underline">
            Inicia sesión aquí
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>
