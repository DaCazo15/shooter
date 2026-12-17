<script setup>
defineProps({
  movimientos: {
    type: Array,
    default: () => []
  }
})

const simboloMoneda = (moneda) => {
  const map = { USD: '$', VES: 'Bs.', EUR: '€', COP: '$', MXN: '$' }
  return map[moneda] || moneda
}

const formatearFecha = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div class="bg-white rounded-2xl border border-brand-border shadow-xs p-5 space-y-4">
    <div class="flex items-center justify-between border-b border-brand-surface pb-3">
      <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
        <i class="bi bi-clock-history text-brand-primary"></i>
        <span>Movimientos Recientes de Caja</span>
      </h2>
      <span class="text-[11px] text-gray-400 font-semibold">Últimos {{ movimientos.length }}</span>
    </div>

    <div v-if="!movimientos.length" class="text-center py-8 text-xs text-gray-400">
      Aún no hay ventas ni gastos registrados. Usa los botones rápidos arriba para registrar tu primer movimiento.
    </div>

    <div v-else class="divide-y divide-brand-surface">
      <div
        v-for="mov in movimientos"
        :key="mov.id"
        class="py-3 flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm"
            :class="mov.tipo === 'ingreso' ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-accent-soft text-brand-accent'"
          >
            <i :class="mov.tipo === 'ingreso' ? 'bi bi-arrow-down-left' : 'bi bi-arrow-up-right'"></i>
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-brand-ink truncate">{{ mov.concepto }}</p>
            <p class="text-[11px] text-gray-400 truncate">
              {{ mov.cuentaNombre }} · {{ mov.categoria }} · {{ formatearFecha(mov.fecha) }}
            </p>
          </div>
        </div>

        <span
          class="text-xs font-black shrink-0"
          :class="mov.tipo === 'ingreso' ? 'text-emerald-600' : 'text-brand-accent'"
        >
          {{ mov.tipo === 'ingreso' ? '+' : '-' }}{{ simboloMoneda(mov.moneda) }}{{ Number(mov.monto || 0).toFixed(2) }}
        </span>
      </div>
    </div>
  </div>
</template>
