<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { getPlatformName } from '../../../utils/platform'
import SettingsLegalView from '../../../views/dashboard/SettingsLegalView.vue'

const router = useRouter()
const authStore = useAuthStore()
const tab = ref('general')
const platform = getPlatformName()

const repetirOnboarding = () => {
  authStore.onboardingCompletado = false
  router.push({ name: 'intro' })
}
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <div class="bg-white p-6 rounded-2xl border border-brand-border shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl font-bold font-serif-title text-brand-ink">Configuración de la App</h1>
        <p class="text-xs text-gray-500 mt-1">Administra preferencias generales, entorno móvil y textos legales de tu negocio</p>
      </div>

      <div class="flex gap-2">
        <button
          type="button"
          @click="tab = 'general'"
          class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
          :class="tab === 'general' ? 'bg-brand-ink text-white' : 'bg-brand-surface text-gray-600 hover:bg-brand-surface-alt'"
        >
          General &amp; App
        </button>
        <button
          type="button"
          @click="tab = 'legal'"
          class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
          :class="tab === 'legal' ? 'bg-brand-ink text-white' : 'bg-brand-surface text-gray-600 hover:bg-brand-surface-alt'"
        >
          Legal &amp; Fiscal
        </button>
      </div>
    </div>

    <div v-if="tab === 'general'" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-3">
        <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-phone text-brand-primary"></i>
          <span>Estado de Plataforma</span>
        </h2>
        <p class="text-xs text-gray-500">
          Entorno actual de ejecución: <strong class="uppercase text-brand-ink">{{ platform }}</strong>
        </p>
        <p class="text-xs text-gray-500">
          Modo demo: <strong class="text-brand-ink">{{ authStore.isDemoMode ? 'Activo' : 'Producción' }}</strong>
        </p>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-3">
        <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-stars text-brand-primary"></i>
          <span>Bienvenida &amp; Guía Inicial</span>
        </h2>
        <p class="text-xs text-gray-500">
          ¿Quieres revisar las pantallas de introducción u onboarding?
        </p>
        <button
          type="button"
          @click="repetirOnboarding"
          class="px-4 py-2 bg-brand-surface-alt hover:bg-brand-border text-brand-ink text-xs font-bold rounded-xl transition cursor-pointer"
        >
          Ir al Intro / Onboarding
        </button>
      </div>
    </div>

    <SettingsLegalView v-else />
  </div>
</template>
