<script setup>
import { useSettingsStore } from '../../../stores/settingsStore'

const settingsStore = useSettingsStore()
</script>

<template>
  <div class="space-y-4">
    <p class="text-[11px] text-gray-500">
      Estos textos se muestran en el pie de página y en los modales de compra de tu tienda.
    </p>

    <!-- 1. Datos Fiscales del Negocio -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-[11px] font-bold text-gray-600 uppercase mb-1">Razón Social / Comercio</label>
        <input
          v-model="settingsStore.legalSettings.nombreLegal"
          type="text"
          placeholder="Mi Comercio C.A."
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-medium focus:ring-1 focus:ring-brand-primary focus:outline-none"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-600 uppercase mb-1">RIF / RFC / RUT</label>
        <input
          v-model="settingsStore.legalSettings.identificacionFiscal"
          type="text"
          placeholder="J-50123984-1"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-medium focus:ring-1 focus:ring-brand-primary focus:outline-none"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-600 uppercase mb-1">Correo de Contacto</label>
        <input
          v-model="settingsStore.legalSettings.emailContacto"
          type="email"
          placeholder="legal@mitienda.com"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-medium focus:ring-1 focus:ring-brand-primary focus:outline-none"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-600 uppercase mb-1">Dirección Física</label>
        <input
          v-model="settingsStore.legalSettings.direccionFisica"
          type="text"
          placeholder="Ciudad, Estado, País"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-medium focus:ring-1 focus:ring-brand-primary focus:outline-none"
        />
      </div>
    </div>

    <!-- 2. Términos y Condiciones -->
    <div class="space-y-1.5 pt-3 border-t border-brand-border">
      <div class="flex justify-between items-center gap-2">
        <label class="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <i class="bi bi-journal-text text-brand-primary"></i>
          <span>Términos y Condiciones</span>
        </label>
        <span class="text-[10px] text-gray-400 shrink-0">Modal público</span>
      </div>
      <textarea
        v-model="settingsStore.legalSettings.terminosYCondiciones"
        rows="4"
        class="w-full p-2.5 text-xs font-mono bg-brand-surface border border-brand-border rounded-xl focus:ring-1 focus:ring-brand-primary focus:outline-none leading-relaxed"
      ></textarea>
    </div>

    <!-- 3. Políticas de Cambio y Devolución -->
    <div class="space-y-1.5 pt-3 border-t border-brand-border">
      <div class="flex justify-between items-center gap-2">
        <label class="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <i class="bi bi-arrow-repeat text-brand-primary"></i>
          <span>Cambios y Devoluciones</span>
        </label>
        <span class="text-[10px] text-gray-400 shrink-0">Modal público</span>
      </div>
      <textarea
        v-model="settingsStore.legalSettings.politicaDevoluciones"
        rows="4"
        class="w-full p-2.5 text-xs font-mono bg-brand-surface border border-brand-border rounded-xl focus:ring-1 focus:ring-brand-primary focus:outline-none leading-relaxed"
      ></textarea>
    </div>

    <!-- 4. Política de Privacidad -->
    <div class="space-y-1.5 pt-3 border-t border-brand-border">
      <label class="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
        <i class="bi bi-shield-lock text-brand-primary"></i>
        <span>Privacidad y Datos</span>
      </label>
      <textarea
        v-model="settingsStore.legalSettings.politicaPrivacidad"
        rows="3"
        class="w-full p-2.5 text-xs font-mono bg-brand-surface border border-brand-border rounded-xl focus:ring-1 focus:ring-brand-primary focus:outline-none leading-relaxed"
      ></textarea>
    </div>
  </div>
</template>
