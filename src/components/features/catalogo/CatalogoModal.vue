<script setup>
import { ref, watch } from 'vue'
import { useStorage } from '../../../composables/useStorage'
import { useToast } from '../../../composables/useToast'
import { normalizarVariantes } from '../../../composables/useCatalogo'
import { useAuthStore } from '../../../stores/authStore'
import { getNichePreset } from '../../../data/niches'
import CatalogoCalculadoraEmbed from './CatalogoCalculadoraEmbed.vue'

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

const emit = defineEmits(['cerrar', 'guardar'])

const { subiendo, subirImagen } = useStorage()
const authStore = useAuthStore()
const toast = useToast()
const mostrarCalculadora = ref(false)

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

const form = ref({
  titulo: '',
  categoria: 'Bolsos & Accesorios',
  descripcion: '',
  imagen: '',
  precio: 0,
  costo: 0,
  stock: 1,
  codigo_barras: '',
  variantesTexto: '',
  destacado: false
})

const categoriasDisponibles = [
  'Bolsos & Accesorios',
  'Joyería & Bisutería',
  'Ropa & Calzado',
  'Hogar & Decoración',
  'Papelería & Regalos',
  'Repostería & Gourmet',
  'Belleza & Cuidado Personal',
  'General'
]

watch(
  () => props.productoEditar,
  (nuevo) => {
    if (nuevo) {
      form.value = {
        titulo: nuevo.titulo || '',
        categoria: nuevo.categoria || 'General',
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
      form.value = {
        titulo: '',
        categoria: getNichePreset(authStore.user?.businessNiche)?.categoriaCatalogo || 'Bolsos & Accesorios',
        descripcion: '',
        imagen: '',
        precio: 0,
        costo: 0,
        stock: 1,
        codigo_barras: '',
        variantesTexto: '',
        destacado: false
      }
      mostrarCalculadora.value = false
    }
  },
  { immediate: true }
)

const aplicarCalculo = ({ precio, costo }) => {
  form.value.precio = precio
  form.value.costo = costo
  mostrarCalculadora.value = false
}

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
    class="fixed inset-0 bg-black/50 backdrop-blur-xs flex flex-col p-4 pt-safe-4 pb-safe-4 z-50 overflow-y-auto"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-brand-border space-y-6 my-auto mx-auto animate-in fade-in zoom-in-95 duration-150">
      <!-- Modal Header -->
      <div class="flex justify-between items-center border-b border-brand-surface pb-4">
        <div class="flex items-center gap-2.5 text-brand-primary">
          <i class="bi bi-box-seam text-xl"></i>
          <div>
            <h2 class="text-lg font-bold text-brand-ink">
              {{ productoEditar ? 'Editar Producto' : 'Agregar Nuevo Producto al Catálogo' }}
            </h2>
            <p class="text-xs text-gray-500">Completa la ficha técnica y fija el precio de venta al público</p>
          </div>
        </div>
        <button
          type="button"
          @click="emit('cerrar')"
          class="text-gray-400 hover:text-gray-600 transition"
        >
          <i class="bi bi-x-lg text-lg"></i>
        </button>
      </div>

      <!-- Formulario Principal -->
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Título -->
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre / Título del Producto *</label>
            <input
              v-model="form.titulo"
              type="text"
              required
              placeholder="Bolso Tote de Cuero Vegano"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold"
            />
          </div>

          <!-- Categoría -->
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Categoría</label>
            <select
              v-model="form.categoria"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
            >
              <option v-for="cat in categoriasDisponibles" :key="cat" :value="cat">
                {{ cat }}
              </option>
            </select>
          </div>

          <!-- Stock -->
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Stock / Cantidad Disponible</label>
            <input
              v-model.number="form.stock"
              type="number"
              min="0"
              required
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold"
            />
          </div>

          <!-- Código de barras / SKU para POS -->
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Código de Barras / SKU (POS)</label>
            <input
              v-model="form.codigo_barras"
              type="text"
              placeholder="7591234567890 o SKU-001"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-mono"
            />
          </div>

          <!-- Variantes (talla / color / aroma) -->
          <div>
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Variantes (separadas por coma)</label>
            <input
              v-model="form.variantesTexto"
              type="text"
              placeholder="Ej. S, M, L o Vainilla, Lavanda"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
            />
          </div>

          <!-- Imagen URL o Subida a Storage -->
          <div class="sm:col-span-2">
            <div class="flex items-center justify-between mb-1">
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider">Fotografía del Producto</label>
              <label class="text-[11px] font-bold text-brand-primary hover:underline cursor-pointer flex items-center gap-1">
                <i :class="subiendo ? 'bi bi-arrow-repeat animate-spin' : 'bi bi-cloud-arrow-up'"></i>
                <span>{{ subiendo ? 'Subiendo...' : 'Subir foto' }}</span>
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
              placeholder="https://ejemplo.com/foto-producto.jpg"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
            />
          </div>

          <!-- Descripción -->
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Descripción Comercial</label>
            <textarea
              v-model="form.descripcion"
              rows="2"
              placeholder="Detalles sobre materiales, medidas, colores disponibles..."
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
            ></textarea>
          </div>
        </div>

        <!-- SECCIÓN DE PRECIO & ACCESO A LA CALCULADORA -->
        <div class="p-4 bg-brand-surface-alt rounded-2xl border border-brand-border space-y-3">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <span class="text-xs font-bold text-brand-primary uppercase tracking-wider block">Fijación de Precios & Costos</span>
              <span class="text-[11px] text-gray-500">¿No sabes cuánto cobrar? Usa la calculadora automática</span>
            </div>
            <button
              type="button"
              @click="mostrarCalculadora = !mostrarCalculadora"
              class="px-3.5 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs"
            >
              <i class="bi bi-calculator-fill"></i>
              <span>{{ mostrarCalculadora ? 'Ocultar Calculadora' : 'Calcular con Calculadora' }}</span>
            </button>
          </div>

          <!-- Calculadora Embebida -->
          <CatalogoCalculadoraEmbed
            v-if="mostrarCalculadora"
            @aplicar-precio="aplicarCalculo"
            @cerrar="mostrarCalculadora = false"
          />

          <!-- Campos de Precio y Costo Directo -->
          <div class="grid grid-cols-2 gap-4 pt-1">
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Costo Base ($)</label>
              <input
                v-model.number="form.costo"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                class="w-full px-3.5 py-2 text-xs bg-white border border-brand-border rounded-xl font-bold text-gray-700"
              />
            </div>

            <div>
              <label class="block text-xs font-bold text-brand-primary uppercase mb-1">Precio de Venta PVP ($) *</label>
              <input
                v-model.number="form.precio"
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="0.00"
                class="w-full px-3.5 py-2 text-xs bg-white border border-brand-border rounded-xl font-bold text-brand-primary focus:ring-2 focus:ring-brand-primary"
              />
            </div>
          </div>
        </div>

        <!-- Botones de Acción -->
        <div class="flex justify-end gap-3 pt-4 border-t border-brand-surface">
          <button
            type="button"
            @click="emit('cerrar')"
            class="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="cargando"
            class="px-7 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-2"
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
