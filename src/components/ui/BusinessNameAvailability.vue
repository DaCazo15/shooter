<script setup>
defineProps({
  checking: { type: Boolean, default: false },
  available: { type: Boolean, default: null },
  reason: { type: String, default: '' },
  suggestions: { type: Array, default: () => [] },
  dark: { type: Boolean, default: false }
})

defineEmits(['select'])
</script>

<template>
  <div v-if="checking || available !== null" class="mt-1.5 space-y-1.5 text-[11px]">
    <p
      v-if="checking"
      class="flex items-center gap-1.5 font-semibold"
      :class="dark ? 'text-zinc-300' : 'text-gray-500'"
    >
      <i class="bi bi-arrow-repeat animate-spin"></i>
      <span>Verificando disponibilidad del nombre...</span>
    </p>

    <p
      v-else-if="available === true"
      data-testid="business-name-available"
      class="flex items-center gap-1.5 font-bold"
      :class="dark ? 'text-emerald-400' : 'text-emerald-600'"
    >
      <i class="bi bi-check-circle-fill"></i>
      <span>Nombre disponible para tu empresa y subdominio.</span>
    </p>

    <div
      v-else-if="available === false"
      data-testid="business-name-taken"
      class="space-y-1.5"
    >
      <p class="flex items-center gap-1.5 font-bold" :class="dark ? 'text-red-400' : 'text-red-600'">
        <i class="bi bi-exclamation-circle-fill"></i>
        <span v-if="reason === 'too_short'">Escribe al menos 2 letras o números.</span>
        <span v-else-if="reason === 'reserved'">Ese nombre está reservado. Elige otro.</span>
        <span v-else>Ya existe una empresa registrada con ese nombre o similar.</span>
      </p>

      <div v-if="suggestions.length > 0" class="space-y-1">
        <p class="text-[10px] font-semibold" :class="dark ? 'text-zinc-300' : 'text-gray-600'">
          Alternativas disponibles:
        </p>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="alt in suggestions"
            :key="alt"
            type="button"
            data-testid="business-name-suggestion"
            @click="$emit('select', alt)"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer"
            :class="dark
              ? 'bg-zinc-800 hover:bg-emerald-900/50 text-emerald-300 border-zinc-600'
              : 'bg-brand-surface hover:bg-brand-primary-soft/50 text-brand-primary border-brand-border'"
          >
            {{ alt }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
