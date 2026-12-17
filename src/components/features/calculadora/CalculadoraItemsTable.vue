<script setup>
import { ref } from 'vue'
import CalculadoraTiposModal from './CalculadoraTiposModal.vue'

defineProps({
  items: { type: Array, required: true },
  cantidadProduccion: { type: Number, required: true },
  calcularCostoUnitario: { type: Function, required: true },
  calcularSubtotalItem: { type: Function, required: true },
  calcularInversionItem: { type: Function, required: true }
})

const emit = defineEmits(['agregar-item', 'eliminar-item'])
const modalTiposAbierto = ref(false)
</script>

<template>
  <div class="bg-white p-4 sm:p-6 rounded-2xl border border-brand-border shadow-xs space-y-4">
    <!-- Header de la sección de Materiales -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-brand-surface pb-3">
      <div>
        <div class="flex items-center gap-2 text-brand-primary font-bold text-sm">
          <i class="bi bi-puzzle-fill"></i>
          <span>Materiales e Insumos del Pedido</span>
        </div>
        <p class="text-xs text-gray-500 mt-0.5">
          Agrega insumos comprados por paquete (rollos, bolsas) o gastos fijos directos (cartulina, anime, etiquetas)
        </p>
      </div>

      <!-- Botones Rápidos para Agregar Material -->
      <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <button
          type="button"
          @click="emit('agregar-item', 'paquete')"
          class="flex-1 sm:flex-none px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-primary text-xs font-bold rounded-xl border border-brand-border transition flex items-center justify-center gap-1.5"
          title="Para rollos de cinta, paquetes de palillos, bolsas de silicones, etc."
        >
          <i class="bi bi-boxes"></i> + Por Paquete
        </button>

        <button
          type="button"
          @click="emit('agregar-item', 'lote')"
          class="flex-1 sm:flex-none px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-primary text-xs font-bold rounded-xl border border-brand-border transition flex items-center justify-center gap-1.5"
          title="Para láminas completas, impresiones o gastos compartidos entre todo el lote"
        >
          <i class="bi bi-pie-chart-fill"></i> + Gasto Fijo
        </button>

        <button
          type="button"
          @click="emit('agregar-item', 'unidad')"
          class="flex-1 sm:flex-none px-3 py-1.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-primary text-xs font-bold rounded-xl border border-brand-border transition flex items-center justify-center gap-1.5"
          title="Para bases, cajas individuales o accesorios por cada pieza"
        >
          <i class="bi bi-tag-fill"></i> + Costo Directo
        </button>
      </div>
    </div>

    <!-- Lista de Insumos -->
    <div class="space-y-3">
      <div
        v-for="(item, idx) in items"
        :key="item.id"
        class="p-3.5 sm:p-4 rounded-xl border transition"
        :class="item.tipo === 'lote'
          ? 'bg-amber-50/40 border-amber-200'
          : item.tipo === 'unidad'
            ? 'bg-blue-50/40 border-blue-200'
            : 'bg-brand-surface/60 border-brand-border'"
      >
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <!-- Columna 1: Tipo y Nombre -->
          <div class="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <!-- Selector de Tipo -->
            <div class="sm:col-span-4">
              <div class="flex items-center justify-between mb-1">
                <label class="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Tipo de Compra
                </label>
                <button
                  type="button"
                  @click="modalTiposAbierto = true"
                  class="text-[10px] font-bold text-brand-primary hover:text-[#733B53] hover:underline flex items-center gap-1 cursor-pointer transition"
                  title="Ver explicación y ejemplos de cada tipo"
                >
                  ¿Cuál elijo?
                </button>
              </div>
              <select
                v-model="item.tipo"
                class="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-semibold text-gray-700 cursor-pointer focus:ring-1 focus:ring-brand-primary"
              >
                <option value="paquete">📦 Por Paquete / Granel</option>
                <option value="lote">🎯 Gasto Fijo del Lote</option>
                <option value="unidad">🏷️ Costo Directo por Pieza</option>
              </select>
            </div>

            <!-- Nombre del Insumo -->
            <div class="sm:col-span-8">
              <label class="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Nombre del Insumo
              </label>
              <input
                v-model="item.nombre"
                type="text"
                :placeholder="item.tipo === 'lote' ? 'Lámina anime, Hoja etiquetas' : item.tipo === 'unidad' ? 'Base de madera, Caja de regalo' : 'Rollo cinta, Palillos de altura, Silicones'"
                class="w-full px-3 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-medium text-gray-800 focus:ring-1 focus:ring-brand-primary"
              />
            </div>
          </div>

          <!-- Columna 2: Parámetros según Tipo -->
          <div class="flex-1">
            <!-- CASO 1: POR PAQUETE / ROLLO -->
            <div v-if="item.tipo === 'paquete' || !item.tipo" class="grid grid-cols-3 gap-2">
              <div>
                <label class="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Precio Paquete ($)
                </label>
                <input
                  v-model.number="item.precioPaquete"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="7.50"
                  class="w-full px-2 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-semibold text-gray-800"
                />
              </div>

              <div>
                <label class="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                  ¿Cuanto trae?
                </label>
                <input
                  v-model.number="item.unidadesPaquete"
                  type="number"
                  min="1"
                  placeholder="20"
                  class="w-full px-2 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-medium text-gray-700"
                />
              </div>

              <div>
                <label class="block text-[10px] font-bold text-brand-primary uppercase tracking-wider mb-1">
                  ¿Cuanto usaste?
                </label>
                <input
                  v-model.number="item.cantidadUso"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="9"
                  class="w-full px-2 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-bold text-brand-primary"
                />
              </div>
            </div>

            <!-- CASO 2: GASTO FIJO LOTE -->
            <div v-else-if="item.tipo === 'lote'" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Costo Total para los {{ cantidadProduccion }} arreglos ($)
                </label>
                <input
                  v-model.number="item.costoFijoLote"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="4.00"
                  class="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-bold text-amber-800"
                />
              </div>
              <div class="flex items-center text-xs text-gray-500 pt-3">
                <span>Se divide entre {{ cantidadProduccion }} productos = <strong>${{ (calcularSubtotalItem(item)).toFixed(2) }} c/u</strong></span>
              </div>
            </div>

            <!-- CASO 3: COSTO FIJO POR PIEZA -->
            <div v-else-if="item.tipo === 'unidad'" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Costo por cada 1 arreglo ($)
                </label>
                <input
                  v-model.number="item.costoFijoUnidad"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="1.50"
                  class="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-bold text-blue-800"
                />
              </div>
              <div class="flex items-center text-xs text-gray-500 pt-3">
                <span>Total para el lote: <strong>${{ ((parseFloat(item.costoFijoUnidad) || 0) * cantidadProduccion).toFixed(2) }}</strong></span>
              </div>
            </div>
          </div>

          <!-- Columna 3: Subtotal y Botón Eliminar -->
          <div class="flex items-center justify-between lg:justify-end gap-4 min-w-32 border-t lg:border-t-0 border-gray-200 pt-2 lg:pt-0">
            <div class="text-right">
              <span class="text-[10px] uppercase font-bold text-gray-400 block">Gasto por Arreglo</span>
              <span class="text-sm font-black text-gray-900">
                ${{ calcularSubtotalItem(item).toFixed(2) }}
              </span>
            </div>

            <button
              v-if="items.length > 1"
              @click="emit('eliminar-item', idx)"
              type="button"
              class="w-8 h-8 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition"
              title="Eliminar insumo"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Explicativa de Tipos de Compra -->
    <CalculadoraTiposModal
      :mostrar="modalTiposAbierto"
      @cerrar="modalTiposAbierto = false"
    />
  </div>
</template>
