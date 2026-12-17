<script setup>
defineProps({
  horasTrabajo: { type: Number, required: true },
  precioHora: { type: Number, required: true },
  costoEmpaqueEnvio: { type: Number, required: true },
  costoManoObraUnitario: { type: Number, required: true },
  cantidadProduccion: { type: Number, required: true }
})

const emit = defineEmits([
  'update:horasTrabajo',
  'update:precioHora',
  'update:costoEmpaqueEnvio'
])
</script>

<template>
  <div class="bg-white p-6 rounded-2xl border border-brand-border shadow-xs space-y-4">
    <div class="flex items-center gap-2 text-brand-primary font-bold text-sm border-b border-brand-surface pb-3">
      <i class="bi bi-clock-history"></i>
      <span>Mano de Obra, Tiempo & Empaques (Opcional)</span>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <!-- Horas de Trabajo -->
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          Tiempo Total de Elaboración (Horas)
        </label>
        <input
          :value="horasTrabajo"
          @input="emit('update:horasTrabajo', parseFloat($event.target.value) || 0)"
          type="number"
          step="0.25"
          min="0"
          placeholder="0 horas"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
        />
        <span class="text-[10px] text-gray-400 mt-1 block">Para elaborar los {{ cantidadProduccion }} productos</span>
      </div>

      <!-- Precio por Hora -->
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          Tarifa por Hora de Trabajo ($)
        </label>
        <input
          :value="precioHora"
          @input="emit('update:precioHora', parseFloat($event.target.value) || 0)"
          type="number"
          step="0.5"
          min="0"
          placeholder="0 $/h"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
        />
        <span class="text-[10px] text-gray-400 mt-1 block">Mano de obra: ${{ costoManoObraUnitario.toFixed(2) }} por unidad</span>
      </div>

      <!-- Costo de Empaque / Packaging -->
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
          Empaque / Bolsa / Packaging ($/unidad)
        </label>
        <input
          :value="costoEmpaqueEnvio"
          @input="emit('update:costoEmpaqueEnvio', parseFloat($event.target.value) || 0)"
          type="number"
          step="0.1"
          min="0"
          placeholder="0.00 $"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
        />
        <span class="text-[10px] text-gray-400 mt-1 block">Costo directo de empaque por unidad</span>
      </div>
    </div>
  </div>
</template>
