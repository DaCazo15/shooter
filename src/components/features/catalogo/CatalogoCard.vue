<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../../../stores/authStore'

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    required: true
  },
  columnas: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['editar', 'eliminar', 'ver-calculo', 'duplicar-calculo'])
const authStore = useAuthStore()

const esCompacto = computed(() => props.columnas >= 2)
const esUltraCompacto = computed(() => props.columnas >= 3)

const imageHeightClass = computed(() => {
  if (props.columnas === 4) return 'h-16 sm:h-28'
  if (props.columnas === 3) return 'h-20 sm:h-32'
  if (props.columnas === 2) return 'h-28 sm:h-40'
  return 'h-44'
})

const margen = (item) => {
  const precio = parseFloat(item.precio) || 0
  const costo = parseFloat(item.costo) || 0
  if (precio <= 0) return 0
  return (((precio - costo) / precio) * 100).toFixed(0)
}
</script>

<template>
  <div
    class="bg-white shadow-xs hover:shadow-md transition duration-200 border border-brand-border overflow-hidden flex flex-col justify-between group"
    :class="esUltraCompacto ? 'rounded-xl sm:rounded-2xl' : 'rounded-2xl'"
  >
    <!-- Imagen / Header de Tarjeta -->
    <div
      class="relative bg-gray-100 overflow-hidden cursor-pointer"
      :class="imageHeightClass"
      @click="emit('editar', item)"
    >
      <img
        v-if="item.imagen"
        :src="item.imagen"
        :alt="item.titulo"
        class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
      />
      <div v-else class="w-full h-full bg-brand-surface flex flex-col items-center justify-center text-gray-400">
        <i class="bi bi-image text-gray-300" :class="esUltraCompacto ? 'text-lg sm:text-2xl' : 'text-3xl'"></i>
        <span v-if="!esUltraCompacto" class="text-[11px] mt-1">Sin fotografía</span>
      </div>

      <!-- Badge de Categoría y Subcategoría (visible en 1 y 2 columnas) -->
      <span
        v-if="!esUltraCompacto"
        class="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-white/90 backdrop-blur-sm text-[9px] sm:text-[10px] font-bold text-brand-primary rounded-lg shadow-xs max-w-[60%] truncate"
      >
        {{ item.categoria || 'General' }}<template v-if="item.subcategoria"> · {{ item.subcategoria }}</template>
      </span>

      <!-- Badge de Stock -->
      <span
        class="absolute font-bold rounded-lg shadow-xs"
        :class="[
          esUltraCompacto ? 'top-1 right-1 px-1.5 py-0.5 text-[8px] sm:text-[10px]' : 'top-2 right-2 sm:top-3 sm:right-3 px-2 py-0.5 text-[9px] sm:text-[10px]',
          (item.stock && item.stock > 0) ? 'bg-emerald-100/90 text-emerald-800' : 'bg-rose-100/90 text-rose-800'
        ]"
      >
        <template v-if="esUltraCompacto">
          {{ (item.stock && item.stock > 0) ? item.stock : '0' }}
        </template>
        <template v-else>
          <i class="bi" :class="(item.stock && item.stock > 0) ? 'bi-check2' : 'bi-exclamation-triangle'"></i>
          {{ (item.stock && item.stock > 0) ? `Stock: ${item.stock}` : 'Agotado' }}
        </template>
      </span>
    </div>

    <!-- Cuerpo de la Tarjeta -->
    <div
      class="flex-1 flex flex-col justify-between"
      :class="esUltraCompacto ? 'p-1.5 sm:p-3 space-y-1.5 sm:space-y-2.5' : esCompacto ? 'p-2.5 sm:p-4 space-y-2 sm:space-y-3' : 'p-5 space-y-4'"
    >
      <div>
        <h3
          class="font-bold text-brand-ink group-hover:text-brand-primary transition line-clamp-1"
          :class="esUltraCompacto ? 'text-[10px] sm:text-xs' : esCompacto ? 'text-xs sm:text-sm' : 'text-sm'"
        >
          {{ item.titulo }}
        </h3>
        <p
          v-if="!esUltraCompacto"
          class="text-gray-500 mt-1 line-clamp-2 leading-relaxed"
          :class="esCompacto ? 'text-[10px] sm:text-xs hidden sm:block' : 'text-xs'"
        >
          {{ item.descripcion || 'Sin descripción detallada.' }}
        </p>
      </div>

      <!-- Resumen Financiero del Producto -->
      <div class="border-t border-brand-surface" :class="esUltraCompacto ? 'pt-1.5 space-y-1' : 'pt-2 sm:pt-3 space-y-2'">
        <div class="flex items-center justify-between gap-1">
          <div class="min-w-0">
            <span v-if="!esUltraCompacto" class="text-[9px] sm:text-[10px] text-gray-400 uppercase font-semibold block truncate">
              {{ esCompacto ? 'PVP' : 'Precio Venta (PVP)' }}
            </span>
            <span
              class="font-black text-brand-ink tabular-nums"
              :class="esUltraCompacto ? 'text-[11px] sm:text-sm' : esCompacto ? 'text-sm sm:text-base' : 'text-lg'"
            >
              {{ authStore.user.currencySymbol || '$' }}{{ Number(item.precio || 0).toFixed(2) }}
            </span>
          </div>

          <div v-if="!esCompacto" class="text-right">
            <span class="text-[10px] text-gray-400 uppercase font-semibold block">Costo Base</span>
            <span class="text-xs font-bold text-gray-600 tabular-nums">
              {{ authStore.user.currencySymbol || '$' }}{{ Number(item.costo || 0).toFixed(2) }}
            </span>
          </div>

          <div v-if="!esUltraCompacto" class="text-right pl-2 border-l border-brand-surface">
            <span class="text-[9px] sm:text-[10px] text-emerald-700 uppercase font-bold block">Margen</span>
            <span class="text-[11px] sm:text-xs font-bold text-emerald-600 tabular-nums">
              {{ margen(item) }}%
            </span>
          </div>
        </div>

        <!-- Botones de Acción -->
        <div class="flex items-center justify-between gap-1" :class="esUltraCompacto ? 'pt-0.5' : 'pt-1.5 sm:pt-2'">
          <div v-if="item.calculo_chat" class="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              @click="emit('ver-calculo', item)"
              class="bg-brand-primary-soft hover:bg-brand-primary text-brand-primary hover:text-white font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
              :class="esUltraCompacto ? 'p-1 text-[10px]' : esCompacto ? 'px-1.5 py-1 text-[10px] sm:px-2 sm:py-1.5 sm:text-[11px]' : 'px-2.5 py-1.5 text-[11px]'"
              title="Reabrir chat de cálculo para recalcular o actualizar precio"
            >
              <i class="bi bi-chat-dots-fill"></i>
              <span v-if="!esCompacto">Cálculo</span>
            </button>
            <button
              v-if="!esUltraCompacto"
              type="button"
              @click="emit('duplicar-calculo', item)"
              class="p-1 sm:p-1.5 text-gray-500 hover:text-brand-primary hover:bg-brand-surface-alt rounded-lg transition cursor-pointer text-xs"
              title="Duplicar cálculo como nuevo borrador"
            >
              <i class="bi bi-copy"></i>
            </button>
          </div>
          <div v-else></div>

          <div class="flex items-center gap-0.5 sm:gap-1.5">
            <button
              type="button"
              @click="emit('editar', item)"
              class="bg-brand-surface hover:bg-brand-surface-alt text-gray-700 hover:text-brand-primary font-bold rounded-lg border border-brand-border transition flex items-center gap-1 cursor-pointer"
              :class="esUltraCompacto ? 'p-1 text-[10px]' : esCompacto ? 'px-2 py-1 text-[10px] sm:px-2.5 sm:py-1.5 sm:text-xs' : 'px-3 py-1.5 text-xs'"
              title="Editar producto"
            >
              <i class="bi bi-pencil-square"></i>
              <span v-if="!esCompacto">Editar</span>
            </button>
            <button
              v-if="!esUltraCompacto"
              type="button"
              @click="emit('eliminar', item.id)"
              class="p-1 sm:p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer text-xs"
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
