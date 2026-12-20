<script setup>
defineProps({
  busqueda: { type: String, default: '' },
  segmento: { type: String, default: 'todos' }
})

defineEmits(['update:busqueda', 'update:segmento'])
</script>

<template>
  <div class="flex gap-2 items-center">
    <div class="relative flex-1">
      <i class="bi bi-search absolute left-3 top-2.5 text-gray-400 text-xs"></i>
      <input
        :value="busqueda"
        @input="$emit('update:busqueda', $event.target.value)"
        type="text"
        placeholder="Buscar por nombre o teléfono..."
        class="w-full pl-8 pr-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
      />
    </div>

    <select
      :value="segmento"
      @change="$emit('update:segmento', $event.target.value)"
      aria-label="Filtrar clientes"
      class="px-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none max-w-[44%]"
    >
      <option value="todos">Todos</option>
      <option value="con_saldo">Con saldo</option>
      <option value="frecuentes">Frecuentes</option>
    </select>
  </div>
</template>
