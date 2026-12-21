<script setup>
import { ref, computed, watch } from 'vue'
import {
  CATEGORIAS_NOMBRES,
  normalizarCategoriaCatalogo,
  getSubcategoriasPorCategoria
} from '../../../data/catalogoCategories'

const props = defineProps({
  mostrar: { type: Boolean, default: false },
  cargando: { type: Boolean, default: false },
  esActualizacion: { type: Boolean, default: false },
  datosCalculo: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['cerrar', 'guardar-en-catalogo'])

const form = ref({
  titulo: '',
  categoria: 'Hogar & Decoración',
  subcategoria: '',
  descripcion: '',
  imagen: '',
  precio: 0,
  costo: 0,
  stock: 1,
  destacado: true
})

const categoriasDisponibles = CATEGORIAS_NOMBRES
const subcategoriasDisponibles = computed(() => getSubcategoriasPorCategoria(form.value.categoria))

watch(
  () => form.value.categoria,
  (nuevaCat) => {
    const validas = getSubcategoriasPorCategoria(nuevaCat)
    if (!validas.includes(form.value.subcategoria)) {
      form.value.subcategoria = validas[0] || ''
    }
  }
)

watch(
  () => props.datosCalculo,
  (nuevo) => {
    if (nuevo) {
      const cat = normalizarCategoriaCatalogo(nuevo.categoria || 'Hogar & Decoración')
      const validas = getSubcategoriasPorCategoria(cat)
      const sub = nuevo.subcategoria && validas.includes(nuevo.subcategoria)
        ? nuevo.subcategoria
        : validas[0] || ''

      form.value = {
        titulo: nuevo.titulo || 'Producto Especial',
        categoria: cat,
        subcategoria: sub,
        descripcion: nuevo.descripcion || 'Producto elaborado con costos calculados en Wanter.',
        imagen: nuevo.imagen || '',
        precio: parseFloat((nuevo.precio || 0).toFixed(2)),
        costo: parseFloat((nuevo.costo || 0).toFixed(2)),
        stock: parseInt(nuevo.stock, 10) || 1,
        destacado: nuevo.destacado !== undefined ? Boolean(nuevo.destacado) : true
      }
    }
  },
  { immediate: true, deep: true }
)

const handleSubmit = () => {
  emit('guardar-en-catalogo', { ...form.value })
}
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe pb-safe z-50 transition-all duration-200"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white max-w-xl w-full rounded-t-3xl sm:rounded-3xl shadow-2xl border border-brand-border flex flex-col max-h-full overflow-hidden animate-in fade-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
      
      <!-- Mobile Drag Handle -->
      <div class="sm:hidden w-full flex justify-center pt-2 pb-1 bg-white">
        <div class="w-12 h-1.5 bg-gray-300 rounded-full"></div>
      </div>

      <!-- Modal Header (Fijo) -->
      <div class="flex justify-between items-center px-4 py-3.5 sm:px-6 sm:py-4 border-b border-brand-surface shrink-0 bg-white">
        <div class="flex items-center gap-2.5 text-brand-primary">
          <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-brand-surface-alt flex items-center justify-center text-lg sm:text-xl shrink-0">
            <i class="bi bi-bag-check-fill"></i>
          </div>
          <div>
            <h2 class="text-sm sm:text-base md:text-lg font-bold text-brand-ink leading-tight">
              {{ esActualizacion ? 'Actualizar en Catálogo' : 'Publicar en Catálogo' }}
            </h2>
            <p class="text-[11px] sm:text-xs text-gray-500">Precios y costos vinculados automáticamente</p>
          </div>
        </div>
        <button
          type="button"
          @click="emit('cerrar')"
          class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition flex items-center justify-center shrink-0 active:scale-95"
        >
          <i class="bi bi-x-lg text-sm sm:text-base"></i>
        </button>
      </div>

      <!-- Formulario Scrollable -->
      <form @submit.prevent="handleSubmit" class="flex flex-col flex-1 overflow-hidden">
        <div class="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <!-- Nombre / Título -->
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre Comercial *</label>
              <input
                v-model="form.titulo"
                type="text"
                required
                placeholder="Arreglo de Rosas Eternas"
                class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold text-gray-800"
              />
            </div>

            <!-- Categoría y Subcategoría -->
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Categoría</label>
              <select
                v-model="form.categoria"
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
              >
                <option v-for="cat in categoriasDisponibles" :key="cat" :value="cat">
                  {{ cat }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Subcategoría</label>
              <select
                v-model="form.subcategoria"
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
              >
                <option v-for="sub in subcategoriasDisponibles" :key="sub" :value="sub">
                  {{ sub }}
                </option>
              </select>
            </div>

            <!-- Stock Inicial -->
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Stock Disponible</label>
              <input
                v-model.number="form.stock"
                type="number"
                min="1"
                required
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold text-gray-800"
              />
            </div>

            <!-- Precio y Costo Automáticos -->
            <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col justify-center">
              <span class="text-[10px] uppercase font-bold text-emerald-700 block">Costo de Producción</span>
              <span class="text-base font-black text-emerald-900">${{ form.costo.toFixed(2) }}</span>
            </div>

            <div class="p-3 bg-brand-primary text-white rounded-xl shadow-xs flex flex-col justify-center">
              <span class="text-[10px] uppercase font-bold text-white block">Precio de Venta (PVP)</span>
              <span class="text-base font-black text-white">${{ form.precio.toFixed(2) }}</span>
            </div>

            <!-- URL de Imagen -->
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Fotografía del Producto (URL)</label>
              <input
                v-model="form.imagen"
                type="url"
                placeholder="https://ejemplo.com/foto-producto.jpg"
                class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
              />
            </div>

            <!-- Descripción -->
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Descripción para el Cliente</label>
              <textarea
                v-model="form.descripcion"
                rows="2"
                class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Botones de Acción (Fijos abajo) -->
        <div class="p-4 sm:px-6 sm:py-4 border-t border-brand-surface shrink-0 bg-white flex flex-col sm:flex-row justify-end gap-2.5">
          <button
            type="button"
            @click="emit('cerrar')"
            class="w-full sm:w-auto px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition order-2 sm:order-1 text-center"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="cargando"
            class="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 order-1 sm:order-2 active:scale-95"
          >
            <i v-if="cargando" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-check-circle-fill"></i>
            <span>{{ cargando ? 'Guardando...' : esActualizacion ? 'Actualizar Precio' : 'Publicar' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
