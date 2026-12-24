<script setup>
import { ref } from 'vue'
import ConfiguracionGeneralTab from './ConfiguracionGeneralTab.vue'
import ConfiguracionSeguridadTab from './ConfiguracionSeguridadTab.vue'
import ConfiguracionLegalWanterTab from './ConfiguracionLegalWanterTab.vue'
import ConfiguracionCuentaTab from './ConfiguracionCuentaTab.vue'

const tabs = [
  { id: 'general', label: 'General & App', icon: 'bi-sliders' },
  { id: 'seguridad', label: 'Seguridad', icon: 'bi-shield-lock-fill' },
  { id: 'legal', label: 'Términos Wanter', icon: 'bi-file-earmark-text-fill' },
  { id: 'cuenta', label: 'Cuenta', icon: 'bi-person-x-fill' }
]

const tab = ref('general')
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-5">
    <div class="bg-white p-5 sm:p-6 rounded-2xl border border-brand-border shadow-xs flex flex-col gap-4">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink">Configuración de la App</h1>
        <p class="text-xs text-gray-500 mt-1">
          Preferencias del dispositivo, seguridad de acceso, términos de Wanter y gestión de tu cuenta
        </p>
      </div>

      <div class="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        <button
          v-for="item in tabs"
          :key="item.id"
          type="button"
          :data-testid="`settings-tab-${item.id}`"
          @click="tab = item.id"
          class="px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer"
          :class="tab === item.id
            ? item.id === 'cuenta'
              ? 'bg-rose-600 text-white'
              : 'bg-brand-ink text-white'
            : 'bg-brand-surface text-gray-600 hover:bg-brand-surface-alt'"
        >
          <i :class="['bi', item.icon]"></i>
          <span>{{ item.label }}</span>
        </button>
      </div>
    </div>

    <ConfiguracionGeneralTab v-if="tab === 'general'" />
    <ConfiguracionSeguridadTab v-else-if="tab === 'seguridad'" />
    <ConfiguracionLegalWanterTab v-else-if="tab === 'legal'" />
    <ConfiguracionCuentaTab v-else />
  </div>
</template>
