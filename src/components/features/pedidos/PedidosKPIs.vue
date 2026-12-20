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
  <div class="grid grid-cols-3 gap-1.5 sm:gap-3">
    <div class="bg-white px-2.5 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between min-w-0">
      <div class="flex items-center gap-1 text-gray-400">
        <i class="bi bi-hourglass-split text-[10px] hidden sm:inline"></i>
        <p class="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Por Cobrar</p>
      </div>
      <p class="text-sm sm:text-xl font-extrabold text-brand-ink tabular-nums truncate mt-0.5">
        ${{ totalPorCobrar.toFixed(2) }}
      </p>
    </div>

    <div class="bg-white px-2.5 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between min-w-0">
      <div class="flex items-center gap-1 text-emerald-700">
        <i class="bi bi-cash-coin text-[10px] hidden sm:inline"></i>
        <p class="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Cobrado</p>
      </div>
      <p class="text-sm sm:text-xl font-extrabold text-emerald-700 tabular-nums truncate mt-0.5">
        ${{ totalCobradoPedidos.toFixed(2) }}
      </p>
    </div>

    <div class="bg-brand-primary px-2.5 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl text-white shadow-sm flex flex-col justify-between min-w-0">
      <div class="flex items-center gap-1 text-white/80">
        <i class="bi bi-tools text-[10px] hidden sm:inline"></i>
        <p class="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider truncate">En Taller</p>
      </div>
      <p class="text-sm sm:text-xl font-extrabold text-white tabular-nums truncate mt-0.5">
        {{ pedidosActivos }}
      </p>
    </div>
  </div>
</template>
