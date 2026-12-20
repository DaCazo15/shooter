<script setup>
import { useAuthStore } from '../../../stores/authStore'

const props = defineProps({
  metricas: {
    type: Object,
    required: true
  }
})

const authStore = useAuthStore()
const symbol = () => authStore.user?.currencySymbol || '$'
</script>

<template>
  <div class="grid grid-cols-4 gap-1.5 sm:gap-3">
    <!-- 1. Total Productos -->
    <div class="bg-white px-2 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between min-w-0">
      <span class="text-[9px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate block">
        Productos
      </span>
      <p class="text-xs sm:text-xl font-black text-brand-ink tabular-nums truncate mt-0.5">
        {{ props.metricas.totalItems }}
      </p>
      <span class="text-[9px] sm:text-[11px] text-gray-400 truncate hidden sm:block">
        En catálogo
      </span>
    </div>

    <!-- 2. Valor de Venta del Catálogo -->
    <div class="bg-brand-primary text-white px-2 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl shadow-sm flex flex-col justify-between min-w-0">
      <span class="text-[9px] sm:text-[11px] font-bold text-white/80 uppercase tracking-wider truncate block">
        Venta
      </span>
      <p class="text-xs sm:text-xl font-black text-white tabular-nums truncate mt-0.5">
        {{ symbol() }}{{ props.metricas.valorTotalVenta.toFixed(2) }}
      </p>
      <span class="text-[9px] sm:text-[11px] text-white/75 truncate hidden sm:block">
        PVP acumulado
      </span>
    </div>

    <!-- 3. Costo de Inversión Total -->
    <div class="bg-white px-2 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between min-w-0">
      <span class="text-[9px] sm:text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate block">
        Costos
      </span>
      <p class="text-xs sm:text-xl font-black text-gray-700 tabular-nums truncate mt-0.5">
        {{ symbol() }}{{ props.metricas.costoTotalInversion.toFixed(2) }}
      </p>
      <span class="text-[9px] sm:text-[11px] text-gray-400 truncate hidden sm:block">
        Inversión base
      </span>
    </div>

    <!-- 4. Ganancia Proyectada -->
    <div class="bg-white px-2 py-2 sm:p-3.5 rounded-xl sm:rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between min-w-0">
      <span class="text-[9px] sm:text-[11px] font-bold text-emerald-700 uppercase tracking-wider truncate block">
        Ganancia
      </span>
      <p class="text-xs sm:text-xl font-black text-emerald-600 tabular-nums truncate mt-0.5">
        +{{ symbol() }}{{ props.metricas.gananciaProyectada.toFixed(2) }}
      </p>
      <span class="text-[9px] sm:text-[11px] text-emerald-700 font-semibold truncate">
        {{ props.metricas.margenGlobal.toFixed(0) }}% marg.
      </span>
    </div>
  </div>
</template>
