<script setup>
import { computed, ref } from 'vue'
import { DIAS_SEMANA_CORTOS, MESES_ES, AGENDA_PRIORIDADES } from './agendaConstants'

const props = defineProps({
  tareasPorFecha: { type: Object, default: () => ({}) },
  pedidosPorFecha: { type: Object, default: () => ({}) },
  selectedDate: { type: String, required: true }
})

const emit = defineEmits([
  'select-date',
  'create-on-date',
  'edit-task',
  'toggle-done',
  'remove-date',
  'delete-task'
])

const todayIso = new Date().toISOString().slice(0, 10)
const cursorYear = ref(Number(props.selectedDate.slice(0, 4)) || new Date().getFullYear())
const cursorMonth = ref((Number(props.selectedDate.slice(5, 7)) || new Date().getMonth() + 1) - 1)

const monthLabel = computed(() => `${MESES_ES[cursorMonth.value]} ${cursorYear.value}`)

const prevMonth = () => {
  if (cursorMonth.value === 0) {
    cursorMonth.value = 11
    cursorYear.value -= 1
  } else {
    cursorMonth.value -= 1
  }
}

const nextMonth = () => {
  if (cursorMonth.value === 11) {
    cursorMonth.value = 0
    cursorYear.value += 1
  } else {
    cursorMonth.value += 1
  }
}

const irHoy = () => {
  const now = new Date()
  cursorYear.value = now.getFullYear()
  cursorMonth.value = now.getMonth()
  emit('select-date', todayIso)
}

const calendarDays = computed(() => {
  const firstDay = new Date(cursorYear.value, cursorMonth.value, 1)
  const startOffset = (firstDay.getDay() + 6) % 7 // Lunes = 0
  const daysInMonth = new Date(cursorYear.value, cursorMonth.value + 1, 0).getDate()
  const prevMonthDays = new Date(cursorYear.value, cursorMonth.value, 0).getDate()

  const cells = []
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i
    const dt = new Date(cursorYear.value, cursorMonth.value - 1, d)
    cells.push({
      iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
      inMonth: false
    })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${cursorYear.value}-${String(cursorMonth.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    cells.push({ iso, day: d, inMonth: true })
  }
  while (cells.length % 7 !== 0) {
    const d = cells.length - (startOffset + daysInMonth) + 1
    const dt = new Date(cursorYear.value, cursorMonth.value + 1, d)
    cells.push({
      iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
      inMonth: false
    })
  }
  return cells
})

const selectedTasks = computed(() => props.tareasPorFecha[props.selectedDate] || [])
const selectedOrders = computed(() => props.pedidosPorFecha[props.selectedDate] || [])

const priorityDot = (prioridad) => {
  return AGENDA_PRIORIDADES.find(p => p.id === prioridad)?.dotClass || 'bg-gray-400'
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <!-- Cuadrícula del calendario -->
    <div class="lg:col-span-7 bg-white rounded-3xl border border-brand-border p-4 sm:p-5 shadow-xs">
      <div class="flex items-center justify-between gap-2 mb-4">
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="prevMonth"
            aria-label="Mes anterior"
            class="w-9 h-9 rounded-xl border border-brand-border hover:bg-brand-surface-alt flex items-center justify-center text-brand-ink transition cursor-pointer"
          >
            <i class="bi bi-chevron-left"></i>
          </button>
          <h3 class="text-base sm:text-lg font-extrabold text-brand-ink min-w-36 text-center">
            {{ monthLabel }}
          </h3>
          <button
            type="button"
            @click="nextMonth"
            aria-label="Mes siguiente"
            class="w-9 h-9 rounded-xl border border-brand-border hover:bg-brand-surface-alt flex items-center justify-center text-brand-ink transition cursor-pointer"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>

        <button
          type="button"
          @click="irHoy"
          class="px-3 py-1.5 rounded-xl bg-brand-primary-soft text-brand-primary text-xs font-bold hover:bg-brand-primary hover:text-white transition cursor-pointer"
        >
          Hoy
        </button>
      </div>

      <div class="grid grid-cols-7 gap-1 mb-1">
        <div
          v-for="dia in DIAS_SEMANA_CORTOS"
          :key="dia"
          class="text-center text-[11px] font-bold uppercase tracking-wider text-gray-400 py-1.5"
        >
          {{ dia }}
        </div>
      </div>

      <div class="grid grid-cols-7 gap-1.5">
        <button
          v-for="cell in calendarDays"
          :key="cell.iso"
          type="button"
          @click="$emit('select-date', cell.iso)"
          class="relative min-h-14 sm:min-h-18 p-1.5 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer"
          :class="[
            cell.iso === selectedDate
              ? 'border-brand-primary bg-brand-primary-soft/60 ring-2 ring-brand-primary/25'
              : cell.inMonth
                ? 'border-brand-border/70 bg-white hover:border-brand-primary/50 hover:bg-brand-surface'
                : 'border-transparent bg-brand-surface/50 text-gray-400'
          ]"
        >
          <div class="flex items-center justify-between w-full">
            <span
              class="text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center"
              :class="cell.iso === todayIso ? 'bg-brand-accent text-white' : ''"
            >
              {{ cell.day }}
            </span>
            <span
              v-if="(pedidosPorFecha[cell.iso] || []).length > 0"
              class="text-[9px] font-extrabold px-1 rounded bg-emerald-100 text-emerald-700"
              title="Entregas programadas"
            >
              <i class="bi bi-bag-check-fill"></i>
            </span>
          </div>

          <div class="flex flex-wrap gap-1 mt-1">
            <span
              v-for="t in (tareasPorFecha[cell.iso] || []).slice(0, 3)"
              :key="t.id"
              class="w-2 h-2 rounded-full"
              :class="t.estado === 'completada' ? 'bg-emerald-500' : priorityDot(t.prioridad)"
            ></span>
            <span
              v-if="(tareasPorFecha[cell.iso] || []).length > 3"
              class="text-[9px] font-bold text-gray-500 leading-none"
            >
              +{{ (tareasPorFecha[cell.iso] || []).length - 3 }}
            </span>
          </div>
        </button>
      </div>
    </div>

    <!-- Detalle del día seleccionado -->
    <div class="lg:col-span-5 bg-white rounded-3xl border border-brand-border p-4 sm:p-5 shadow-xs flex flex-col">
      <div class="flex items-center justify-between gap-2 pb-3 border-b border-brand-border">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-gray-400">Agenda del día</p>
          <h4 class="text-base font-extrabold text-brand-ink">{{ selectedDate }}</h4>
        </div>
        <button
          type="button"
          @click="$emit('create-on-date', selectedDate)"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Agendar aquí</span>
        </button>
      </div>

      <div class="mt-4 space-y-3 flex-1 overflow-y-auto max-h-104">
        <!-- Entregas de pedidos vinculadas -->
        <div
          v-for="ped in selectedOrders"
          :key="`ped_${ped.id}`"
          class="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5"
        >
          <i class="bi bi-bag-check-fill text-emerald-600 mt-0.5"></i>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-extrabold text-emerald-900 truncate">
              Entrega: {{ ped.clienteNombre }}
            </p>
            <p class="text-[11px] text-emerald-700 truncate">{{ ped.descripcion }}</p>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
            Pedido
          </span>
        </div>

        <!-- Tareas y recordatorios de la fecha -->
        <div
          v-for="tarea in selectedTasks"
          :key="tarea.id"
          class="p-3 rounded-2xl border border-brand-border bg-brand-surface/60 hover:bg-brand-surface transition space-y-2"
        >
          <div class="flex items-start gap-2.5">
            <button
              type="button"
              @click="$emit('toggle-done', tarea)"
              class="mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition cursor-pointer"
              :class="tarea.estado === 'completada'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-gray-300 bg-white hover:border-brand-primary'"
              :aria-label="tarea.estado === 'completada' ? 'Reabrir tarea' : 'Completar tarea'"
            >
              <i v-if="tarea.estado === 'completada'" class="bi bi-check text-xs"></i>
            </button>

            <div class="min-w-0 flex-1">
              <p
                class="text-xs font-extrabold text-brand-ink"
                :class="tarea.estado === 'completada' ? 'line-through text-gray-400' : ''"
              >
                {{ tarea.titulo }}
              </p>
              <p v-if="tarea.descripcion" class="text-[11px] text-gray-500 mt-0.5">
                {{ tarea.descripcion }}
              </p>
              <div class="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-bold text-gray-500">
                <span v-if="tarea.hora" class="inline-flex items-center gap-1">
                  <i class="bi bi-clock"></i> {{ tarea.hora }}
                </span>
                <span v-if="tarea.recordatorioAt" class="inline-flex items-center gap-1 text-brand-accent">
                  <i class="bi bi-bell-fill"></i> Con recordatorio
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-1 border-t border-brand-border/60">
            <button
              type="button"
              @click="$emit('remove-date', tarea.id)"
              class="text-[11px] font-bold text-amber-700 hover:text-amber-900 px-2 py-1 rounded-lg hover:bg-amber-50 transition cursor-pointer"
              title="Quitar fecha del calendario y mover al listado general"
            >
              <i class="bi bi-calendar-x mr-1"></i>Quitar fecha
            </button>
            <button
              type="button"
              @click="$emit('edit-task', tarea)"
              class="text-[11px] font-bold text-brand-primary hover:underline px-2 py-1 cursor-pointer"
            >
              Editar
            </button>
            <button
              type="button"
              @click="$emit('delete-task', tarea.id)"
              class="text-[11px] font-bold text-rose-600 hover:underline px-2 py-1 cursor-pointer"
            >
              Eliminar
            </button>
          </div>
        </div>

        <div
          v-if="selectedTasks.length === 0 && selectedOrders.length === 0"
          class="py-10 text-center text-gray-400"
        >
          <i class="bi bi-calendar2-week text-3xl block mb-2"></i>
          <p class="text-xs font-semibold">No hay actividades para esta fecha.</p>
        </div>
      </div>
    </div>
  </div>
</template>
