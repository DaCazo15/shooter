<script setup>
defineProps({
  busqueda: {
    type: String,
    default: ''
  },
  categoriaFiltro: {
    type: String,
    default: 'todas'
  },
  categorias: {
    type: Array,
    default: () => ['todas']
  }
})

defineEmits(['update:busqueda', 'update:categoriaFiltro'])
</script>

<template>
  <div class="flex gap-2 items-center">
    <div class="relative flex-1">
      <i class="bi bi-search absolute left-3 top-2.5 text-gray-400 text-xs"></i>
      <input
        :value="busqueda"
        @input="$emit('update:busqueda', $event.target.value)"
        type="text"
        placeholder="Buscar insumo..."
        class="w-full pl-8 pr-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
      />
    </div>

    <select
      :value="categoriaFiltro"
      @change="$emit('update:categoriaFiltro', $event.target.value)"
      aria-label="Filtrar por categoría"
      class="px-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none capitalize max-w-[44%]"
    >
      <option value="todas">Todas</option>
      <option v-for="cat in categorias.filter(c => c !== 'todas')" :key="cat" :value="cat">
        {{ cat }}
      </option>
    </select>
  </div>
</template>
