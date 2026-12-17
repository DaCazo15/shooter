<script setup>
defineProps({
  totalPorCobrar: {
    type: Number,
    default: 0
  },
  totalCobradoPedidos: {
    type: Number,
    default: 0
  },
  pedidosActivos: {
    type: Number,
    default: 0
  }
})
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex items-center gap-3">
      <div class="w-11 h-11 rounded-xl bg-brand-accent-soft text-brand-accent flex items-center justify-center text-xl shrink-0">
        <i class="bi bi-hourglass-split"></i>
      </div>
      <div>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Por Cobrar</p>
        <p class="text-xl font-bold text-brand-accent">${{ totalPorCobrar.toFixed(2) }}</p>
      </div>
    </div>

    <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex items-center gap-3">
      <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
        <i class="bi bi-cash-coin"></i>
      </div>
      <div>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Abonado / Cobrado</p>
        <p class="text-xl font-bold text-emerald-700">${{ totalCobradoPedidos.toFixed(2) }}</p>
      </div>
    </div>

    <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex items-center gap-3">
      <div class="w-11 h-11 rounded-xl bg-brand-primary-soft text-brand-primary flex items-center justify-center text-xl shrink-0">
        <i class="bi bi-tools"></i>
      </div>
      <div>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Activos en Taller</p>
        <p class="text-xl font-bold text-brand-ink">{{ pedidosActivos }}</p>
      </div>
    </div>
  </div>
</template>
