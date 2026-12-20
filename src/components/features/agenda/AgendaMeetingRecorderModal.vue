<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import WanterNotebookAnimation from './WanterNotebookAnimation.vue'
import {
  generarMinutaDesdeTranscripcion,
  transcribirAudioRemoto
} from '../../../services/agendaMinutesAi'
import { generarMinutaPdf } from '../../../utils/minutaPdf'

const MAX_SECONDS = 300 // 5 minutos máximo

const props = defineProps({
  open: { type: Boolean, default: false },
  businessName: { type: String, default: 'Wanter' }
})

const emit = defineEmits(['close', 'save-minute-task', 'save-minute-doc'])

const estado = ref('inactivo') // 'inactivo' | 'grabando' | 'pausado' | 'procesando' | 'listo'
const segundos = ref(0)
const transcripcion = ref('')
const transcripcionInterina = ref('')
const errorMic = ref('')
const minutaGenerada = ref(null)

let timerInterval = null
let mediaRecorder = null
let mediaStream = null
let audioChunks = []
let speechRec = null
let debeEscucharVoz = false

const tiempoFormateado = computed(() => {
  const m = String(Math.floor(segundos.value / 60)).padStart(2, '0')
  const s = String(segundos.value % 60).padStart(2, '0')
  return `${m}:${s}`
})

const progresoPct = computed(() => Math.min(100, (segundos.value / MAX_SECONDS) * 100))

const limpiarRecursosAudio = () => {
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
  debeEscucharVoz = false
  if (speechRec) {
    try {
      speechRec.stop()
    } catch {
      // Ignorar
    }
    speechRec = null
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop())
    mediaStream = null
  }
}

const iniciarReconocimientoVoz = () => {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRec) return

  const rec = new SpeechRec()
  rec.lang = 'es-ES'
  rec.continuous = true
  rec.interimResults = true
  debeEscucharVoz = true

  rec.onresult = (event) => {
    let interim = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const piece = event.results[i][0]?.transcript || ''
      if (event.results[i].isFinal) {
        transcripcion.value = `${transcripcion.value} ${piece}`.trim()
      } else {
        interim += piece
      }
    }
    transcripcionInterina.value = interim.trim()
  }

  rec.onend = () => {
    transcripcionInterina.value = ''
    if (debeEscucharVoz && estado.value === 'grabando') {
      try {
        rec.start()
      } catch {
        // Ignorar reinicio rápido
      }
    }
  }

  rec.onerror = () => {
    // Fallback silencioso a MediaRecorder + Whisper/edición manual
  }

  try {
    rec.start()
    speechRec = rec
  } catch {
    // Sin Web Speech API disponible
  }
}

const arrancarTemporizador = () => {
  if (timerInterval) clearInterval(timerInterval)
  timerInterval = setInterval(() => {
    segundos.value += 1
    if (segundos.value >= MAX_SECONDS) {
      detenerYProcesar()
    }
  }, 1000)
}

const iniciarOReanudar = async () => {
  errorMic.value = ''
  if (estado.value === 'grabando' || estado.value === 'procesando') return

  if (estado.value === 'pausado') {
    if (mediaRecorder && mediaRecorder.state === 'paused') {
      try {
        mediaRecorder.resume()
      } catch {
        // Ignorar
      }
    }
    estado.value = 'grabando'
    iniciarReconocimientoVoz()
    arrancarTemporizador()
    return
  }

  // Nueva grabación
  segundos.value = 0
  minutaGenerada.value = null
  audioChunks = []

  try {
    if (navigator?.mediaDevices?.getUserMedia) {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (typeof MediaRecorder !== 'undefined') {
        mediaRecorder = new MediaRecorder(mediaStream)
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) audioChunks.push(e.data)
        }
        mediaRecorder.start(1000)
      }
    }
  } catch {
    errorMic.value = 'No se pudo acceder al micrófono. Puedes escribir o dictar tus notas abajo y Wanter creará la minuta.'
  }

  estado.value = 'grabando'
  iniciarReconocimientoVoz()
  arrancarTemporizador()
}

const pausarGrabacion = () => {
  if (estado.value !== 'grabando') return
  if (timerInterval) {
    clearInterval(timerInterval)
    timerInterval = null
  }
  debeEscucharVoz = false
  if (speechRec) {
    try {
      speechRec.stop()
    } catch {
      // Ignorar
    }
    speechRec = null
  }
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    try {
      mediaRecorder.pause()
    } catch {
      // Ignorar
    }
  }
  estado.value = 'pausado'
}

const detenerMediaRecorder = () =>
  new Promise((resolve) => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      resolve(audioChunks.length ? new Blob(audioChunks, { type: 'audio/webm' }) : null)
      return
    }
    mediaRecorder.onstop = () => {
      resolve(audioChunks.length ? new Blob(audioChunks, { type: 'audio/webm' }) : null)
    }
    try {
      mediaRecorder.stop()
    } catch {
      resolve(null)
    }
  })

const detenerYProcesar = async () => {
  if (estado.value !== 'grabando' && estado.value !== 'pausado' && !transcripcion.value.trim()) {
    return
  }

  estado.value = 'procesando'
  const audioBlob = await detenerMediaRecorder()
  limpiarRecursosAudio()

  if (transcripcionInterina.value) {
    transcripcion.value = `${transcripcion.value} ${transcripcionInterina.value}`.trim()
    transcripcionInterina.value = ''
  }

  if (!transcripcion.value.trim() && audioBlob) {
    const transRemota = await transcribirAudioRemoto(audioBlob)
    if (transRemota) {
      transcripcion.value = transRemota
    }
  }

  const minuta = await generarMinutaDesdeTranscripcion(transcripcion.value, {
    businessName: props.businessName
  })

  const checklistItems = (minuta.checklist || []).map((texto, i) => ({
    id: `min_chk_${Date.now()}_${i}`,
    texto,
    hecho: false
  }))

  const payloadTarea = {
    titulo: minuta.titulo,
    descripcion: `Minuta (${tiempoFormateado.value}): ${minuta.resumen}`,
    fecha: minuta.fechaSugerida || new Date().toISOString().slice(0, 10),
    hora: minuta.horaSugerida || '',
    estado: 'pendiente',
    prioridad: minuta.prioridad || 'media',
    etiqueta: minuta.etiqueta || 'general',
    checklists: checklistItems.length
      ? [{ id: `chk_minuta_${Date.now()}`, titulo: 'Acuerdos de la reunión', items: checklistItems }]
      : []
  }

  minutaGenerada.value = {
    ...minuta,
    duracionTexto: tiempoFormateado.value,
    transcripcion: transcripcion.value.trim(),
    checklistItems,
    tareaPayload: payloadTarea
  }

  emit('save-minute-task', payloadTarea)
  estado.value = 'listo'
}

const descargarPdf = async () => {
  if (!minutaGenerada.value) return
  await generarMinutaPdf({
    titulo: minutaGenerada.value.titulo,
    fecha: minutaGenerada.value.fechaSugerida || new Date().toISOString().slice(0, 10),
    hora: minutaGenerada.value.horaSugerida || '',
    duracionTexto: minutaGenerada.value.duracionTexto,
    resumen: minutaGenerada.value.resumen,
    checklist: minutaGenerada.value.checklistItems,
    transcripcion: minutaGenerada.value.transcripcion,
    businessName: props.businessName
  })
}

const guardarEnDocumentos = () => {
  if (!minutaGenerada.value) return
  const m = minutaGenerada.value
  emit('save-minute-doc', {
    titulo: m.titulo,
    categoria: 'Minuta de reunión',
    bloques: [
      { id: `b1_${Date.now()}`, tipo: 'heading', texto: m.titulo },
      { id: `b2_${Date.now()}`, tipo: 'text', texto: m.resumen },
      ...(m.checklistItems || []).map((it, idx) => ({
        id: `b3_${Date.now()}_${idx}`,
        tipo: 'todo',
        texto: it.texto,
        hecho: false
      })),
      ...(m.transcripcion
        ? [{ id: `b4_${Date.now()}`, tipo: 'quote', texto: m.transcripcion }]
        : [])
    ]
  })
}

watch(() => props.open, (isOpen) => {
  if (!isOpen) {
    limpiarRecursosAudio()
    estado.value = 'inactivo'
    segundos.value = 0
    transcripcion.value = ''
    transcripcionInterina.value = ''
    errorMic.value = ''
    minutaGenerada.value = null
  }
})

onBeforeUnmount(() => {
  limpiarRecursosAudio()
})
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe pb-safe"
    @click.self="emit('close')"
  >
    <div class="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-brand-border shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden">
      <!-- Header -->
      <div class="px-5 py-3.5 border-b border-brand-border flex items-center justify-between bg-brand-surface">
        <div class="flex items-center gap-2">
          <span class="w-8 h-8 rounded-xl bg-brand-primary text-white flex items-center justify-center text-sm">
            <i class="bi bi-mic-fill"></i>
          </span>
          <div>
            <h3 class="text-sm font-extrabold text-brand-ink leading-tight">Minuta de Reunión</h3>
            <p class="text-[11px] text-gray-500">Máximo 5 minutos · Wanter resume en tu To-Do</p>
          </div>
        </div>
        <button
          type="button"
          @click="emit('close')"
          class="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 flex items-center justify-center cursor-pointer"
        >
          <i class="bi bi-x-lg text-sm"></i>
        </button>
      </div>

      <!-- Cuerpo scrollable -->
      <div class="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain flex-1">
        <!-- Centro: Animación de Wanter anotando + Timer -->
        <div class="bg-brand-surface/80 rounded-2xl border border-brand-border p-4 flex flex-col items-center space-y-3">
          <WanterNotebookAnimation :estado="estado" />

          <!-- Temporizador 00:00 / 05:00 -->
          <div class="w-full max-w-xs space-y-1.5">
            <div class="flex items-center justify-between text-xs font-extrabold tabular-nums">
              <span class="text-brand-ink">{{ tiempoFormateado }}</span>
              <span class="text-gray-400">05:00 máx</span>
            </div>
            <div class="h-1.5 w-full rounded-full bg-zinc-200 overflow-hidden">
              <div
                class="h-full bg-brand-primary transition-all duration-300"
                :style="{ width: `${progresoPct}%` }"
              ></div>
            </div>
          </div>

          <!-- Controles de Play / Pausa / Stop centrados debajo de Wanter -->
          <div v-if="estado !== 'listo'" class="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              data-testid="recorder-play-btn"
              :disabled="estado === 'grabando' || estado === 'procesando'"
              @click="iniciarOReanudar"
              class="w-12 h-12 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white shadow-md transition flex items-center justify-center text-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              :title="estado === 'pausado' ? 'Reanudar' : 'Grabar'"
              aria-label="Play o grabar"
            >
              <i class="bi bi-play-fill"></i>
            </button>

            <button
              type="button"
              data-testid="recorder-pause-btn"
              :disabled="estado !== 'grabando'"
              @click="pausarGrabacion"
              class="w-12 h-12 rounded-2xl bg-zinc-200 hover:bg-zinc-300 text-zinc-800 transition flex items-center justify-center text-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Pausar"
              aria-label="Pausar"
            >
              <i class="bi bi-pause-fill"></i>
            </button>

            <button
              type="button"
              data-testid="recorder-stop-btn"
              :disabled="estado === 'procesando' || (estado === 'inactivo' && !transcripcion.trim())"
              @click="detenerYProcesar"
              class="w-12 h-12 rounded-2xl bg-brand-ink hover:bg-zinc-800 text-white shadow-md transition flex items-center justify-center text-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Finalizar y sacar minuta"
              aria-label="Stop y generar minuta"
            >
              <i v-if="estado === 'procesando'" class="bi bi-arrow-repeat animate-spin"></i>
              <i v-else class="bi bi-stop-fill"></i>
            </button>
          </div>
        </div>

        <p v-if="errorMic" class="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {{ errorMic }}
        </p>

        <!-- Transcripción en vivo o notas manuales -->
        <div v-if="estado !== 'listo'" class="space-y-1">
          <label class="block text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Transcripción en vivo / Notas rápidas
          </label>
          <textarea
            v-model="transcripcion"
            rows="3"
            data-testid="recorder-transcript-input"
            placeholder="Habla claro mientras grabas (o escribe aquí los puntos de la reunión)..."
            class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none text-brand-ink"
          ></textarea>
          <p v-if="transcripcionInterina" class="text-[11px] text-brand-primary italic">
            Escuchando: "{{ transcripcionInterina }}"
          </p>
        </div>

        <!-- Resultado de Minuta generada -->
        <div v-else-if="minutaGenerada" data-testid="recorder-minuta-result" class="space-y-3">
          <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <h4 class="text-sm font-extrabold text-emerald-950">{{ minutaGenerada.titulo }}</h4>
              <span class="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                En To-Do
              </span>
            </div>
            <p class="text-xs text-emerald-900 leading-relaxed">{{ minutaGenerada.resumen }}</p>

            <ul v-if="minutaGenerada.checklistItems?.length" class="space-y-1 pt-1">
              <li
                v-for="item in minutaGenerada.checklistItems"
                :key="item.id"
                class="text-xs text-emerald-900 flex items-center gap-1.5"
              >
                <i class="bi bi-check2-square text-emerald-700"></i>
                <span>{{ item.texto }}</span>
              </li>
            </ul>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="recorder-download-pdf-btn"
              @click="descargarPdf"
              class="py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <i class="bi bi-file-earmark-pdf-fill"></i>
              <span>Guardar minuta (PDF)</span>
            </button>

            <button
              type="button"
              data-testid="recorder-save-doc-btn"
              @click="guardarEnDocumentos"
              class="py-2.5 px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-brand-ink border border-brand-border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <i class="bi bi-journal-plus"></i>
              <span>Archivar en Docs</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
