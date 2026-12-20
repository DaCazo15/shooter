<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  movimientos: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['abrir-arqueo'])

const filtroTipo = ref('todos')
const busqueda = ref('')

const simboloMoneda = (moneda) => {
  const map = { USD: '$', VES: 'Bs.', EUR: '€', COP: '$', MXN: '$' }
  return map[moneda] || moneda
}

const formatearHora = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
}

const esTransferencia = (mov) =>
  mov.categoriaTributaria === 'transferencia' || mov.categoria === 'Transferencia'

const movimientosFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return (props.movimientos || []).filter((m) => {
    const trf = esTransferencia(m)
    if (filtroTipo.value === 'ingresos' && (m.tipo !== 'ingreso' || trf)) return false
    if (filtroTipo.value === 'egresos' && (m.tipo !== 'egreso' || trf)) return false
    if (filtroTipo.value === 'transferencias' && !trf) return false
    if (q) {
      const txt = `${m.concepto || ''} ${m.cuentaNombre || ''} ${m.categoria || ''}`.toLowerCase()
      if (!txt.includes(q)) return false
    }
    return true
  })
})

const gruposPorFecha = computed(() => {
  const hoyStr = new Date().toDateString()
  const ayerDate = new Date()
  ayerDate.setDate(ayerDate.getDate() - 1)
  const ayerStr = ayerDate.toDateString()

  const buckets = new Map()
  for (const mov of movimientosFiltrados.value) {
    const d = mov.fecha ? new Date(mov.fecha) : new Date()
    const key = d.toDateString()
    let label = d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })
    if (key === hoyStr) label = 'Hoy'
    else if (key === ayerStr) label = 'Ayer'

    if (!buckets.has(label)) buckets.set(label, [])
    buckets.get(label).push(mov)
  }

  return Array.from(buckets.entries()).map(([fechaLabel, items]) => ({ fechaLabel, items }))
})
</script>

<template>
  <div class="bg-white rounded-2xl border border-brand-border shadow-xs p-4 sm:p-5 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
        <i class="bi bi-clock-history text-brand-primary"></i>
        <span>Movimientos</span>
      </h2>
      <button
        type="button"
        @click="emit('abrir-arqueo')"
        class="px-2.5 py-1 rounded-lg bg-brand-surface-alt hover:bg-zinc-200 text-[11px] font-bold text-brand-ink transition flex items-center gap-1 cursor-pointer"
      >
        <i class="bi bi-check2-square text-brand-primary"></i>
        <span>Arqueo</span>
      </button>
    </div>

    <!-- Filtro rápido + búsqueda -->
    <div class="flex flex-col sm:flex-row gap-2">
      <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
        <button
          v-for="tab in [
            { id: 'todos', label: 'Todos' },
            { id: 'ingresos', label: 'Ventas' },
            { id: 'egresos', label: 'Gastos' },
            { id: 'transferencias', label: 'Cambios' }
          ]"
          :key="tab.id"
          type="button"
          @click="filtroTipo = tab.id"
          class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 cursor-pointer"
          :class="filtroTipo === tab.id ? 'bg-brand-ink text-white' : 'bg-brand-surface text-gray-600 hover:bg-brand-surface-alt'"
        >
          {{ tab.label }}
        </button>
      </div>

      <input
        v-model="busqueda"
        type="text"
        placeholder="Buscar concepto o cuenta..."
        class="sm:ml-auto sm:w-52 px-3 py-1.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
      />
    </div>

    <div v-if="!gruposPorFecha.length" class="text-center py-8 text-xs text-gray-400">
      Aún no hay movimientos con este filtro. Usa <strong>+ Venta</strong>, <strong>- Gasto</strong> o <strong>⇄ Transferir</strong> arriba.
    </div>

    <div v-else class="space-y-4">
      <div v-for="grupo in gruposPorFecha" :key="grupo.fechaLabel" class="space-y-1.5">
        <p class="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 px-1">
          {{ grupo.fechaLabel }}
        </p>

        <div class="divide-y divide-brand-surface border border-brand-surface rounded-xl px-3">
          <div
            v-for="mov in grupo.items"
            :key="mov.id"
            class="py-2.5 flex items-center justify-between gap-2.5"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <div
                class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs"
                :class="esTransferencia(mov)
                  ? 'bg-sky-50 text-sky-700'
                  : mov.tipo === 'ingreso'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-zinc-100 text-zinc-700'"
              >
                <i
                  :class="esTransferencia(mov)
                    ? 'bi bi-arrow-left-right'
                    : mov.tipo === 'ingreso'
                      ? 'bi bi-arrow-down-left'
                      : 'bi bi-arrow-up-right'"
                ></i>
              </div>
              <div class="min-w-0">
                <p class="text-xs font-bold text-brand-ink truncate">{{ mov.concepto }}</p>
                <p class="text-[10px] text-gray-400 truncate">
                  {{ mov.cuentaNombre }} · {{ mov.categoria }} · {{ formatearHora(mov.fecha) }}
                </p>
              </div>
            </div>

            <span
              class="text-xs font-black shrink-0 tabular-nums"
              :class="esTransferencia(mov)
                ? 'text-sky-700'
                : mov.tipo === 'ingreso'
                  ? 'text-emerald-600'
                  : 'text-brand-ink'"
            >
              {{ mov.tipo === 'ingreso' ? '+' : '-' }}{{ simboloMoneda(mov.moneda) }}{{ Number(mov.monto || 0).toFixed(2) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
