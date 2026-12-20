<script setup>
import { ref, computed } from 'vue'
import { useAuthStore, esTelefonoValido, esDocumentoValido } from '../../../stores/authStore'
import { DOCUMENT_TYPES } from '../../../data/niches'
import { useToast } from '../../../composables/useToast'

const emit = defineEmits(['unlocked'])

const authStore = useAuthStore()
const toast = useToast()

const phone = ref(authStore.user?.phone || authStore.user?.whatsapp || '')
const documentType = ref(
  ['V', 'J', 'E'].includes(authStore.user?.documentType) ? authStore.user.documentType : 'V'
)
const documentNumber = ref(authStore.user?.documentNumber || '')
const guardando = ref(false)
const errorLocal = ref('')

const telefonoOk = computed(() => esTelefonoValido(phone.value))
const documentoOk = computed(() => esDocumentoValido(documentType.value, documentNumber.value))

const guardarYDesbloquear = async () => {
  errorLocal.value = ''
  if (!telefonoOk.value) {
    errorLocal.value = 'Ingresa un número de teléfono válido (al menos 7 dígitos).'
    return
  }
  if (!documentoOk.value) {
    errorLocal.value = 'Selecciona V, J o E e ingresa tu número de cédula o RIF (mínimo 5 dígitos).'
    return
  }

  guardando.value = true
  try {
    await authStore.updateProfile({
      phone: phone.value.trim(),
      documentType: documentType.value,
      documentNumber: documentNumber.value.trim()
    })
    toast.success('Datos verificados. CMD Builder desbloqueado.')
    emit('unlocked')
  } catch (err) {
    errorLocal.value = err?.message || 'No se pudieron guardar tus datos.'
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div
    data-testid="cmd-verification-gate"
    class="max-w-2xl mx-auto bg-white rounded-3xl border border-brand-border shadow-sm p-6 sm:p-8 space-y-6"
  >
    <div class="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-brand-surface pb-5">
      <div class="w-14 h-14 rounded-2xl bg-brand-primary-soft text-brand-primary flex items-center justify-center text-2xl shrink-0">
        <i class="bi bi-shield-lock-fill"></i>
      </div>
      <div>
        <span class="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
          Verificación requerida
        </span>
        <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink mt-1">
          Completa tus datos para activar CMD Builder
        </h1>
        <p class="text-xs text-gray-500 mt-0.5">
          Para crear y publicar tu tienda web o Linktree necesitamos tu número de teléfono y tu cédula o RIF (V, J o E).
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div
        class="p-3 rounded-xl border flex items-center gap-2.5"
        :class="telefonoOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-brand-surface border-brand-border text-gray-600'"
      >
        <i :class="telefonoOk ? 'bi bi-check-circle-fill text-emerald-600' : 'bi bi-telephone text-gray-400'"></i>
        <span class="font-bold">Número de teléfono</span>
      </div>
      <div
        class="p-3 rounded-xl border flex items-center gap-2.5"
        :class="documentoOk ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-brand-surface border-brand-border text-gray-600'"
      >
        <i :class="documentoOk ? 'bi bi-check-circle-fill text-emerald-600' : 'bi bi-person-vcard text-gray-400'"></i>
        <span class="font-bold">Cédula / RIF (V, J, E)</span>
      </div>
    </div>

    <div
      v-if="errorLocal"
      class="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2"
    >
      <i class="bi bi-exclamation-circle-fill text-red-500"></i>
      <span>{{ errorLocal }}</span>
    </div>

    <form @submit.prevent="guardarYDesbloquear" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          Número de Teléfono *
        </label>
        <div class="relative">
          <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
            <i class="bi bi-telephone-fill"></i>
          </span>
          <input
            v-model="phone"
            data-testid="cmd-gate-phone"
            type="tel"
            required
            placeholder="+584141234567"
            class="w-full pl-10 pr-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold"
          />
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
          Cédula o RIF (V, J, E) *
        </label>
        <div class="flex flex-col sm:flex-row gap-2.5">
          <div class="grid grid-cols-3 gap-1.5 sm:w-44 shrink-0">
            <button
              v-for="doc in DOCUMENT_TYPES"
              :key="doc.codigo"
              type="button"
              :data-testid="`cmd-gate-doc-type-${doc.codigo}`"
              @click="documentType = doc.codigo"
              :title="doc.nombre"
              class="py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer"
              :class="documentType === doc.codigo
                ? 'bg-brand-primary text-white border-brand-primary shadow-xs'
                : 'bg-brand-surface text-gray-700 border-brand-border hover:bg-brand-surface-alt'"
            >
              {{ doc.codigo }}
            </button>
          </div>
          <input
            v-model="documentNumber"
            data-testid="cmd-gate-doc-number"
            type="text"
            inputmode="numeric"
            required
            placeholder="Ej. 24567890"
            class="flex-1 px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold"
          />
        </div>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <router-link
          :to="{ name: 'dashboard-perfil' }"
          class="text-xs font-bold text-gray-500 hover:text-brand-primary transition text-center sm:text-left"
        >
          Completar en Mi Perfil completo →
        </router-link>

        <button
          type="submit"
          data-testid="cmd-gate-submit"
          :disabled="guardando"
          class="px-6 py-3 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <i v-if="guardando" class="bi bi-arrow-repeat animate-spin"></i>
          <i v-else class="bi bi-unlock-fill"></i>
          <span>{{ guardando ? 'Guardando...' : 'Guardar y Desbloquear CMD' }}</span>
        </button>
      </div>
    </form>
  </div>
</template>
