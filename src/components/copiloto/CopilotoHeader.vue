<script setup>
defineProps({
  modoIa: {
    type: String,
    default: 'local'
  }
})

defineEmits(['reset', 'close'])
</script>

<template>
  <div class="px-5 py-3.5 bg-white/90 backdrop-blur-md border-b border-brand-border flex items-center justify-between shrink-0">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-brand-surface border border-brand-border p-0.5 flex items-center justify-center shadow-xs overflow-hidden">
        <img src="/images/3d/mascot-copilot.jpg" alt="Wanter Copilot" class="w-full h-full object-cover rounded-lg" />
      </div>
      <div>
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-bold font-serif-title text-brand-ink">Wanter Copilot</h3>
        </div>
        <p class="text-[11px] text-gray-500">
          El asesor de tu marca<span v-if="modoIa === 'cloudflare-ai'" class="text-brand-primary font-semibold"> · Cloudflare AI</span><span v-else-if="modoIa === 'ollama-cloud'" class="text-brand-primary font-semibold"> · Ollama Cloud</span>
        </p>
      </div>
    </div>

    <div class="flex items-center gap-1">
      <button
        type="button"
        @click="$emit('reset')"
        title="Nueva conversación"
        class="p-2 text-gray-500 hover:text-brand-primary hover:bg-brand-surface-alt rounded-xl transition text-xs flex items-center gap-1 font-semibold"
      >
        <i class="bi bi-pencil-square text-sm"></i>
        <span class="hidden sm:inline text-[11px]">Nuevo</span>
      </button>
      <button
        type="button"
        @click="$emit('close')"
        title="Cerrar panel"
        aria-label="Cerrar panel de Wanter Copilot"
        class="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition text-sm"
      >
        <i class="bi bi-x-lg"></i>
      </button>
    </div>
  </div>
</template>
