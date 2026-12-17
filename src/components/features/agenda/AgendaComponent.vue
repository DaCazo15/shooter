<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAgenda } from '../../../composables/useAgenda'
import { usePedidos } from '../../../composables/usePedidos'
import { useClientes } from '../../../composables/useClientes'
import { useDocumentos } from '../../../composables/useDocumentos'
import { useNotificaciones } from '../../../composables/useNotificaciones'
import { useToast } from '../../../composables/useToast'
import AgendaCalendarGrid from './AgendaCalendarGrid.vue'
import AgendaTodoList from './AgendaTodoList.vue'
import AgendaTaskModal from './AgendaTaskModal.vue'
import AgendaDocumentsPanel from './AgendaDocumentsPanel.vue'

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
const tareaEditando = ref(null)
const defaultModalDate = ref('')
const defaultModalTime = ref('')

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
  <section class="space-y-6">
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-extrabold text-brand-ink flex items-center gap-2.5">
          <span class="w-10 h-10 rounded-2xl bg-brand-primary-soft text-brand-primary flex items-center justify-center">
            <i class="bi bi-calendar2-check-fill"></i>
          </span>
          Agenda, Tablero &amp; Documentos
        </h2>
        <p class="text-xs text-gray-500 mt-1">
          Calendario por horas y recurrencias, To-Do, Kanban drag-and-drop y notas por bloques vinculadas.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex flex-wrap p-1 rounded-2xl bg-white border border-brand-border">
          <button
            type="button"
            @click="vistaActiva = 'calendario'"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
            :class="vistaActiva === 'calendario' ? 'bg-brand-primary text-white' : 'text-gray-600'"
          >
            <i class="bi bi-calendar3 mr-1"></i>Calendario
          </button>
          <button
            type="button"
            @click="vistaActiva = 'lista'"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
            :class="vistaActiva === 'lista' ? 'bg-brand-primary text-white' : 'text-gray-600'"
          >
            <i class="bi bi-list-check mr-1"></i>To-Do
          </button>
          <button
            type="button"
            @click="vistaActiva = 'tablero'"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
            :class="vistaActiva === 'tablero' ? 'bg-brand-primary text-white' : 'text-gray-600'"
          >
            <i class="bi bi-kanban mr-1"></i>Tablero
          </button>
          <button
            type="button"
            @click="vistaActiva = 'documentos'"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
            :class="vistaActiva === 'documentos' ? 'bg-brand-primary text-white' : 'text-gray-600'"
          >
            <i class="bi bi-journal-richtext mr-1"></i>Documentos ({{ documentos.length }})
          </button>
        </div>

        <button
          type="button"
          @click="abrirNueva(vistaActiva === 'calendario' ? selectedDate : '')"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Nueva tarea</span>
        </button>
      </div>
    </div>

    <!-- KPIs rápidos -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div class="bg-white rounded-2xl border border-brand-border p-3.5">
        <p class="text-[11px] font-bold text-gray-400 uppercase">Pendientes</p>
        <p class="text-xl font-extrabold text-brand-ink mt-0.5">{{ stats.pendientes }}</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-3.5">
        <p class="text-[11px] font-bold text-gray-400 uppercase">En curso</p>
        <p class="text-xl font-extrabold text-brand-accent mt-0.5">{{ stats.enCurso }}</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-3.5">
        <p class="text-[11px] font-bold text-gray-400 uppercase">Completadas</p>
        <p class="text-xl font-extrabold text-emerald-600 mt-0.5">{{ stats.completadas }}</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-3.5">
        <p class="text-[11px] font-bold text-gray-400 uppercase">Recordatorios</p>
        <p class="text-xl font-extrabold text-brand-primary mt-0.5">{{ stats.conRecordatorio }}</p>
      </div>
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
  </section>
</template>
