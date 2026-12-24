<script setup>
import { ref, computed } from 'vue'
import { AGENDA_ESTADOS, AGENDA_ETIQUETAS, AGENDA_PRIORIDADES } from './agendaConstants'
import { useOfflineSync } from '../../../composables/useOfflineSync'

const { isOnline } = useOfflineSync()

const props = defineProps({
  tareas: { type: Array, default: () => [] },
  modoTablero: { type: Boolean, default: false }
})

const emit = defineEmits([
  'quick-add',
  'new-task',
  'record-meeting',
  'download-minute-pdf',
  'edit-task',
  'toggle-done',
  'change-status',
  'toggle-checklist-item',
  'remove-date',
  'delete-task'
])

const todayIso = new Date().toISOString().slice(0, 10)

const quickTitle = ref('')
const busqueda = ref('')
const filtroEstado = ref('todas')
const filtroPrioridad = ref('todas')
const filtroEtiqueta = ref('todas')
const draggingTaskId = ref('')
const dragOverCol = ref('')
const boardRef = ref(null)

const submitQuick = () => {
  const titulo = quickTitle.value.trim()
  if (!titulo) {
    emit('new-task')
    return
  }
  emit('quick-add', titulo)
  quickTitle.value = ''
}

const tareasFiltradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return props.tareas.filter(t => {
    if (!props.modoTablero && filtroEstado.value !== 'todas' && t.estado !== filtroEstado.value) {
      return false
    }
    if (filtroPrioridad.value !== 'todas' && t.prioridad !== filtroPrioridad.value) {
      return false
    }
    if (filtroEtiqueta.value !== 'todas' && t.etiqueta !== filtroEtiqueta.value) {
      return false
    }
    if (q) {
      const txt = `${t.titulo || ''} ${t.descripcion || ''}`.toLowerCase()
      if (!txt.includes(q)) return false
    }
    return true
  })
})

const irColumnaTablero = (colIdx) => {
  const el = boardRef.value
  if (!el) return
  const child = el.children[colIdx]
  if (child && typeof child.scrollIntoView === 'function') {
    child.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }
}

const moverEstado = (tarea, dir) => {
  const idx = AGENDA_ESTADOS.findIndex(e => e.id === tarea.estado)
  const next = AGENDA_ESTADOS[idx + dir]
  if (next) emit('change-status', tarea.id, next.id)
}

const onDragStart = (tareaId, event) => {
  draggingTaskId.value = tareaId
  if (event?.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', tareaId)
  }
}

const onDropColumn = (colId, event) => {
  const id = draggingTaskId.value || event?.dataTransfer?.getData('text/plain')
  dragOverCol.value = ''
  draggingTaskId.value = ''
  if (id) {
    emit('change-status', id, colId)
  }
}

const checklistProgress = (checklists = []) => {
  let total = 0
  let done = 0
  for (const c of checklists) {
    for (const it of c.items || []) {
      total += 1
      if (it.hecho) done += 1
    }
  }
  return { total, done }
}

const tareasAgrupadasTodo = computed(() => {
  const hoy = []
  const proximas = []
  const sinFecha = []

  for (const t of tareasFiltradas.value) {
    if (!t.fecha) {
      sinFecha.push(t)
    } else if (t.fecha <= todayIso) {
      hoy.push(t)
    } else {
      proximas.push(t)
    }
  }

  return [
    { id: 'hoy', titulo: 'Para Hoy & Atrasadas', items: hoy },
    { id: 'proximas', titulo: 'Próximos días', items: proximas },
    { id: 'bandeja', titulo: 'Sin fecha (Bandeja)', items: sinFecha }
  ].filter(g => g.items.length > 0)
})

const prioridadMeta = (id) =>
  AGENDA_PRIORIDADES.find(p => p.id === id) || AGENDA_PRIORIDADES[1]

const etiquetaMeta = (id) =>
  AGENDA_ETIQUETAS.find(e => e.id === id) || AGENDA_ETIQUETAS[0]
</script>

<template>
  <div class="space-y-4">
    <form
      @submit.prevent="submitQuick"
      class="bg-white rounded-2xl border border-brand-border p-2 flex items-center gap-1.5 sm:gap-2 shadow-xs"
    >
      <i class="bi bi-plus-circle-fill text-brand-primary text-lg pl-2"></i>
      <input
        v-model="quickTitle"
        type="text"
        placeholder="Agregar tarea rápida al To-Do..."
        class="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-brand-ink placeholder:text-gray-400 focus:outline-none py-1.5"
      />
      <button
        type="button"
        data-testid="agenda-record-btn"
        :aria-disabled="!isOnline"
        @click="$emit('record-meeting')"
        class="px-2.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
        :class="!isOnline
          ? 'bg-zinc-200 text-zinc-400 border border-zinc-300 grayscale'
          : 'bg-brand-primary-soft hover:bg-brand-primary text-brand-primary hover:text-white'"
        :title="!isOnline ? 'Requiere conexión a internet' : 'Grabar reunión (máx. 5 min) y sacar minuta'"
      >
        <i :class="!isOnline ? 'bi bi-wifi-off' : 'bi bi-mic-fill'"></i>
        <span class="hidden sm:inline">Minuta</span>
      </button>
      <button
        type="submit"
        class="px-3.5 sm:px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition shrink-0 cursor-pointer"
      >
        Añadir
      </button>
    </form>

    <!-- Filtros limpios (búsqueda + prioridad + etiquetas en chips sin select) -->
    <div class="bg-white rounded-2xl border border-brand-border p-3 space-y-2.5 shadow-xs">
      <div class="flex items-center gap-2">
        <div class="relative flex-1">
          <i class="bi bi-search text-xs text-gray-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input
            v-model="busqueda"
            type="text"
            placeholder="Buscar tarea..."
            class="w-full pl-8 pr-3 py-1.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </div>
        <button
          v-if="modoTablero"
          type="button"
          @click="$emit('new-task')"
          class="px-3 py-1.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Tarea</span>
        </button>
      </div>

      <!-- Chips de estado (en To-Do) o acceso rápido de columnas (en Tablero) + Prioridad -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <template v-if="!modoTablero">
          <button
            type="button"
            @click="filtroEstado = 'todas'"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 cursor-pointer"
            :class="filtroEstado === 'todas' ? 'bg-brand-ink text-white' : 'bg-brand-surface text-gray-600'"
          >
            Todas ({{ tareas.length }})
          </button>
          <button
            v-for="est in AGENDA_ESTADOS"
            :key="est.id"
            type="button"
            @click="filtroEstado = est.id"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 cursor-pointer"
            :class="filtroEstado === est.id ? 'bg-brand-primary text-white' : 'bg-brand-surface text-gray-600'"
          >
            {{ est.label }}
          </button>
        </template>

        <template v-else>
          <button
            v-for="(col, colIdx) in AGENDA_ESTADOS"
            :key="`jump_${col.id}`"
            type="button"
            @click="irColumnaTablero(colIdx)"
            class="md:hidden px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-surface border border-brand-border text-brand-ink shrink-0 cursor-pointer"
          >
            {{ col.label }} ({{ tareasFiltradas.filter(t => t.estado === col.id).length }})
          </button>
        </template>

        <span class="text-gray-300 text-xs px-0.5">|</span>

        <button
          v-for="prio in [{ id: 'todas', label: 'Prioridad: Todas' }, ...AGENDA_PRIORIDADES]"
          :key="`prio_${prio.id}`"
          type="button"
          @click="filtroPrioridad = prio.id"
          class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 cursor-pointer"
          :class="filtroPrioridad === prio.id ? 'bg-brand-ink text-white' : 'bg-brand-surface text-gray-600'"
        >
          {{ prio.label }}
        </button>
      </div>

      <!-- Chips horizontales de etiquetas -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          @click="filtroEtiqueta = 'todas'"
          class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition shrink-0 cursor-pointer"
          :class="filtroEtiqueta === 'todas' ? 'bg-brand-primary text-white' : 'bg-brand-surface text-gray-500'"
        >
          Todas las etiquetas
        </button>
        <button
          v-for="et in AGENDA_ETIQUETAS"
          :key="et.id"
          type="button"
          @click="filtroEtiqueta = et.id"
          class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
          :class="filtroEtiqueta === et.id ? 'bg-brand-primary text-white' : 'bg-brand-surface text-gray-600'"
        >
          <i :class="['bi', et.icon]"></i>
          <span>{{ et.label }}</span>
        </button>
      </div>
    </div>

    <!-- Tablero Kanban Horizontal tipo Trello en móvil + grilla 3 cols en escritorio -->
    <div
      v-if="modoTablero"
      ref="boardRef"
      data-testid="agenda-kanban-board"
      class="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:overflow-visible"
    >
      <div
        v-for="(col, colIdx) in AGENDA_ESTADOS"
        :key="col.id"
        @dragover.prevent="dragOverCol = col.id"
        @dragleave="dragOverCol = ''"
        @drop="onDropColumn(col.id, $event)"
        class="min-w-[82vw] sm:min-w-[300px] md:min-w-0 snap-center shrink-0 bg-white rounded-2xl border p-3.5 flex flex-col gap-2.5 min-h-64 transition"
        :class="dragOverCol === col.id ? 'border-brand-primary ring-2 ring-brand-primary/25 bg-brand-primary-soft/20' : 'border-brand-border'"
      >
        <div class="flex items-center justify-between">
          <span class="px-2.5 py-1 rounded-full text-xs font-extrabold" :class="col.badgeClass">
            {{ col.label }}
          </span>
          <span class="text-xs font-bold text-gray-400">
            {{ tareasFiltradas.filter(t => t.estado === col.id).length }}
          </span>
        </div>

        <div class="space-y-2.5">
          <div
            v-for="tarea in tareasFiltradas.filter(t => t.estado === col.id)"
            :key="tarea.id"
            draggable="true"
            @dragstart="onDragStart(tarea.id, $event)"
            class="p-3 rounded-2xl border border-brand-border bg-brand-surface/70 space-y-2 cursor-grab active:cursor-grabbing hover:border-brand-primary/60 transition"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="text-xs font-extrabold text-brand-ink">{{ tarea.titulo }}</p>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                :class="prioridadMeta(tarea.prioridad).badgeClass"
              >
                {{ prioridadMeta(tarea.prioridad).label }}
              </span>
            </div>

            <p v-if="tarea.descripcion" class="text-[11px] text-gray-500 line-clamp-2">
              {{ tarea.descripcion }}
            </p>

            <!-- Checklists múltiples dentro de la tarjeta -->
            <div v-if="(tarea.checklists || []).length > 0" class="space-y-2 pt-1">
              <div
                v-for="chk in tarea.checklists"
                :key="chk.id"
                class="p-2 rounded-xl bg-white border border-brand-border/80 space-y-1"
              >
                <p class="text-[10px] font-extrabold text-brand-primary uppercase">{{ chk.titulo }}</p>
                <label
                  v-for="it in chk.items"
                  :key="it.id"
                  class="flex items-center gap-1.5 text-[11px] text-brand-ink cursor-pointer"
                >
                  <input
                    type="checkbox"
                    :checked="it.hecho"
                    @change="$emit('toggle-checklist-item', tarea.id, chk.id, it.id)"
                    class="accent-brand-primary"
                  />
                  <span :class="it.hecho ? 'line-through text-gray-400' : ''">{{ it.texto }}</span>
                </label>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-[10px] font-bold text-gray-500">
              <span v-if="tarea.fecha" class="inline-flex items-center gap-1 text-brand-primary">
                <i class="bi bi-calendar-event"></i> {{ tarea.fecha }} {{ tarea.hora }}
              </span>
              <span v-if="tarea.recurrencia && tarea.recurrencia !== 'ninguna'" class="text-brand-accent">
                <i class="bi bi-arrow-repeat"></i> {{ tarea.recurrencia }}
              </span>
            </div>

            <div class="flex items-center justify-between gap-1 pt-2 border-t border-brand-border/60">
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  :disabled="colIdx === 0"
                  @click="moverEstado(tarea, -1)"
                  class="w-7 h-7 rounded-lg bg-white border border-brand-border text-xs text-gray-600 hover:text-brand-primary disabled:opacity-30 cursor-pointer flex items-center justify-center"
                  title="Mover a columna anterior"
                >
                  <i class="bi bi-chevron-left"></i>
                </button>
                <button
                  type="button"
                  :disabled="colIdx === AGENDA_ESTADOS.length - 1"
                  @click="moverEstado(tarea, 1)"
                  class="w-7 h-7 rounded-lg bg-white border border-brand-border text-xs text-gray-600 hover:text-brand-primary disabled:opacity-30 cursor-pointer flex items-center justify-center"
                  title="Mover a siguiente columna"
                >
                  <i class="bi bi-chevron-right"></i>
                </button>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="$emit('edit-task', tarea)"
                  class="text-[11px] font-bold text-brand-primary hover:underline cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  @click="$emit('delete-task', tarea.id)"
                  class="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Vista Lista To-Do agrupada (Para Hoy / Próximos / Sin fecha) -->
    <div v-else class="space-y-4">
      <div
        v-for="grupo in tareasAgrupadasTodo"
        :key="grupo.id"
        class="bg-white rounded-3xl border border-brand-border divide-y divide-brand-border overflow-hidden"
      >
        <div class="px-4 py-2.5 bg-brand-surface/70 flex items-center justify-between">
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
            {{ grupo.titulo }}
          </span>
          <span class="text-[11px] font-bold text-brand-primary">{{ grupo.items.length }}</span>
        </div>

        <div
          v-for="tarea in grupo.items"
          :key="tarea.id"
          class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-brand-surface/50 transition"
        >
          <div class="flex items-start gap-3 min-w-0 flex-1">
            <button
              type="button"
              @click="$emit('toggle-done', tarea)"
              class="mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer"
              :class="tarea.estado === 'completada'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-gray-300 bg-white hover:border-brand-primary'"
            >
              <i v-if="tarea.estado === 'completada'" class="bi bi-check text-xs"></i>
            </button>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <p
                  class="text-sm font-bold text-brand-ink"
                  :class="tarea.estado === 'completada' ? 'line-through text-gray-400' : ''"
                >
                  {{ tarea.titulo }}
                </p>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  :class="prioridadMeta(tarea.prioridad).badgeClass"
                >
                  {{ prioridadMeta(tarea.prioridad).label }}
                </span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-surface-alt text-gray-600">
                  <i :class="['bi', etiquetaMeta(tarea.etiqueta).icon]"></i>
                  {{ etiquetaMeta(tarea.etiqueta).label }}
                </span>
                <span
                  v-if="checklistProgress(tarea.checklists).total > 0"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-primary-soft text-brand-primary"
                >
                  <i class="bi bi-check2-square mr-0.5"></i>
                  {{ checklistProgress(tarea.checklists).done }}/{{ checklistProgress(tarea.checklists).total }}
                </span>
              </div>

              <p v-if="tarea.descripcion" class="text-xs text-gray-500 mt-1">
                {{ tarea.descripcion }}
              </p>

              <div v-if="(tarea.checklists || []).length > 0" class="mt-2 space-y-1">
                <div v-for="chk in tarea.checklists" :key="chk.id" class="space-y-1">
                  <label
                    v-for="it in chk.items"
                    :key="it.id"
                    class="flex items-center gap-1.5 text-xs text-brand-ink cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      :checked="it.hecho"
                      @change="$emit('toggle-checklist-item', tarea.id, chk.id, it.id)"
                      class="accent-brand-primary"
                    />
                    <span :class="it.hecho ? 'line-through text-gray-400' : ''">{{ it.texto }}</span>
                  </label>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] font-semibold text-gray-500">
                <span v-if="tarea.fecha" class="inline-flex items-center gap-1 text-brand-primary">
                  <i class="bi bi-calendar3"></i> {{ tarea.fecha }}{{ tarea.hora ? ` · ${tarea.hora}` : '' }}
                </span>
                <span v-else class="text-gray-400">Sin fecha en calendario</span>
                <span v-if="tarea.recurrencia && tarea.recurrencia !== 'ninguna'" class="inline-flex items-center gap-1 text-brand-primary">
                  <i class="bi bi-arrow-repeat"></i> {{ tarea.recurrencia }}
                </span>
                <span v-if="tarea.recordatorioAt" class="inline-flex items-center gap-1 text-brand-primary">
                  <i class="bi bi-bell-fill"></i> Recordatorio
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center flex-wrap gap-1.5 self-end sm:self-center shrink-0">
            <button
              v-if="(tarea.checklists || []).length > 0 || String(tarea.descripcion || '').includes('Minuta')"
              type="button"
              @click="$emit('download-minute-pdf', tarea)"
              class="px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100 transition cursor-pointer"
            >
              <i class="bi bi-file-earmark-pdf-fill mr-1"></i>Minuta PDF
            </button>
            <button
              v-if="tarea.fecha"
              type="button"
              @click="$emit('remove-date', tarea.id)"
              class="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-bold hover:bg-amber-100 transition cursor-pointer"
            >
              <i class="bi bi-calendar-x mr-1"></i>Quitar fecha
            </button>
            <button
              type="button"
              @click="$emit('edit-task', tarea)"
              class="px-2.5 py-1.5 rounded-xl border border-brand-border text-xs font-bold text-brand-ink hover:bg-brand-surface-alt transition cursor-pointer"
            >
              Editar
            </button>
            <button
              type="button"
              @click="$emit('delete-task', tarea.id)"
              class="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              aria-label="Eliminar tarea"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>

      <div v-if="tareasFiltradas.length === 0" class="bg-white rounded-3xl border border-brand-border p-10 text-center text-gray-400">
        <i class="bi bi-check2-square text-3xl block mb-2"></i>
        <p class="text-xs font-semibold">No hay tareas con este filtro. ¡Agrega una arriba o graba una reunión!</p>
      </div>
    </div>
  </div>
</template>
