<script setup>
import { computed } from 'vue'

const props = defineProps({
  materiales: {
    type: Array,
    default: () => []
  },
  cargando: Boolean,
  hayFiltrosActivos: Boolean
})

const emit = defineEmits(['crear', 'editar', 'eliminar'])

const esStockBajo = (mat) => (Number(mat.cantidad) || 0) <= (Number(mat.stockMinimo) || 0)

const emptyTitle = computed(() =>
  props.hayFiltrosActivos ? 'No se encontraron insumos' : 'Sin materiales en inventario'
)

const emptySubtitle = computed(() =>
  props.hayFiltrosActivos
    ? 'Prueba cambiando los filtros de búsqueda.'
    : 'Lleva el control de tus existencias de materia prima, empaques y suministros.'
)
</script>

<template>
  <div v-if="cargando && !materiales.length" class="text-center py-12">
    <i class="bi bi-arrow-repeat animate-spin text-2xl text-brand-primary"></i>
    <p class="text-xs text-gray-500 mt-2">Cargando inventario de materiales...</p>
  </div>

  <div v-else-if="!materiales.length" class="text-center py-16 bg-white rounded-2xl border border-dashed border-brand-border space-y-3">
    <div class="w-14 h-14 mx-auto rounded-2xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-2xl">
      <i class="bi bi-box-seam"></i>
    </div>
    <h3 class="font-bold text-sm text-brand-ink">{{ emptyTitle }}</h3>
    <p class="text-xs text-gray-500 max-w-sm mx-auto">{{ emptySubtitle }}</p>
    <button
      v-if="!hayFiltrosActivos"
      type="button"
      @click="emit('crear')"
      class="mt-2 px-5 py-2 bg-brand-primary text-white text-xs font-bold rounded-xl shadow-xs hover:bg-brand-primary-hover transition inline-flex items-center gap-1.5"
    >
      <i class="bi bi-plus-circle"></i> Registrar primer insumo
    </button>
  </div>

  <div v-else class="bg-white rounded-2xl border border-brand-border shadow-xs overflow-hidden">
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-brand-surface border-b border-brand-border text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            <th class="py-3 px-4">Material / Insumo</th>
            <th class="py-3 px-4">Categoría</th>
            <th class="py-3 px-4 text-center">Stock Actual</th>
            <th class="py-3 px-4 text-right">Costo Unit.</th>
            <th class="py-3 px-4 text-right">Valor Total</th>
            <th class="py-3 px-4">Proveedor</th>
            <th class="py-3 px-4 text-center">Acciones</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-surface text-xs">
          <tr
            v-for="mat in materiales"
            :key="mat.id"
            class="hover:bg-brand-surface/60 transition"
          >
            <td class="py-3 px-4">
              <div class="font-bold text-brand-ink">{{ mat.nombre }}</div>
              <div v-if="mat.notas" class="text-[10px] text-gray-400 truncate max-w-xs">{{ mat.notas }}</div>
            </td>

            <td class="py-3 px-4">
              <span class="px-2.5 py-1 bg-brand-surface-alt text-brand-primary text-[10px] font-bold rounded-lg inline-block">
                {{ mat.categoria || 'General' }}
              </span>
            </td>

            <td class="py-3 px-4 text-center">
              <div class="inline-flex items-center gap-1.5">
                <span
                  class="font-bold px-2 py-0.5 rounded-md text-xs"
                  :class="esStockBajo(mat) ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'"
                >
                  {{ mat.cantidad }} {{ mat.unidad }}
                </span>
                <span
                  v-if="esStockBajo(mat)"
                  title="Stock bajo el mínimo sugerido"
                  class="text-amber-500 text-xs"
                >
                  <i class="bi bi-exclamation-circle-fill"></i>
                </span>
              </div>
            </td>

            <td class="py-3 px-4 text-right font-medium text-gray-600">
              ${{ (Number(mat.costoUnitario) || 0).toFixed(2) }}
            </td>

            <td class="py-3 px-4 text-right font-bold text-brand-ink">
              ${{ ((Number(mat.cantidad) || 0) * (Number(mat.costoUnitario) || 0)).toFixed(2) }}
            </td>

            <td class="py-3 px-4 text-gray-600">
              <span v-if="mat.proveedor" class="inline-flex items-center gap-1 text-[11px]">
                <i class="bi bi-truck text-gray-400"></i> {{ mat.proveedor }}
              </span>
              <span v-else class="text-gray-400 text-[11px] italic">No asignado</span>
            </td>

            <td class="py-3 px-4 text-center">
              <div class="inline-flex items-center gap-1">
                <button
                  type="button"
                  @click="emit('editar', mat)"
                  title="Editar material"
                  class="p-1.5 text-brand-primary hover:bg-brand-surface-alt rounded-lg transition"
                >
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  @click="emit('eliminar', mat.id)"
                  title="Eliminar material"
                  class="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
