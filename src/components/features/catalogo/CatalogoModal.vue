<script setup>
import { ref, computed, watch } from 'vue'
import { useStorage } from '../../../composables/useStorage'
import { useToast } from '../../../composables/useToast'
import { normalizarVariantes } from '../../../composables/useCatalogo'
import { useAuthStore } from '../../../stores/authStore'
import { getNichePreset } from '../../../data/niches'
import {
  CATEGORIAS_NOMBRES,
  normalizarCategoriaCatalogo,
  getSubcategoriasPorCategoria
} from '../../../data/catalogoCategories'

const props = defineProps({
  mostrar: {
    type: Boolean,
    default: false
  },
  productoEditar: {
    type: Object,
    default: null
  },
  cargando: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['cerrar', 'guardar', 'abrir-chat'])

const { subiendo, subirImagen } = useStorage()
const authStore = useAuthStore()
const toast = useToast()

const form = ref({
  titulo: '',
  categoria: 'Ropa & Calzado',
  subcategoria: '',
  descripcion: '',
  imagen: '',
  precio: 0,
  costo: 0,
  stock: 1,
  codigo_barras: '',
  variantesTexto: '',
  destacado: false
})

const categoriasDisponibles = CATEGORIAS_NOMBRES
const subcategoriasDisponibles = computed(() => getSubcategoriasPorCategoria(form.value.categoria))
const preciosBloqueados = computed(() => Boolean(props.productoEditar))

const handleSubirFoto = async (event) => {
  const file = event.target?.files?.[0]
  if (!file) return
  try {
    const url = await subirImagen(file, 'productos')
    if (url) {
      form.value.imagen = url
      toast.success('Imagen subida correctamente')
    }
  } catch (err) {
    toast.error(err?.message || 'No se pudo subir la imagen')
  }
}

watch(
  () => form.value.categoria,
  (nuevaCat) => {
    const validas = getSubcategoriasPorCategoria(nuevaCat)
    if (form.value.subcategoria && !validas.includes(form.value.subcategoria)) {
      form.value.subcategoria = validas[0] || ''
    } else if (!form.value.subcategoria && validas.length > 0) {
      form.value.subcategoria = validas[0]
    }
  }
)

watch(
  () => props.productoEditar,
  (nuevo) => {
    if (nuevo) {
      const cat = normalizarCategoriaCatalogo(nuevo.categoria || 'General')
      const subs = getSubcategoriasPorCategoria(cat)
      const sub = nuevo.subcategoria && subs.includes(nuevo.subcategoria)
        ? nuevo.subcategoria
        : subs[0] || ''

      form.value = {
        titulo: nuevo.titulo || '',
        categoria: cat,
        subcategoria: sub,
        descripcion: nuevo.descripcion || '',
        imagen: nuevo.imagen || '',
        precio: nuevo.precio || 0,
        costo: nuevo.costo || 0,
        stock: nuevo.stock ?? 1,
        codigo_barras: nuevo.codigo_barras || '',
        variantesTexto: normalizarVariantes(nuevo.variantes).join(', '),
        destacado: !!nuevo.destacado
      }
    } else {
      const cat = normalizarCategoriaCatalogo(
        getNichePreset(authStore.user?.businessNiche)?.categoriaCatalogo || 'Bolsos & Accesorios'
      )
      const subs = getSubcategoriasPorCategoria(cat)
      form.value = {
        titulo: '',
        categoria: cat,
        subcategoria: subs[0] || '',
        descripcion: '',
        imagen: '',
        precio: 0,
        costo: 0,
        stock: 1,
        codigo_barras: '',
        variantesTexto: '',
        destacado: false
      }
    }
  },
  { immediate: true }
)

const handleSubmit = () => {
  const { variantesTexto, ...resto } = form.value
  emit('guardar', {
    ...resto,
    variantes: normalizarVariantes(variantesTexto)
  })
}
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 pt-safe-3 pb-safe-3 z-50"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white max-w-xl w-full max-h-[88dvh] rounded-3xl shadow-2xl border border-brand-border flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <!-- Modal Header fijo -->
      <div class="shrink-0 flex justify-between items-center px-4 py-3.5 sm:px-6 sm:py-4 border-b border-brand-surface bg-white">
        <div class="flex items-center gap-2.5 text-brand-primary min-w-0">
          <i class="bi bi-box-seam text-lg sm:text-xl shrink-0"></i>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-bold text-brand-ink truncate">
              {{ productoEditar ? 'Editar Producto' : 'Nuevo Producto en Catálogo' }}
            </h2>
            <p class="text-[11px] text-gray-500 truncate">Completa la ficha técnica y gestiona sus variantes</p>
          </div>
        </div>
        <button
          type="button"
          @click="emit('cerrar')"
          class="w-8 h-8 rounded-full bg-brand-surface hover:bg-brand-surface-alt text-gray-500 hover:text-gray-700 transition flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Cerrar modal"
        >
          <i class="bi bi-x-lg text-sm"></i>
        </button>
      </div>

      <!-- Formulario con scroll interno proporcional en móvil -->
      <form @submit.prevent="handleSubmit" class="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-6 sm:py-4 space-y-3.5">
          <div class="grid grid-cols-2 gap-2.5 sm:gap-3.5">
            <!-- Línea 1: Nombre -->
            <div class="col-span-2">
              <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Nombre / Título *
              </label>
              <input
                v-model="form.titulo"
                type="text"
                required
                placeholder="Ej. Franela básica algodón"
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold"
              />
            </div>

            <!-- Línea 2: Categoría y Subcategoría -->
            <div>
              <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Categoría
              </label>
              <select
                v-model="form.categoria"
                data-testid="catalogo-modal-categoria"
                class="w-full px-2.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
              >
                <option v-for="cat in categoriasDisponibles" :key="cat" :value="cat">
                  {{ cat }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Subcategoría
              </label>
              <select
                v-model="form.subcategoria"
                data-testid="catalogo-modal-subcategoria"
                class="w-full px-2.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
              >
                <option v-for="sub in subcategoriasDisponibles" :key="sub" :value="sub">
                  {{ sub }}
                </option>
              </select>
            </div>

            <!-- Línea 3: Stock y SKU -->
            <div>
              <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Stock Disponible
              </label>
              <input
                v-model.number="form.stock"
                type="number"
                min="0"
                required
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold"
              />
            </div>

            <div>
              <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Código / SKU (POS)
              </label>
              <input
                v-model="form.codigo_barras"
                type="text"
                placeholder="SKU-001"
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-mono"
              />
            </div>

            <!-- Línea 4: Variantes y Foto -->
            <div>
              <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Variantes (coma)
              </label>
              <input
                v-model="form.variantesTexto"
                type="text"
                placeholder="Ej. S, M, L"
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="block text-[10px] sm:text-xs font-bold text-gray-700 uppercase tracking-wider truncate">
                  Fotografía
                </label>
                <label class="text-[10px] font-bold text-brand-primary hover:underline cursor-pointer flex items-center gap-1 shrink-0">
                  <i :class="subiendo ? 'bi bi-arrow-repeat animate-spin' : 'bi bi-cloud-arrow-up'"></i>
                  <span>{{ subiendo ? 'Subiendo' : 'Subir' }}</span>
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    :disabled="subiendo"
                    @change="handleSubirFoto"
                  />
                </label>
              </div>
              <input
                v-model="form.imagen"
                type="url"
                placeholder="https://..."
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <!-- SECCIÓN DE PRECIO & COSTO + BOTÓN CHAT EN LA ESQUINA -->
          <div class="relative p-3.5 sm:p-4 bg-brand-surface-alt rounded-2xl border border-brand-border space-y-3">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 pr-2">
                <span class="text-xs font-bold text-brand-primary uppercase tracking-wider block">
                  Fijación de Precios & Costos
                </span>
                <span class="text-[11px] text-gray-500 block mt-0.5">
                  {{
                    preciosBloqueados
                      ? 'Para ajustar costos o PVP, abre el chat del producto.'
                      : 'Fija el precio directo o calcula con Wanter en el chat.'
                  }}
                </span>
              </div>

              <button
                type="button"
                data-testid="modal-abrir-chat-btn"
                @click="emit('abrir-chat', productoEditar)"
                class="w-9 h-9 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white transition flex items-center justify-center shadow-xs shrink-0 cursor-pointer"
                :title="productoEditar ? 'Abrir chat de cálculo del producto' : 'Ir al chat de cálculo'"
                aria-label="Abrir chat de cálculo del producto"
              >
                <i class="bi bi-chat-dots-fill text-sm"></i>
              </button>
            </div>

            <div class="grid grid-cols-2 gap-3 pt-0.5">
              <div>
                <label class="flex items-center gap-1 text-[10px] sm:text-xs font-bold text-gray-700 uppercase mb-1">
                  <span>Costo Base ($)</span>
                  <i v-if="preciosBloqueados" class="bi bi-lock-fill text-[10px] text-gray-400"></i>
                </label>
                <input
                  v-model.number="form.costo"
                  type="number"
                  step="0.01"
                  min="0"
                  :disabled="preciosBloqueados"
                  placeholder="0.00"
                  data-testid="catalogo-modal-costo"
                  class="w-full px-3 py-2 text-xs border border-brand-border rounded-xl font-bold transition"
                  :class="preciosBloqueados ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white text-gray-700 focus:ring-2 focus:ring-brand-primary focus:outline-none'"
                />
              </div>

              <div>
                <label class="flex items-center gap-1 text-[10px] sm:text-xs font-bold text-brand-primary uppercase mb-1">
                  <span>Precio PVP ($) *</span>
                  <i v-if="preciosBloqueados" class="bi bi-lock-fill text-[10px] text-gray-400"></i>
                </label>
                <input
                  v-model.number="form.precio"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  :disabled="preciosBloqueados"
                  placeholder="0.00"
                  data-testid="catalogo-modal-precio"
                  class="w-full px-3 py-2 text-xs border border-brand-border rounded-xl font-bold transition"
                  :class="preciosBloqueados ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white text-brand-primary focus:ring-2 focus:ring-brand-primary focus:outline-none'"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Footer fijo con botones -->
        <div class="shrink-0 flex justify-end gap-2.5 px-4 py-3 sm:px-6 sm:py-4 border-t border-brand-surface bg-white">
          <button
            type="button"
            @click="emit('cerrar')"
            class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="cargando"
            class="px-5 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <i v-if="cargando" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-check2-circle"></i>
            <span>{{ productoEditar ? 'Guardar Cambios' : 'Registrar Producto' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
