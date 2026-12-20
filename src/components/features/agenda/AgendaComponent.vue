<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAgenda } from '../../../composables/useAgenda'
import { usePedidos } from '../../../composables/usePedidos'
import { useClientes } from '../../../composables/useClientes'
import { useDocumentos } from '../../../composables/useDocumentos'
import { useNotificaciones } from '../../../composables/useNotificaciones'
import { useToast } from '../../../composables/useToast'
import { useAuthStore } from '../../../stores/authStore'
import { generarMinutaPdf } from '../../../utils/minutaPdf'
import AgendaCalendarGrid from './AgendaCalendarGrid.vue'
import AgendaTodoList from './AgendaTodoList.vue'
import AgendaTaskModal from './AgendaTaskModal.vue'
import AgendaDocumentsPanel from './AgendaDocumentsPanel.vue'
import AgendaMeetingRecorderModal from './AgendaMeetingRecorderModal.vue'

const authStore = useAuthStore()
const toast = useToast()
const {
  tareas,
  stats,
  iniciarEscuchaAgenda,
  detenerEscucha,
  agregarTarea,
  actualizarTarea,
  cambiarEstadoTarea,
  toggleChecklistItem,
  quitarFechaTarea,
  eliminarTarea
} = useAgenda()

const {
  pedidos,
  iniciarEscuchaPedidos,
  detenerEscucha: detenerPedidos
} = usePedidos()

const { clientes } = useClientes()

const {
  documentos,
  iniciarEscuchaDocumentos,
  detenerEscucha: detenerDocs,
  guardarDocumento,
  eliminarDocumento
} = useDocumentos()

const { solicitarPermisoNotificaciones } = useNotificaciones()

const vistaActiva = ref('calendario')
const selectedDate = ref(new Date().toISOString().slice(0, 10))
const modalAbierto = ref(false)
const grabadoraAbierta = ref(false)
const tareaEditando = ref(null)
const defaultModalDate = ref('')
const defaultModalTime = ref('')

const abrirGrabadora = () => {
  grabadoraAbierta.value = true
}

const pedidosPorFecha = computed(() => {
  const map = {}
  for (const p of pedidos.value) {
    if (!p.fechaEntrega || p.estadoTaller === 'entregado') continue
    if (!map[p.fechaEntrega]) map[p.fechaEntrega] = []
    map[p.fechaEntrega].push(p)
  }
  return map
})

const abrirNueva = (fecha = '', hora = '') => {
  tareaEditando.value = null
  defaultModalDate.value = fecha
  defaultModalTime.value = hora
  modalAbierto.value = true
}

const abrirEditar = (tarea) => {
  tareaEditando.value = tarea
  defaultModalDate.value = tarea.fecha || ''
  defaultModalTime.value = tarea.hora || ''
  modalAbierto.value = true
}

const guardarTarea = async (form) => {
  try {
    if (form.recordatorioMinutos !== null && form.fecha) {
      await solicitarPermisoNotificaciones()
    }
    if (form.id) {
      await actualizarTarea(form.id, form)
      toast.success('Tarea actualizada')
    } else {
      await agregarTarea(form)
      toast.success('Tarea agregada a tu agenda')
    }
    modalAbierto.value = false
  } catch (err) {
    toast.error(err?.message || 'No se pudo guardar la tarea')
  }
}

const handleQuickAdd = async (titulo) => {
  try {
    await agregarTarea({ titulo })
    toast.success('Agregada a tu To-Do list')
  } catch (err) {
    toast.error(err?.message || 'No se pudo agregar')
  }
}

const handleToggleDone = async (tarea) => {
  const next = tarea.estado === 'completada' ? 'pendiente' : 'completada'
  await cambiarEstadoTarea(tarea.id, next)
}

const handleRemoveDate = async (id) => {
  await quitarFechaTarea(id)
  toast.info('Fecha quitada; la tarea pasó al To-Do general')
}

const handleDelete = async (id) => {
  await eliminarTarea(id)
  toast.info('Tarea eliminada')
}

const handleSaveDoc = async (doc) => {
  try {
    await guardarDocumento(doc)
    toast.success('Documento guardado')
  } catch (err) {
    toast.error(err?.message || 'No se pudo guardar el documento')
  }
}

const handleSaveMinuteTask = async (payload) => {
  try {
    await agregarTarea(payload)
    toast.success('Minuta guardada como tarea en tu To-Do')
  } catch (err) {
    toast.error(err?.message || 'No se pudo guardar la minuta en To-Do')
  }
}

const handleDownloadMinutePdf = async (tarea) => {
  const checklist = (tarea.checklists || []).flatMap(c => c.items || [])
  await generarMinutaPdf({
    titulo: tarea.titulo || 'Minuta de Reunión',
    fecha: tarea.fecha || new Date().toISOString().slice(0, 10),
    hora: tarea.hora || '',
    resumen: tarea.descripcion || '',
    checklist,
    businessName: authStore.user?.businessName || 'Wanter'
  })
  toast.success('PDF de minuta descargado')
}

onMounted(() => {
  iniciarEscuchaAgenda()
  iniciarEscuchaPedidos()
  iniciarEscuchaDocumentos()
})

onBeforeUnmount(() => {
  detenerEscucha()
  detenerPedidos()
  detenerDocs()
})
</script>

<template>
  <section class="space-y-3 sm:space-y-5">
    <!-- Header compacto en una sola fila -->
    <div class="flex items-center justify-between gap-2 bg-white px-4 py-3 sm:px-5 sm:py-4 rounded-2xl border border-brand-border shadow-xs">
      <div class="min-w-0">
        <h1 class="text-base sm:text-xl font-bold font-serif-title text-brand-ink truncate">
          Agenda, Tablero &amp; Documentos
        </h1>
        <p class="hidden sm:block text-xs text-gray-500 mt-0.5 truncate">
          Calendario cuadrado, To-Do agrupado, Kanban y minutas de reuniones con IA
        </p>
      </div>

      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          data-testid="agenda-record-btn"
          @click="abrirGrabadora"
          class="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-brand-primary-soft hover:bg-brand-primary text-brand-primary hover:text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          title="Grabar reunión (máx. 5 min) y generar minuta"
          aria-label="Grabar reunión"
        >
          <i class="bi bi-mic-fill"></i>
          <span class="hidden sm:inline">Reunión</span>
        </button>

        <button
          type="button"
          aria-label="Nueva tarea"
          @click="abrirNueva(vistaActiva === 'calendario' ? selectedDate : '')"
          class="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span class="sm:hidden">Tarea</span>
          <span class="hidden sm:inline">Nueva tarea</span>
        </button>
      </div>
    </div>

    <!-- 4 KPIs horizontales en 1 sola fila -->
    <div class="grid grid-cols-4 gap-1.5 sm:gap-3">
      <div class="bg-white rounded-xl sm:rounded-2xl border border-brand-border px-2 py-2 sm:p-3.5 shadow-xs min-w-0">
        <p class="text-[9px] sm:text-[11px] font-bold text-gray-400 uppercase truncate">Pendientes</p>
        <p class="text-sm sm:text-xl font-extrabold text-brand-ink tabular-nums mt-0.5">{{ stats.pendientes }}</p>
      </div>
      <div class="bg-white rounded-xl sm:rounded-2xl border border-brand-border px-2 py-2 sm:p-3.5 shadow-xs min-w-0">
        <p class="text-[9px] sm:text-[11px] font-bold text-gray-500 uppercase truncate">En curso</p>
        <p class="text-sm sm:text-xl font-extrabold text-brand-ink tabular-nums mt-0.5">{{ stats.enCurso }}</p>
      </div>
      <div class="bg-white rounded-xl sm:rounded-2xl border border-brand-border px-2 py-2 sm:p-3.5 shadow-xs min-w-0">
        <p class="text-[9px] sm:text-[11px] font-bold text-emerald-700 uppercase truncate">Listas</p>
        <p class="text-sm sm:text-xl font-extrabold text-emerald-600 tabular-nums mt-0.5">{{ stats.completadas }}</p>
      </div>
      <div class="bg-brand-primary rounded-xl sm:rounded-2xl px-2 py-2 sm:p-3.5 text-white shadow-sm min-w-0">
        <p class="text-[9px] sm:text-[11px] font-bold text-white/80 uppercase truncate">Alertas</p>
        <p class="text-sm sm:text-xl font-extrabold text-white tabular-nums mt-0.5">{{ stats.conRecordatorio }}</p>
      </div>
    </div>

    <!-- Navegación en 1 fila fija de 4 opciones -->
    <div class="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white border border-brand-border shadow-xs">
      <button
        type="button"
        @click="vistaActiva = 'calendario'"
        class="py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer truncate"
        :class="vistaActiva === 'calendario' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-calendar3 shrink-0"></i>
        <span class="truncate">Calendario</span>
      </button>
      <button
        type="button"
        @click="vistaActiva = 'lista'"
        class="py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer truncate"
        :class="vistaActiva === 'lista' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-list-check shrink-0"></i>
        <span class="truncate">To-Do</span>
      </button>
      <button
        type="button"
        @click="vistaActiva = 'tablero'"
        class="py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer truncate"
        :class="vistaActiva === 'tablero' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-kanban shrink-0"></i>
        <span class="truncate">Tablero</span>
      </button>
      <button
        type="button"
        @click="vistaActiva = 'documentos'"
        class="py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer truncate"
        :class="vistaActiva === 'documentos' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-journal-richtext shrink-0"></i>
        <span class="truncate">Docs ({{ documentos.length }})</span>
      </button>
    </div>

    <AgendaCalendarGrid
      v-if="vistaActiva === 'calendario'"
      :tareas="tareas"
      :pedidos-por-fecha="pedidosPorFecha"
      :selected-date="selectedDate"
      @select-date="selectedDate = $event"
      @create-on-date="abrirNueva"
      @edit-task="abrirEditar"
      @toggle-done="handleToggleDone"
      @toggle-checklist-item="toggleChecklistItem"
      @download-minute-pdf="handleDownloadMinutePdf"
      @remove-date="handleRemoveDate"
      @delete-task="handleDelete"
    />

    <AgendaDocumentsPanel
      v-else-if="vistaActiva === 'documentos'"
      :documentos="documentos"
      :pedidos="pedidos"
      :clientes="clientes"
      @save-doc="handleSaveDoc"
      @delete-doc="eliminarDocumento"
    />

    <AgendaTodoList
      v-else
      :tareas="tareas"
      :modo-tablero="vistaActiva === 'tablero'"
      @quick-add="handleQuickAdd"
      @record-meeting="abrirGrabadora"
      @download-minute-pdf="handleDownloadMinutePdf"
      @edit-task="abrirEditar"
      @toggle-done="handleToggleDone"
      @change-status="cambiarEstadoTarea"
      @toggle-checklist-item="toggleChecklistItem"
      @remove-date="handleRemoveDate"
      @delete-task="handleDelete"
    />

    <AgendaTaskModal
      :open="modalAbierto"
      :tarea="tareaEditando"
      :default-date="defaultModalDate"
      :default-time="defaultModalTime"
      @close="modalAbierto = false"
      @save="guardarTarea"
    />

    <AgendaMeetingRecorderModal
      :open="grabadoraAbierta"
      :business-name="authStore.user?.businessName || 'Wanter'"
      @close="grabadoraAbierta = false"
      @save-minute-task="handleSaveMinuteTask"
      @save-minute-doc="handleSaveDoc"
    />
  </section>
</template>
