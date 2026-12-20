<script setup>
defineProps({
  totalMateriales: {
    type: Number,
    default: 0
  },
  totalValorStock: {
    type: Number,
    default: 0
  },
  materialesStockBajo: {
    type: Number,
    default: 0
  }
})
</script>

<template>
  <div class="grid grid-cols-3 gap-2 sm:gap-3">
    <div class="bg-white px-3 py-2.5 sm:p-3.5 rounded-2xl border border-brand-border shadow-xs">
      <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">Insumos</p>
      <p class="text-base sm:text-xl font-extrabold text-brand-ink tabular-nums mt-0.5">
        {{ totalMateriales }}
      </p>
    </div>

    <div class="bg-white px-3 py-2.5 sm:p-3.5 rounded-2xl border border-brand-border shadow-xs">
      <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">En Stock</p>
      <p class="text-base sm:text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5 truncate">
        ${{ totalValorStock.toFixed(2) }}
      </p>
    </div>

    <div class="bg-white px-3 py-2.5 sm:p-3.5 rounded-2xl border border-brand-border shadow-xs">
      <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">Stock Bajo</p>
      <p
        class="text-base sm:text-xl font-extrabold tabular-nums mt-0.5"
        :class="materialesStockBajo > 0 ? 'text-amber-600' : 'text-gray-600'"
      >
        {{ materialesStockBajo }}
      </p>
    </div>
  </div>
</template>
