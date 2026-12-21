<script setup>
import { useAuthStore } from '../../../stores/authStore'

defineProps({
  item: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['editar', 'eliminar', 'ver-calculo', 'duplicar-calculo'])
const authStore = useAuthStore()

const margen = (item) => {
  const precio = parseFloat(item.precio) || 0
  const costo = parseFloat(item.costo) || 0
  if (precio <= 0) return 0
  return (((precio - costo) / precio) * 100).toFixed(0)
}
</script>

<template>
  <div class="bg-white rounded-2xl shadow-xs hover:shadow-md transition duration-200 border border-brand-border overflow-hidden flex flex-col justify-between group">
    <!-- Imagen / Header de Tarjeta -->
    <div class="relative h-44 bg-gray-100 overflow-hidden">
      <img
        v-if="item.imagen"
        :src="item.imagen"
        :alt="item.titulo"
        class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
      />
      <div v-else class="w-full h-full bg-brand-surface flex flex-col items-center justify-center text-gray-400">
        <i class="bi bi-image text-3xl text-gray-300"></i>
        <span class="text-[11px] mt-1">Sin fotografía</span>
      </div>

      <!-- Badge de Categoría y Subcategoría -->
      <span class="absolute top-3 left-3 px-2.5 py-1 bg-white/90 backdrop-blur-sm text-[10px] font-bold text-brand-primary rounded-lg shadow-xs max-w-[65%] truncate">
        {{ item.categoria || 'General' }}<template v-if="item.subcategoria"> · {{ item.subcategoria }}</template>
      </span>

      <!-- Badge de Stock -->
      <span
        class="absolute top-3 right-3 px-2 py-0.5 text-[10px] font-bold rounded-lg shadow-xs"
        :class="(item.stock && item.stock > 0) ? 'bg-emerald-100/90 text-emerald-800' : 'bg-rose-100/90 text-rose-800'"
      >
        <i class="bi" :class="(item.stock && item.stock > 0) ? 'bi-check2' : 'bi-exclamation-triangle'"></i>
        {{ (item.stock && item.stock > 0) ? `Stock: ${item.stock}` : 'Agotado' }}
      </span>
    </div>

    <!-- Cuerpo de la Tarjeta -->
    <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
      <div>
        <h3 class="font-bold text-sm text-brand-ink group-hover:text-brand-primary transition line-clamp-1">
          {{ item.titulo }}
        </h3>
        <p class="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
          {{ item.descripcion || 'Sin descripción detallada.' }}
        </p>
      </div>

      <!-- Resumen Financiero del Producto -->
      <div class="pt-3 border-t border-brand-surface space-y-2">
        <div class="flex items-center justify-between">
          <div>
            <span class="text-[10px] text-gray-400 uppercase font-semibold block">Precio Venta (PVP)</span>
            <span class="text-lg font-black text-brand-ink">
              {{ authStore.user.currencySymbol || '$' }}{{ Number(item.precio || 0).toFixed(2) }}
            </span>
          </div>

          <div class="text-right">
            <span class="text-[10px] text-gray-400 uppercase font-semibold block">Costo Base</span>
            <span class="text-xs font-bold text-gray-600">
              {{ authStore.user.currencySymbol || '$' }}{{ Number(item.costo || 0).toFixed(2) }}
            </span>
          </div>

          <div class="text-right pl-2 border-l border-brand-surface">
            <span class="text-[10px] text-emerald-700 uppercase font-bold block">Margen</span>
            <span class="text-xs font-bold text-emerald-600">
              {{ margen(item) }}%
            </span>
          </div>
        </div>

        <!-- Botones de Acción -->
        <div class="flex items-center justify-between gap-1.5 pt-2">
          <div v-if="item.calculo_chat" class="flex items-center gap-1">
            <button
              type="button"
              @click="emit('ver-calculo', item)"
              class="px-2.5 py-1.5 bg-brand-primary-soft hover:bg-brand-primary text-brand-primary hover:text-white text-[11px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
              title="Reabrir chat de cálculo para recalcular o actualizar precio"
            >
              <i class="bi bi-chat-dots-fill"></i>
              <span>Cálculo</span>
            </button>
            <button
              type="button"
              @click="emit('duplicar-calculo', item)"
              class="p-1.5 text-gray-500 hover:text-brand-primary hover:bg-brand-surface-alt rounded-lg transition cursor-pointer"
              title="Duplicar cálculo como nuevo borrador"
            >
              <i class="bi bi-copy"></i>
            </button>
          </div>
          <div v-else></div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              @click="emit('editar', item)"
              class="px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-gray-700 hover:text-brand-primary text-xs font-bold rounded-lg border border-brand-border transition flex items-center gap-1 cursor-pointer"
              title="Editar producto"
            >
              <i class="bi bi-pencil-square"></i>
              <span>Editar</span>
            </button>
            <button
              type="button"
              @click="emit('eliminar', item.id)"
              class="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
              title="Eliminar producto"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
