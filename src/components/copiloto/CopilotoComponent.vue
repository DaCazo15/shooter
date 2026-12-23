<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useCopiloto } from '../../composables/useCopiloto'
import { useOfflineSync } from '../../composables/useOfflineSync'
import CopilotoTriggerButton from './CopilotoTriggerButton.vue'
import CopilotoHeader from './CopilotoHeader.vue'
import CopilotoMessageList from './CopilotoMessageList.vue'
import CopilotoInputBar from './CopilotoInputBar.vue'

const {
  mensajes,
  cargando,
  modoIA,
  obtenerDiagnostico,
  detenerContexto,
  enviarMensaje,
  reiniciarConversacion
} = useCopiloto()

const { isOnline, notifyOfflineRequired } = useOfflineSync()

const abierto = ref(false)
const inputTexto = ref('')
const messageListRef = ref(null)
const mensajeCopiadoId = ref(null)

const toggleChat = () => {
  if (!abierto.value && !isOnline.value) {
    notifyOfflineRequired()
    return
  }
  abierto.value = !abierto.value
  if (abierto.value) {
    messageListRef.value?.scrollToBottom()
  }
}

const handleEnviar = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  const texto = inputTexto.value.trim()
  if (!texto || cargando.value) return
  inputTexto.value = ''
  await enviarMensaje(texto)
}

const handleSuggest = async (texto) => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  await enviarMensaje(texto)
}

const handleReset = () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  reiniciarConversacion()
}

const copiarTexto = async (msg) => {
  try {
    const limpio = (msg.content || '').replace(/\*\*/g, '').replace(/---/g, '').trim()
    await navigator.clipboard.writeText(limpio)
    mensajeCopiadoId.value = msg.id
    setTimeout(() => {
      mensajeCopiadoId.value = null
    }, 2000)
  } catch (e) {
    console.warn('Error copiando al portapapeles:', e)
  }
}

const handleKeydown = (e) => {
  if (e.key === 'Escape' && abierto.value) {
    abierto.value = false
  }
}

onMounted(() => {
  obtenerDiagnostico()
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  detenerContexto()
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div>
    <CopilotoTriggerButton :abierto="abierto" :offline="!isOnline" @toggle="toggleChat" />

    <div
      v-if="abierto"
      @click="abierto = false"
      class="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 md:hidden"
    ></div>

    <transition name="claude-slide">
      <aside
        v-if="abierto"
        aria-label="Panel de wanter AI"
        class="fixed inset-y-0 right-0 z-50 w-full sm:max-w-lg sm:w-120 bg-brand-surface shadow-2xl flex flex-col border-l border-brand-border overflow-hidden pt-safe pb-safe"
      >
        <CopilotoHeader
          :modo-ia="modoIA"
          @reset="handleReset"
          @close="abierto = false"
        />

        <div
          v-if="!isOnline"
          data-testid="copiloto-offline-banner"
          class="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-700 text-[11px] font-semibold flex items-center gap-2 shrink-0"
        >
          <i class="bi bi-wifi-off text-zinc-500 text-sm shrink-0"></i>
          <span>
            Sin conexión a internet. Wanter AI quedó inhabilitado; si cierras este panel quedará clausurado hasta reconectarte.
          </span>
        </div>

        <CopilotoMessageList
          ref="messageListRef"
          :mensajes="mensajes"
          :cargando="cargando"
          :mensaje-copiado-id="mensajeCopiadoId"
          :offline="!isOnline"
          @copy="copiarTexto"
          @suggest="handleSuggest"
        />

        <CopilotoInputBar
          v-model="inputTexto"
          :disabled="cargando || !isOnline"
          :offline="!isOnline"
          @submit="handleEnviar"
        />
      </aside>
    </transition>
  </div>
</template>

<style scoped>
.claude-slide-enter-active,
.claude-slide-leave-active {
  transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease;
}

.claude-slide-enter-from,
.claude-slide-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
