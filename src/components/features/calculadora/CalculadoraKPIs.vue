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
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- Inversión de Compras (En tienda) -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Inversión en Compras</span>
          <span class="text-xs text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-md">Bolsillo</span>
        </div>
        <p class="text-2xl font-black text-amber-700 mt-1">
          {{ authStore.user?.currencySymbol || '$' }}{{ inversionTotalCompras.toFixed(2) }}
        </p>
      </div>
      <p class="text-[11px] text-gray-400 mt-2">
        Dinero a gastar en la tienda para armar el lote de {{ cantidadProduccion }} {{ cantidadProduccion === 1 ? 'unidad' : 'unidades' }}
      </p>
    </div>

    <!-- Costo Real Unitario -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Costo por Unidad</span>
          <span class="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md">Consumo real</span>
        </div>
        <p class="text-2xl font-black text-brand-ink mt-1">
          {{ authStore.user?.currencySymbol || '$' }}{{ costoTotalUnitario.toFixed(2) }}
        </p>
      </div>
      <div class="text-[11px] text-gray-500 mt-2 flex justify-between border-t border-gray-100 pt-1.5">
        <span>Material: ${{ costoMaterialesUnitario.toFixed(2) }}</span>
        <span>Obra: ${{ costoManoObraUnitario.toFixed(2) }}</span>
      </div>
    </div>

    <!-- PVP Sugerido -->
    <div class="bg-linear-to-br from-brand-primary to-[#733B53] text-white p-5 rounded-2xl shadow-md flex flex-col justify-between">
      <div>
        <span class="text-[11px] font-bold text-brand-surface-alt uppercase tracking-wider block">Precio de Venta Sugerido (PVP)</span>
        <p class="text-3xl font-black text-brand-surface mt-1">
          {{ authStore.user?.currencySymbol || '$' }}{{ pvpSugeridoUnitario.toFixed(2) }}
        </p>
      </div>
      <p class="text-[11px] text-rose-100 mt-2 font-medium">
        Cobro por cada unidad con margen del {{ margenGanancia }}%
      </p>
    </div>

    <!-- Ganancia Total -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Ganancia Total Lote</span>
          <span class="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">+${{ gananciaNetaUnitaria.toFixed(2) }} c/u</span>
        </div>
        <p class="text-2xl font-black text-emerald-600 mt-1">
          +{{ authStore.user?.currencySymbol || '$' }}{{ gananciaTotalLote.toFixed(2) }}
        </p>
      </div>
      <p class="text-[11px] text-gray-500 mt-2">
        Facturación esperada: ${{ facturacionTotalLote.toFixed(2) }}
      </p>
    </div>
  </div>
</template>
