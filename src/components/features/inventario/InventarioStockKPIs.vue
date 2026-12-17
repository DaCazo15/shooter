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
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex items-center gap-3">
      <div class="w-11 h-11 rounded-xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-xl shrink-0">
        <i class="bi bi-boxes"></i>
      </div>
      <div>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Insumos Registrados</p>
        <p class="text-xl font-bold text-brand-ink">{{ totalMateriales }}</p>
      </div>
    </div>

    <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex items-center gap-3">
      <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0">
        <i class="bi bi-cash-stack"></i>
      </div>
      <div>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Valor Estimado en Stock</p>
        <p class="text-xl font-bold text-emerald-700">${{ totalValorStock.toFixed(2) }}</p>
      </div>
    </div>

    <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex items-center gap-3">
      <div
        class="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
        :class="materialesStockBajo > 0 ? 'bg-amber-50 text-amber-600' : 'bg-gray-100 text-gray-400'"
      >
        <i class="bi bi-exclamation-triangle"></i>
      </div>
      <div>
        <p class="text-[11px] text-gray-400 font-bold uppercase tracking-wider">Stock Bajo</p>
        <p
          class="text-xl font-bold"
          :class="materialesStockBajo > 0 ? 'text-amber-600' : 'text-gray-600'"
        >
          {{ materialesStockBajo }}
        </p>
      </div>
    </div>
  </div>
</template>
