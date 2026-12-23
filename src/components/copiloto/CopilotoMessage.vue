<script setup>
import { computed } from 'vue'

const props = defineProps({
  msg: {
    type: Object,
    required: true
  },
  copied: {
    type: Boolean,
    default: false
  }
})

defineEmits(['copy'])

const sanitizarHtml = (texto = '') => {
  const div = document.createElement('div')
  div.textContent = texto
  return div.innerHTML
}

const formattedContent = computed(() => {
  return sanitizarHtml(props.msg.content || '')
    .replace(/^###\s+(.+)(?:\r?\n)?/gm, '<h5 class="font-bold text-brand-ink mt-2.5 mb-1">$1</h5>')
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-brand-surface-alt font-mono text-[11px] text-brand-ink">$1</code>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-brand-ink">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="italic text-gray-600">$1</em>')
    .replace(/---/g, '<hr class="my-3 border-brand-border" />')
    .replace(/\n/g, '<br />')
})
</script>

<template>
  <div class="space-y-1">
    <!-- Mensaje del Usuario -->
    <div v-if="msg.role === 'user'" class="flex justify-end">
      <div class="max-w-[85%] bg-brand-ink text-brand-surface px-4 py-3 rounded-2xl rounded-tr-xs shadow-xs text-xs font-medium leading-relaxed">
        {{ msg.content }}
      </div>
    </div>

    <!-- Mensaje del Asistente -->
    <div v-else class="flex items-start gap-3 max-w-[95%]">
      <div class="w-7 h-7 rounded-lg bg-brand-surface border border-brand-border p-0.5 flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
        <img :src="'/logo.png'" alt="Wanter" class="w-full h-full object-contain" />
      </div>

      <div class="space-y-2 flex-1">
        <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs text-xs text-brand-ink leading-relaxed">
          <div v-html="formattedContent"></div>
        </div>

        <div class="flex items-center gap-2 text-[11px] text-gray-400 pl-1">
          <button
            type="button"
            @click="$emit('copy', msg)"
            class="hover:text-brand-primary transition flex items-center gap-1 font-semibold"
            title="Copiar respuesta"
          >
            <i :class="copied ? 'bi bi-check2 text-emerald-600' : 'bi bi-clipboard'"></i>
            <span>{{ copied ? '¡Copiado!' : 'Copiar' }}</span>
          </button>
          <span>•</span>
          <span class="text-gray-400 flex items-center gap-1">
            <i class="bi bi-shield-check text-brand-primary"></i> Segunda opinión sugerida
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
