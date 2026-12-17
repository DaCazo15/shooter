<script setup>
import { STORE_THEMES } from '../../../config/storeThemes'
import { useCmdStore } from '../../../stores/cmdStore'

const cmdStore = useCmdStore()
</script>

<template>
  <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-3">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-palette2 text-brand-primary"></i>
          <span>Tema Visual de tu Tienda Pública &amp; Linktree</span>
        </h2>
        <p class="text-[11px] text-gray-500">
          Elige una paleta para tu vitrina pública sin afectar los colores neutros de tu panel administrativo.
        </p>
      </div>
      <span class="text-[11px] font-semibold text-brand-primary bg-brand-primary-soft px-2.5 py-1 rounded-lg self-start sm:self-auto">
        4 presets disponibles
      </span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <button
        v-for="theme in STORE_THEMES"
        :key="theme.id"
        type="button"
        @click="cmdStore.aplicarTemaPreset(theme.id)"
        class="text-left p-3.5 rounded-xl border transition flex flex-col justify-between gap-2.5 cursor-pointer"
        :class="cmdStore.temaId === theme.id
          ? 'border-brand-primary bg-brand-primary-soft/50 ring-2 ring-brand-primary/30'
          : 'border-brand-border bg-brand-surface hover:bg-brand-surface-alt'"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-brand-ink">{{ theme.nombre }}</span>
          <i
            v-if="cmdStore.temaId === theme.id"
            class="bi bi-check-circle-fill text-brand-primary text-sm"
          ></i>
        </div>

        <!-- Swatches de vista previa -->
        <div class="flex items-center gap-1.5">
          <span
            class="w-6 h-6 rounded-lg border border-black/10 shadow-2xs"
            :style="{ backgroundColor: theme.colors.bg }"
            title="Fondo"
          ></span>
          <span
            class="w-6 h-6 rounded-lg border border-black/10 shadow-2xs"
            :style="{ backgroundColor: theme.colors.surfaceAlt }"
            title="Superficie"
          ></span>
          <span
            class="w-6 h-6 rounded-lg border border-black/10 shadow-2xs"
            :style="{ backgroundColor: theme.colors.primary }"
            title="Color principal"
          ></span>
          <span
            class="w-6 h-6 rounded-lg border border-black/10 shadow-2xs"
            :style="{ backgroundColor: theme.colors.ink }"
            title="Tinta / Contraste"
          ></span>
        </div>

        <p class="text-[11px] text-gray-500 leading-snug">{{ theme.descripcion }}</p>
      </button>
    </div>
  </div>
</template>
