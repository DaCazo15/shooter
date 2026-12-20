<script setup>
import { useAuthStore } from '../../../stores/authStore'

const authStore = useAuthStore()

defineProps({
  costoTotalUnitario: { type: Number, required: true },
  costoMaterialesUnitario: { type: Number, required: true },
  costoManoObraUnitario: { type: Number, required: true },
  pvpSugeridoUnitario: { type: Number, required: true },
  margenGanancia: { type: Number, required: true },
  gananciaNetaUnitaria: { type: Number, required: true },
  gananciaTotalLote: { type: Number, required: true },
  facturacionTotalLote: { type: Number, required: true },
  inversionTotalCompras: { type: Number, required: true },
  cantidadProduccion: { type: Number, required: true }
})
</script>

<template>
  <!-- 4 métricas compactas en fila horizontal (móvil y escritorio) -->
  <div class="grid grid-cols-4 gap-1.5 sm:gap-3">
    <!-- 1. Inversión total en compras -->
    <div class="bg-white px-2 py-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs min-w-0">
      <span class="block text-[9px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">
        Inversión
      </span>
      <p class="text-sm sm:text-xl font-black text-amber-700 mt-0.5 truncate">
        {{ authStore.user?.currencySymbol || '$' }}{{ inversionTotalCompras.toFixed(2) }}
      </p>
      <span class="hidden sm:block text-[11px] text-gray-400 mt-1 truncate">
        Lote de {{ cantidadProduccion }} {{ cantidadProduccion === 1 ? 'ud' : 'uds' }}
      </span>
    </div>

    <!-- 2. Costo unitario -->
    <div class="bg-white px-2 py-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs min-w-0">
      <span class="block text-[9px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">
        Costo u.
      </span>
      <p class="text-sm sm:text-xl font-black text-brand-ink mt-0.5 truncate">
        {{ authStore.user?.currencySymbol || '$' }}{{ costoTotalUnitario.toFixed(2) }}
      </p>
      <span class="hidden sm:block text-[11px] text-gray-400 mt-1 truncate">
        Mat ${{ costoMaterialesUnitario.toFixed(2) }} · MO ${{ costoManoObraUnitario.toFixed(2) }}
      </span>
    </div>

    <!-- 3. PVP Sugerido -->
    <div class="bg-brand-primary text-white px-2 py-2.5 sm:p-4 rounded-xl sm:rounded-2xl shadow-sm min-w-0">
      <span class="block text-[9px] sm:text-[11px] font-bold text-brand-surface-alt uppercase tracking-tight truncate">
        PVP
      </span>
      <p class="text-sm sm:text-xl font-black text-white mt-0.5 truncate">
        {{ authStore.user?.currencySymbol || '$' }}{{ pvpSugeridoUnitario.toFixed(2) }}
      </p>
      <span class="hidden sm:block text-[11px] text-brand-primary-light mt-1 truncate">
        Margen {{ margenGanancia }}%
      </span>
    </div>

    <!-- 4. Ganancia neta lote -->
    <div class="bg-white px-2 py-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs min-w-0">
      <span class="block text-[9px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">
        Ganancia
      </span>
      <p class="text-sm sm:text-xl font-black text-emerald-600 mt-0.5 truncate">
        +{{ authStore.user?.currencySymbol || '$' }}{{ gananciaTotalLote.toFixed(2) }}
      </p>
      <span class="hidden sm:block text-[11px] text-gray-400 mt-1 truncate">
        +${{ gananciaNetaUnitaria.toFixed(2) }} c/u
      </span>
    </div>
  </div>
</template>
