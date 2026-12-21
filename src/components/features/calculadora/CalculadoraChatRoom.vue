<script setup>
import { ref, watch, nextTick } from 'vue'
import { getTipoProductoMeta } from '../../../utils/calculadoraChatEngine'
import CalculadoraGuidedItemBar from './CalculadoraGuidedItemBar.vue'

const props = defineProps({
  chat: { type: Object, required: true },
  chatComputado: { type: Object, required: true },
  symbol: { type: String, default: '$' },
  auditando: { type: Boolean, default: false },
  errorAuditoria: { type: String, default: '' },
  esProductoCatalogo: { type: Boolean, default: false }
})

const emit = defineEmits([
  'volver',
  'agregar-catalogo',
  'enviar-respuesta',
  'editar-turno',
  'abrir-whatsapp'
])

const inputTexto = ref('')
const mensajesContainer = ref(null)
const editandoTurnIndex = ref(null)
const editTexto = ref('')

const scrollAlFinal = async () => {
  await nextTick()
  const el = mensajesContainer.value
  if (el) {
    el.scrollTop = el.scrollHeight
  }
}

watch(
  () => props.chatComputado?.messages?.length,
  () => {
    scrollAlFinal()
  },
  { immediate: true }
)

const manejarEnvio = async () => {
  const texto = inputTexto.value.trim()
  if (!texto || props.auditando || props.chatComputado?.isComplete) return
  inputTexto.value = ''
  emit('enviar-respuesta', texto)
}

const usarChip = (chip) => {
  if (props.auditando || props.chatComputado?.isComplete) return
  emit('enviar-respuesta', chip.value)
}

const iniciarEdicion = (msg) => {
  if (msg.turnIndex === undefined || msg.turnIndex === null) return
  editandoTurnIndex.value = msg.turnIndex
  editTexto.value = msg.text
}

const cancelarEdicion = () => {
  editandoTurnIndex.value = null
  editTexto.value = ''
}

const guardarEdicion = () => {
  const idx = editandoTurnIndex.value
  const texto = editTexto.value.trim()
  if (idx === null || !texto) return
  emit('editar-turno', idx, texto)
  cancelarEdicion()
}

/**
 * Divide un texto en segmentos planos, negrita (**texto**) y código (`texto`)
 * sin inyectar HTML crudo.
 */
const parsearSegmentos = (texto = '') => {
  const tokens = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(texto)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: texto.slice(lastIndex, match.index) })
    }
    const raw = match[0]
    if (raw.startsWith('**')) {
      tokens.push({ kind: 'bold', value: raw.slice(2, -2) })
    } else {
      tokens.push({ kind: 'code', value: raw.slice(1, -1) })
    }
    lastIndex = regex.lastIndex
  }
  if (lastIndex < texto.length) {
    tokens.push({ kind: 'text', value: texto.slice(lastIndex) })
  }
  return tokens
}
</script>

<template>
  <div class="flex-1 min-h-0 flex flex-col">
    <!-- Barra fija debajo de KPIs: Volver (izq) | Agregar al Catálogo (der) -->
    <div class="shrink-0 mx-3 mb-2 flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-2xl border border-brand-border shadow-xs">
      <button
        type="button"
        data-testid="calc-back-btn"
        @click="emit('volver')"
        class="px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
      >
        <i class="bi bi-arrow-left"></i>
        <span>Volver</span>
      </button>

      <div class="min-w-0 text-center px-1">
        <p class="text-[11px] sm:text-xs font-bold text-brand-ink truncate">
          {{ chat.title || 'Nuevo cálculo' }}
        </p>
        <p class="text-[10px] text-gray-500 truncate">
          {{ getTipoProductoMeta(chatComputado.productType).corto }}
          <span v-if="esProductoCatalogo" class="text-brand-primary font-bold">· Vinculado al catálogo</span>
        </p>
      </div>

      <button
        type="button"
        data-testid="calc-add-catalog-btn"
        :disabled="!chatComputado.isComplete"
        @click="emit('agregar-catalogo')"
        class="px-3 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        :title="chatComputado.isComplete ? 'Guardar en el catálogo de productos' : 'Completa el chat para habilitar'"
      >
        <i :class="['bi', esProductoCatalogo ? 'bi-arrow-repeat' : 'bi-bag-plus-fill']"></i>
        <span>{{ esProductoCatalogo ? 'Actualizar Catálogo' : 'Agregar al Catálogo' }}</span>
      </button>
    </div>

    <!-- Sala de Chat con Wanter: solo esta lista hace scroll -->
    <div class="flex-1 min-h-0 flex flex-col bg-white sm:mx-3 sm:mb-3 sm:rounded-2xl border-t sm:border border-brand-border shadow-xs overflow-hidden">
      <!-- Mensajes scrolleables -->
      <div
        ref="mensajesContainer"
        data-testid="calc-chat-messages"
        class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-3 bg-brand-surface/40"
      >
        <div
          v-for="msg in chatComputado.messages"
          :key="msg.id"
          class="flex"
          :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <!-- Burbuja de Wanter -->
          <div
            v-if="msg.role === 'assistant'"
            class="max-w-[88%] sm:max-w-[80%] flex items-start gap-2"
          >
            <div class="w-7 h-7 rounded-xl bg-brand-primary text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
              W
            </div>
            <div class="bg-white border border-brand-border rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs sm:text-[13px] text-brand-ink leading-relaxed shadow-2xs whitespace-pre-line">
              <template v-for="(seg, idx) in parsearSegmentos(msg.text)" :key="idx">
                <strong v-if="seg.kind === 'bold'" class="font-bold text-brand-ink">{{ seg.value }}</strong>
                <code v-else-if="seg.kind === 'code'" class="px-1.5 py-0.5 rounded bg-brand-surface-alt text-brand-primary font-mono text-[11px]">{{ seg.value }}</code>
                <span v-else>{{ seg.value }}</span>
              </template>
            </div>
          </div>

          <!-- Burbuja del Usuario (editable) -->
          <div v-else class="max-w-[85%] sm:max-w-[75%] flex flex-col items-end gap-1">
            <div
              v-if="editandoTurnIndex === msg.turnIndex"
              class="w-full min-w-[220px] bg-white border border-brand-primary rounded-2xl p-2.5 shadow-sm space-y-2"
            >
              <input
                v-model="editTexto"
                type="text"
                @keyup.enter="guardarEdicion"
                class="w-full px-2.5 py-1.5 text-xs bg-brand-surface border border-brand-border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-primary font-semibold text-brand-ink"
              />
              <div class="flex justify-end gap-1.5">
                <button
                  type="button"
                  @click="cancelarEdicion"
                  class="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-600 text-[11px] font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  @click="guardarEdicion"
                  class="px-2.5 py-1 rounded-lg bg-brand-primary text-white text-[11px] font-bold cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </div>

            <div
              v-else
              class="group bg-brand-primary text-white rounded-2xl rounded-tr-sm px-3.5 py-2 text-xs sm:text-[13px] font-medium shadow-xs flex items-center gap-2"
            >
              <span>{{ msg.text }}</span>
              <button
                type="button"
                :data-testid="`calc-edit-turn-${msg.turnIndex}`"
                @click="iniciarEdicion(msg)"
                class="opacity-75 hover:opacity-100 text-white/90 hover:text-white transition cursor-pointer shrink-0"
                title="Editar esta respuesta"
                aria-label="Editar esta respuesta"
              >
                <i class="bi bi-pencil-fill text-[10px]"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Botón final dentro del chat: Enviar cotización a WhatsApp -->
        <div v-if="chatComputado.isComplete" class="pt-2 flex flex-col items-start pl-9 gap-2">
          <button
            type="button"
            data-testid="calc-whatsapp-btn"
            @click="emit('abrir-whatsapp')"
            class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
          >
            <i class="bi bi-whatsapp text-sm"></i>
            <span>Enviar cotización a WhatsApp</span>
          </button>
          <p class="text-[11px] text-gray-500">
            ¿Algo cambió? Toca el lápiz <i class="bi bi-pencil-fill text-[10px]"></i> en cualquiera de tus respuestas para recalcular al instante.
          </p>
        </div>
      </div>

      <!-- Feedback de auditoría IA / validación (fijo sobre el input) -->
      <div
        v-if="errorAuditoria"
        data-testid="calc-audit-feedback"
        class="shrink-0 px-4 py-2 bg-amber-50 border-t border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2"
      >
        <i class="bi bi-shield-exclamation text-amber-600 shrink-0"></i>
        <span>{{ errorAuditoria }}</span>
      </div>

      <!-- Chips de respuesta rápida + Barra guiada + Input fijo abajo -->
      <div class="shrink-0 px-3 pt-2.5 pb-safe-3 sm:p-4 sm:pb-safe-4 border-t border-brand-border bg-white space-y-2">
        <CalculadoraGuidedItemBar
          v-if="!chatComputado.isComplete && ['receta', 'empaque', 'insumo'].includes(chatComputado.currentStep)"
          :step="chatComputado.currentStep"
          :product-type="chatComputado.productType"
          :cantidad-produccion="Number(chatComputado.draft?.cantidadProduccion || 1)"
          :currency-symbol="symbol"
          :disabled="auditando"
          @submit-item="(texto) => emit('enviar-respuesta', texto)"
        />

        <div v-if="chatComputado.chips?.length && !chatComputado.isComplete" class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            v-for="chip in chatComputado.chips"
            :key="chip.value"
            type="button"
            :disabled="auditando"
            @click="usarChip(chip)"
            class="px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            :class="chip.primary
              ? 'bg-brand-primary text-white hover:bg-brand-primary-hover shadow-2xs'
              : 'bg-brand-surface hover:bg-brand-surface-alt text-brand-ink border border-brand-border'"
          >
            <i v-if="chip.icon" :class="['bi', chip.icon]"></i>
            <span>{{ chip.label }}</span>
          </button>
        </div>

        <form @submit.prevent="manejarEnvio" class="flex items-center gap-2">
          <input
            v-model="inputTexto"
            type="text"
            data-testid="calc-chat-input"
            :disabled="auditando || chatComputado.isComplete"
            :placeholder="chatComputado.placeholder || 'Escribe tu respuesta...'"
            class="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none text-brand-ink font-medium disabled:opacity-60"
          />
          <button
            type="submit"
            data-testid="calc-chat-send-btn"
            :disabled="auditando || chatComputado.isComplete || !inputTexto.trim()"
            class="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            aria-label="Enviar respuesta"
          >
            <i v-if="auditando" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-send-fill"></i>
            <span class="hidden sm:inline">{{ auditando ? 'Auditando...' : 'Enviar' }}</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
