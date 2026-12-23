<script setup>
import { ref, nextTick, watch } from 'vue'
import CopilotoMessage from './CopilotoMessage.vue'

const props = defineProps({
  mensajes: {
    type: Array,
    default: () => []
  },
  cargando: {
    type: Boolean,
    default: false
  },
  mensajeCopiadoId: {
    type: String,
    default: null
  },
  offline: {
    type: Boolean,
    default: false
  }
})

defineEmits(['copy', 'suggest'])

const sugerencias = [
  '¿Cómo calculo el precio de una torta o producto?',
  '¿Cómo está mi inventario hoy?',
  'Dame ideas para vender más esta semana'
]

const containerRef = ref(null)

const scrollToBottom = () => {
  nextTick(() => {
    if (containerRef.value) {
      containerRef.value.scrollTop = containerRef.value.scrollHeight
    }
  })
}

watch(() => [props.mensajes.length, props.cargando], () => {
  scrollToBottom()
})

defineExpose({ scrollToBottom })
</script>

<template>
  <div
    ref="containerRef"
    class="flex-1 p-5 overflow-y-auto space-y-6 text-xs text-brand-ink"
  >
    <div v-if="mensajes.length === 0" class="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
      <div class="w-12 h-12 rounded-2xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-2xl shadow-xs border border-brand-border">
        <i class="bi bi-stars"></i>
      </div>
      <div class="space-y-1 max-w-xs">
        <h4 class="text-sm font-bold font-serif-title text-brand-ink">¿En qué te puedo asesorar?</h4>
        <p class="text-xs text-gray-500 leading-relaxed">
          Escribe tu consulta sobre precios, inventario, ventas o tiempos de taller.
        </p>
      </div>

      <div class="w-full max-w-xs space-y-2 pt-2">
        <button
          v-for="sug in sugerencias"
          :key="sug"
          type="button"
          :disabled="offline"
          @click="$emit('suggest', sug)"
          class="w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-brand-border text-[11px] font-semibold text-brand-ink transition flex items-center justify-between gap-2"
          :class="offline
            ? 'opacity-50 grayscale cursor-not-allowed'
            : 'hover:border-brand-primary hover:bg-brand-primary-soft/40 cursor-pointer'"
        >
          <span>{{ sug }}</span>
          <i class="bi bi-arrow-right text-brand-primary shrink-0"></i>
        </button>
      </div>
    </div>

    <CopilotoMessage
      v-for="msg in mensajes"
      :key="msg.id"
      :msg="msg"
      :copied="mensajeCopiadoId === msg.id"
      @copy="$emit('copy', $event)"
    />

    <div v-if="cargando" class="flex items-start gap-3 max-w-[85%]">
      <div class="w-7 h-7 rounded-lg bg-brand-surface border border-brand-border text-brand-primary flex items-center justify-center text-xs shrink-0 mt-0.5 shadow-xs">
        <i class="bi bi-stars animate-spin text-sm"></i>
      </div>
      <div class="bg-white border border-brand-border rounded-2xl px-4 py-3 shadow-xs flex items-center gap-2">
        <span class="text-xs text-gray-500 font-medium">wanter AI analizando</span>
        <span class="inline-flex gap-1">
          <span class="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce"></span>
          <span class="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce [animation-delay:0.2s]"></span>
          <span class="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce [animation-delay:0.4s]"></span>
        </span>
      </div>
    </div>
  </div>
</template>
