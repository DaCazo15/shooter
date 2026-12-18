<script setup>
defineProps({
  nombreProyecto: { type: String, required: true },
  cantidadProduccion: { type: Number, required: true },
  margenGanancia: { type: Number, required: true }
})

const emit = defineEmits([
  'update:nombreProyecto',
  'update:cantidadProduccion',
  'update:margenGanancia',
  'set-margen'
])

const margenesRapidos = [
  { valor: 30, etiqueta: '30% (Básico)' },
  { valor: 40, etiqueta: '40% (Estándar)' },
  { valor: 50, etiqueta: '50% (Recomendado ⭐)' },
  { valor: 100, etiqueta: '100% (Duplicar x2)' }
]
</script>

<template>
  <div class="bg-white p-6 rounded-2xl border border-brand-border shadow-xs space-y-4">
    <div class="flex items-center gap-2 text-brand-primary font-bold text-sm border-b border-brand-surface pb-3">
      <i class="bi bi-gear-fill"></i>
      <span>Información General del Pedido o Creación</span>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
      <!-- Nombre del Producto -->
      <div class="md:col-span-6">
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          ¿Qué estás calculando? (Nombre del Producto)
        </label>
        <input
          :value="nombreProyecto"
          @input="emit('update:nombreProyecto', $event.target.value)"
          type="text"
          placeholder="Arreglo de 6 Flores / Bolso de Lino / Caja de Cupcakes"
          class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium text-gray-800"
        />
      </div>

      <!-- Cantidad de Producción -->
      <div class="md:col-span-3">
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          Cantidad a Elaborar (Lote)
        </label>
        <div class="relative">
          <input
            :value="cantidadProduccion"
            @input="emit('update:cantidadProduccion', parseFloat($event.target.value) || 1)"
            type="number"
            min="1"
            class="w-full pl-3.5 pr-14 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold text-gray-800"
          />
          <span class="absolute right-3 top-2.5 text-xs font-semibold text-gray-400 pointer-events-none">unids</span>
        </div>
      </div>

      <!-- % Margen de Ganancia -->
      <div class="md:col-span-3">
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          Margen de Ganancia
        </label>
        <div class="relative">
          <input
            :value="margenGanancia"
            @input="emit('update:margenGanancia', parseFloat($event.target.value) || 0)"
            type="number"
            min="0"
            class="w-full pl-3.5 pr-8 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold text-brand-primary"
          />
          <span class="absolute right-3 top-2.5 text-xs font-bold text-gray-400 pointer-events-none">%</span>
        </div>
      </div>
    </div>

    <!-- Botones Rápidos de Margen -->
    <div class="flex flex-wrap items-center gap-2 pt-1">
      <span class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mr-1">Margen rápido:</span>
      <button
        v-for="m in margenesRapidos"
        :key="m.valor"
        type="button"
        @click="emit('set-margen', m.valor)"
        class="px-3 py-1 text-xs font-bold rounded-lg transition"
        :class="margenGanancia === m.valor
          ? 'bg-brand-primary text-white shadow-xs'
          : 'bg-brand-surface hover:bg-brand-border text-gray-700'"
      >
        {{ m.etiqueta }}
      </button>
    </div>
  </div>
</template>
