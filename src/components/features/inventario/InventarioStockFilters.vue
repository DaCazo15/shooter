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

defineEmits(['update:busqueda', 'update:categoriaFiltro', 'crear'])
</script>

<template>
  <div class="bg-white p-4 rounded-2xl border border-brand-border shadow-xs flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
    <div class="relative flex-1 max-w-md">
      <i class="bi bi-search absolute left-3.5 top-2.5 text-gray-400 text-xs"></i>
      <input
        :value="busqueda"
        @input="$emit('update:busqueda', $event.target.value)"
        type="text"
        placeholder="Buscar insumo por nombre, proveedor..."
        class="w-full pl-9 pr-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
      />
    </div>

    <div class="flex items-center gap-2">
      <select
        :value="categoriaFiltro"
        @change="$emit('update:categoriaFiltro', $event.target.value)"
        class="px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none capitalize"
      >
        <option value="todas">Todas las categorías</option>
        <option v-for="cat in categorias.filter(c => c !== 'todas')" :key="cat" :value="cat">
          {{ cat }}
        </option>
      </select>

      <button
        type="button"
        @click="$emit('crear')"
        class="px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 shrink-0"
      >
        <i class="bi bi-plus-lg"></i> Insumo
      </button>
    </div>
  </div>
</template>
