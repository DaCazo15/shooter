<script setup>
import { computed, ref } from 'vue'
import { DIAS_SEMANA_CORTOS, MESES_ES, HORAS_DIA, AGENDA_PRIORIDADES } from './agendaConstants'
import { expandirTareasEnRango } from '../../../composables/useAgenda'

const props = defineProps({
  tareas: { type: Array, default: () => [] },
  pedidosPorFecha: { type: Object, default: () => ({}) },
  selectedDate: { type: String, required: true }
})

const emit = defineEmits([
  'select-date',
  'create-on-date',
  'edit-task',
  'toggle-done',
  'toggle-checklist-item',
  'download-minute-pdf',
  'remove-date',
  'delete-task'
])

const todayIso = new Date().toISOString().slice(0, 10)
const subVista = ref('mes') // 'mes' | 'semana' | 'dia'
const cursorYear = ref(Number(props.selectedDate.slice(0, 4)) || new Date().getFullYear())
const cursorMonth = ref((Number(props.selectedDate.slice(5, 7)) || new Date().getMonth() + 1) - 1)

const toIso = (dt) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`

const monthLabel = computed(() => `${MESES_ES[cursorMonth.value]} ${cursorYear.value}`)

const calendarDays = computed(() => {
  const firstDay = new Date(cursorYear.value, cursorMonth.value, 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(cursorYear.value, cursorMonth.value + 1, 0).getDate()
  const prevMonthDays = new Date(cursorYear.value, cursorMonth.value, 0).getDate()

  const cells = []
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i
    const dt = new Date(cursorYear.value, cursorMonth.value - 1, d)
    cells.push({ iso: toIso(dt), day: d, inMonth: false })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(cursorYear.value, cursorMonth.value, d)
    cells.push({ iso: toIso(dt), day: d, inMonth: true })
  }
  while (cells.length % 7 !== 0) {
    const d = cells.length - (startOffset + daysInMonth) + 1
    const dt = new Date(cursorYear.value, cursorMonth.value + 1, d)
    cells.push({ iso: toIso(dt), day: d, inMonth: false })
  }
  return cells
})

const weekDays = computed(() => {
  const base = new Date(`${props.selectedDate}T00:00:00`)
  const offset = (base.getDay() + 6) % 7
  const monday = new Date(base)
  monday.setDate(base.getDate() - offset)

  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(monday)
    dt.setDate(monday.getDate() + i)
    return {
      iso: toIso(dt),
      label: DIAS_SEMANA_CORTOS[i],
      dayNum: dt.getDate()
    }
  })
})

const rangeStart = computed(() => {
  if (subVista.value === 'semana') return weekDays.value[0]?.iso || todayIso
  if (subVista.value === 'dia') return props.selectedDate
  return calendarDays.value[0]?.iso || todayIso
})

const rangeEnd = computed(() => {
  if (subVista.value === 'semana') return weekDays.value[6]?.iso || todayIso
  if (subVista.value === 'dia') return props.selectedDate
  return calendarDays.value[calendarDays.value.length - 1]?.iso || todayIso
})

const tareasPorFecha = computed(() =>
  expandirTareasEnRango(props.tareas, rangeStart.value, rangeEnd.value)
)

const navegar = (dir) => {
  if (subVista.value === 'mes') {
    if (cursorMonth.value + dir < 0) {
      cursorMonth.value = 11
      cursorYear.value -= 1
    } else if (cursorMonth.value + dir > 11) {
      cursorMonth.value = 0
      cursorYear.value += 1
    } else {
      cursorMonth.value += dir
    }
    return
  }
  const dt = new Date(`${props.selectedDate}T00:00:00`)
  dt.setDate(dt.getDate() + (subVista.value === 'semana' ? dir * 7 : dir))
  cursorYear.value = dt.getFullYear()
  cursorMonth.value = dt.getMonth()
  emit('select-date', toIso(dt))
}

const irHoy = () => {
  const now = new Date()
  cursorYear.value = now.getFullYear()
  cursorMonth.value = now.getMonth()
  emit('select-date', todayIso)
}

const selectedTasks = computed(() => tareasPorFecha.value[props.selectedDate] || [])
const selectedOrders = computed(() => props.pedidosPorFecha[props.selectedDate] || [])

const tasksForHour = (iso, hourStr) => {
  const prefix = hourStr.slice(0, 2)
  return (tareasPorFecha.value[iso] || []).filter(t => (t.hora || '09:00').startsWith(prefix))
}

const priorityDot = (prioridad) =>
  AGENDA_PRIORIDADES.find(p => p.id === prioridad)?.dotClass || 'bg-gray-400'
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <!-- Panel izquierdo: Calendario Mensual / Semanal / Diario -->
    <div class="lg:col-span-8 bg-white rounded-3xl border border-brand-border p-4 sm:p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="navegar(-1)"
            aria-label="Anterior"
            class="w-9 h-9 rounded-xl border border-brand-border hover:bg-brand-surface-alt flex items-center justify-center text-brand-ink transition cursor-pointer"
          >
            <i class="bi bi-chevron-left"></i>
          </button>
          <h3 class="text-sm sm:text-base font-extrabold text-brand-ink min-w-36 text-center">
            {{ subVista === 'dia' ? selectedDate : monthLabel }}
          </h3>
          <button
            type="button"
            @click="navegar(1)"
            aria-label="Siguiente"
            class="w-9 h-9 rounded-xl border border-brand-border hover:bg-brand-surface-alt flex items-center justify-center text-brand-ink transition cursor-pointer"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
          <button
            type="button"
            @click="irHoy"
            class="px-3 py-1.5 rounded-xl bg-brand-primary-soft text-brand-primary text-xs font-bold hover:bg-brand-primary hover:text-white transition cursor-pointer"
          >
            Hoy
          </button>
        </div>

        <!-- Selector Mes / Semana / Día -->
        <div class="inline-flex p-1 rounded-xl bg-brand-surface border border-brand-border">
          <button
            v-for="v in [
              { id: 'mes', label: 'Mes' },
              { id: 'semana', label: 'Semana' },
              { id: 'dia', label: 'Día (horas)' }
            ]"
            :key="v.id"
            type="button"
            @click="subVista = v.id"
            class="px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer"
            :class="subVista === v.id ? 'bg-brand-primary text-white' : 'text-gray-600'"
          >
            {{ v.label }}
          </button>
        </div>
      </div>

      <!-- Vista Mes: celdas cuadradas en móvil sin huecos entre fechas -->
      <template v-if="subVista === 'mes'">
        <div class="grid grid-cols-7 gap-0 border border-brand-border/80 rounded-2xl overflow-hidden bg-brand-border/60">
          <div
            v-for="dia in DIAS_SEMANA_CORTOS"
            :key="dia"
            class="bg-brand-surface text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-500 py-1.5 border-b border-brand-border/80"
          >
            {{ dia }}
          </div>

          <button
            v-for="cell in calendarDays"
            :key="cell.iso"
            type="button"
            @click="$emit('select-date', cell.iso)"
            class="relative aspect-square sm:aspect-auto sm:min-h-16 p-1 sm:p-1.5 border-r border-b border-brand-border/60 text-left transition flex flex-col justify-between cursor-pointer"
            :class="[
              cell.iso === selectedDate
                ? 'bg-brand-primary-soft ring-2 ring-inset ring-brand-primary z-10'
                : cell.inMonth
                  ? 'bg-white hover:bg-brand-surface'
                  : 'bg-brand-surface/70 text-gray-400'
            ]"
          >
            <div class="flex items-center justify-between w-full">
              <span
                class="text-[11px] sm:text-xs font-bold w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center tabular-nums"
                :class="cell.iso === todayIso ? 'bg-brand-primary text-white' : ''"
              >
                {{ cell.day }}
              </span>
              <span
                v-if="(pedidosPorFecha[cell.iso] || []).length > 0"
                class="text-[8px] sm:text-[9px] font-extrabold px-1 rounded bg-emerald-100 text-emerald-700"
                title="Entregas programadas"
              >
                <i class="bi bi-bag-check-fill"></i>
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-0.5 sm:gap-1 mt-0.5">
              <span
                v-for="(t, i) in (tareasPorFecha[cell.iso] || []).slice(0, 3)"
                :key="`${t.id}_${i}`"
                class="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full"
                :class="t.estado === 'completada' ? 'bg-emerald-500' : priorityDot(t.prioridad)"
              ></span>
              <span
                v-if="(tareasPorFecha[cell.iso] || []).length > 3"
                class="text-[8px] sm:text-[9px] font-bold text-gray-500 leading-none"
              >
                +{{ (tareasPorFecha[cell.iso] || []).length - 3 }}
              </span>
            </div>
          </button>
        </div>
      </template>

      <!-- Vista Semanal por franjas horarias -->
      <div v-else-if="subVista === 'semana'" class="overflow-x-auto">
        <div class="min-w-150">
          <div class="grid grid-cols-8 gap-1 border-b border-brand-border pb-2 mb-2">
            <div class="text-[10px] font-bold text-gray-400 uppercase px-1">Hora</div>
            <button
              v-for="wd in weekDays"
              :key="wd.iso"
              type="button"
              @click="$emit('select-date', wd.iso)"
              class="p-1.5 rounded-xl text-center transition cursor-pointer"
              :class="wd.iso === selectedDate ? 'bg-brand-primary text-white' : wd.iso === todayIso ? 'bg-brand-accent-soft text-brand-accent' : 'hover:bg-brand-surface'"
            >
              <span class="block text-[10px] font-bold uppercase">{{ wd.label }}</span>
              <span class="text-xs font-extrabold">{{ wd.dayNum }}</span>
            </button>
          </div>

          <div class="max-h-96 overflow-y-auto divide-y divide-brand-border/50">
            <div v-for="hr in HORAS_DIA" :key="hr" class="grid grid-cols-8 gap-1 min-h-11 py-1">
              <span class="text-[10px] font-mono text-gray-400 px-1 pt-1">{{ hr }}</span>
              <div
                v-for="wd in weekDays"
                :key="`${wd.iso}_${hr}`"
                @click="$emit('create-on-date', wd.iso, hr)"
                class="rounded-lg p-1 hover:bg-brand-surface cursor-pointer space-y-1"
              >
                <div
                  v-for="t in tasksForHour(wd.iso, hr)"
                  :key="`${t.id}_${wd.iso}`"
                  @click.stop="$emit('edit-task', t)"
                  class="px-1.5 py-0.5 rounded bg-brand-primary-soft text-brand-primary text-[10px] font-bold truncate"
                >
                  <i v-if="t.recurrencia && t.recurrencia !== 'ninguna'" class="bi bi-arrow-repeat mr-0.5"></i>
                  {{ t.titulo }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Vista Diaria por franjas horarias -->
      <div v-else class="max-h-104 overflow-y-auto divide-y divide-brand-border/60">
        <div
          v-for="hr in HORAS_DIA"
          :key="`day_${hr}`"
          class="flex items-stretch gap-3 py-2 hover:bg-brand-surface/50 px-2 rounded-xl"
        >
          <span class="w-12 text-xs font-mono font-bold text-gray-400 pt-1 shrink-0">{{ hr }}</span>
          <div
            class="flex-1 min-h-9 flex flex-wrap items-center gap-2 cursor-pointer"
            @click="$emit('create-on-date', selectedDate, hr)"
          >
            <div
              v-for="t in tasksForHour(selectedDate, hr)"
              :key="`d_${t.id}`"
              @click.stop="$emit('edit-task', t)"
              class="px-3 py-1.5 rounded-xl bg-brand-primary text-white text-xs font-bold flex items-center gap-2 shadow-xs"
            >
              <i v-if="t.recurrencia && t.recurrencia !== 'ninguna'" class="bi bi-arrow-repeat"></i>
              <span>{{ t.hora || hr }} · {{ t.titulo }}</span>
            </div>
            <span
              v-if="tasksForHour(selectedDate, hr).length === 0"
              class="text-[11px] text-gray-300 hover:text-brand-primary"
            >
              + Agendar a las {{ hr }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Detalle del día seleccionado -->
    <div class="lg:col-span-4 bg-white rounded-3xl border border-brand-border p-4 sm:p-5 shadow-xs flex flex-col">
      <div class="flex items-center justify-between gap-2 pb-3 border-b border-brand-border">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-gray-400">Agenda del día</p>
          <h4 class="text-base font-extrabold text-brand-ink">{{ selectedDate }}</h4>
        </div>
        <button
          type="button"
          @click="$emit('create-on-date', selectedDate, '09:00')"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Agendar</span>
        </button>
      </div>

      <div class="mt-4 space-y-3 flex-1 overflow-y-auto max-h-104">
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
        </div>

        <div
          v-for="(tarea, idx) in selectedTasks"
          :key="`${tarea.id}_${idx}`"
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
              <div class="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-bold text-gray-500">
                <span v-if="tarea.hora"><i class="bi bi-clock"></i> {{ tarea.hora }}</span>
                <span v-if="tarea.recurrencia && tarea.recurrencia !== 'ninguna'" class="text-brand-primary">
                  <i class="bi bi-arrow-repeat"></i> {{ tarea.recurrencia }}
                </span>
                <span v-if="tarea.recordatorioAt" class="text-brand-primary">
                  <i class="bi bi-bell-fill"></i> Alerta
                </span>
              </div>
            </div>
          </div>

          <!-- Checklists tildables directo desde el día -->
          <div v-if="(tarea.checklists || []).length > 0" class="space-y-1.5 pl-7">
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

          <div class="flex items-center justify-end gap-2 pt-1 border-t border-brand-border/60">
            <button
              v-if="(tarea.checklists || []).length > 0 || String(tarea.descripcion || '').includes('Minuta')"
              type="button"
              @click="$emit('download-minute-pdf', tarea)"
              class="text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded-lg cursor-pointer"
            >
              <i class="bi bi-file-earmark-pdf-fill mr-0.5"></i>Minuta PDF
            </button>
            <button
              type="button"
              @click="$emit('remove-date', tarea.id)"
              class="text-[11px] font-bold text-amber-700 hover:bg-amber-50 px-2 py-1 rounded-lg cursor-pointer"
            >
              Quitar fecha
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
          <p class="text-xs font-semibold">Sin actividades para esta fecha.</p>
        </div>
      </div>
    </div>
  </div>
</template>
