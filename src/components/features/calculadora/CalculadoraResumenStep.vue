<script setup>
defineProps({
  nombreProyecto: { type: String, default: '' },
  cantidadProduccion: { type: Number, required: true },
  margenGanancia: { type: Number, required: true },
  symbol: { type: String, default: '$' },
  inversionTotalCompras: { type: Number, required: true },
  costoMaterialesUnitario: { type: Number, required: true },
  costoManoObraUnitario: { type: Number, required: true },
  costoIndirectoUnitario: { type: Number, required: true },
  costoTotalUnitario: { type: Number, required: true },
  pvpSugeridoUnitario: { type: Number, required: true },
  gananciaNetaUnitaria: { type: Number, required: true },
  gananciaTotalLote: { type: Number, required: true },
  facturacionTotalLote: { type: Number, required: true },
  itemsCount: { type: Number, required: true },
  guardando: { type: Boolean, default: false }
})

const emit = defineEmits(['cotizar-whatsapp', 'guardar-presupuesto', 'publicar-catalogo', 'nuevo-calculo'])
</script>

<template>
  <div class="bg-white p-4 sm:p-6 rounded-2xl border border-brand-border shadow-xs space-y-5">
    <div class="flex items-center justify-between gap-2 border-b border-brand-surface pb-3">
      <div>
        <div class="flex items-center gap-2 text-brand-primary font-bold text-sm">
          <i class="bi bi-check2-circle"></i>
          <span>Paso 4 · Resumen y Acciones</span>
        </div>
        <p class="text-xs text-gray-500 mt-0.5">
          {{ nombreProyecto || 'Producto sin nombre' }} · Lote de {{ cantidadProduccion }} {{ cantidadProduccion === 1 ? 'unidad' : 'unidades' }} ({{ itemsCount }} insumos)
        </p>
      </div>
      <span class="px-2.5 py-1 rounded-xl bg-brand-primary-soft text-brand-primary text-xs font-extrabold shrink-0">
        Margen {{ margenGanancia }}%
      </span>
    </div>

    <!-- Desglose compacto por unidad vs lote -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div class="p-3.5 rounded-xl bg-brand-surface border border-brand-border space-y-2">
        <p class="text-[10px] font-bold uppercase tracking-wider text-gray-500">Por 1 Unidad</p>
        <div class="flex justify-between">
          <span class="text-gray-600">Materiales e insumos</span>
          <span class="font-bold text-brand-ink">{{ symbol }}{{ costoMaterialesUnitario.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Mano de obra</span>
          <span class="font-bold text-brand-ink">{{ symbol }}{{ costoManoObraUnitario.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Empaque / packaging</span>
          <span class="font-bold text-brand-ink">{{ symbol }}{{ costoIndirectoUnitario.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between pt-2 border-t border-brand-border font-extrabold text-brand-ink">
          <span>Costo total unitario</span>
          <span>{{ symbol }}{{ costoTotalUnitario.toFixed(2) }}</span>
        </div>
      </div>

      <div class="p-3.5 rounded-xl bg-brand-ink text-white space-y-2">
        <p class="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Resultado del Lote ({{ cantidadProduccion }} uds)</p>
        <div class="flex justify-between">
          <span class="text-zinc-300">Inversión en compras</span>
          <span class="font-bold text-amber-300">{{ symbol }}{{ inversionTotalCompras.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-zinc-300">Precio sugerido (PVP c/u)</span>
          <span class="font-extrabold text-white">{{ symbol }}{{ pvpSugeridoUnitario.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-zinc-300">Facturación total lote</span>
          <span class="font-bold text-white">{{ symbol }}{{ facturacionTotalLote.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between pt-2 border-t border-zinc-700 font-extrabold text-emerald-400">
          <span>Ganancia neta (+{{ symbol }}{{ gananciaNetaUnitaria.toFixed(2) }} c/u)</span>
          <span>+{{ symbol }}{{ gananciaTotalLote.toFixed(2) }}</span>
        </div>
      </div>
    </div>

    <!-- Acciones finales -->
    <div class="space-y-2.5 pt-1">
      <button
        type="button"
        @click="emit('publicar-catalogo')"
        class="w-full py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <i class="bi bi-bag-plus-fill"></i>
        <span>Convertir a Producto de Catálogo ✨</span>
      </button>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          @click="emit('guardar-presupuesto')"
          :disabled="guardando"
          class="w-full py-2.5 bg-zinc-100 hover:bg-zinc-200 text-brand-ink border border-brand-border font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <i v-if="guardando" class="bi bi-arrow-repeat animate-spin"></i>
          <i v-else class="bi bi-save2"></i>
          <span>{{ guardando ? 'Guardando...' : 'Guardar Presupuesto' }}</span>
        </button>

        <button
          type="button"
          @click="emit('cotizar-whatsapp')"
          class="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <i class="bi bi-whatsapp"></i>
          <span>Cotizar WhatsApp</span>
        </button>
      </div>

      <button
        type="button"
        @click="emit('nuevo-calculo')"
        class="w-full py-2 text-[11px] font-bold text-gray-500 hover:text-brand-primary transition cursor-pointer"
      >
        <i class="bi bi-arrow-counterclockwise mr-1"></i>Limpiar y empezar un cálculo nuevo
      </button>
    </div>
  </div>
</template>
