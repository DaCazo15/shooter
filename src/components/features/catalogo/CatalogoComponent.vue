<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCatalogo, guardarChatCatalogoLocal } from '../../../composables/useCatalogo'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import CatalogoStats from './CatalogoStats.vue'
import CatalogoCard from './CatalogoCard.vue'
import CatalogoModal from './CatalogoModal.vue'
import CatalogoViewToggle from './CatalogoViewToggle.vue'

const CATALOGO_COLS_KEY = 'wanter_catalogo_cols'

function leerColumnasIniciales() {
  if (typeof localStorage === 'undefined') return 1
  const saved = Number(localStorage.getItem(CATALOGO_COLS_KEY))
  return [1, 2, 3, 4].includes(saved) ? saved : 1
}

const router = useRouter()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const {
  catalogo,
  cargando,
  metricasCatalogo,
  iniciarEscuchaCatalogo,
  detenerEscucha,
  agregarProducto,
  actualizarProducto,
  eliminarProducto
} = useCatalogo()

const modalAbierto = ref(false)
const productoSeleccionado = ref(null)
const busqueda = ref('')
const categoriaFiltro = ref('Todos')
const columnas = ref(leerColumnasIniciales())

watch(columnas, (val) => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(CATALOGO_COLS_KEY, String(val))
  }
})

const gridClass = computed(() => {
  switch (columnas.value) {
    case 4:
      return 'grid-cols-4 gap-1.5 sm:gap-3'
    case 3:
      return 'grid-cols-3 gap-2 sm:gap-3.5'
    case 2:
      return 'grid-cols-2 gap-2.5 sm:gap-4'
    default:
      return 'grid-cols-1 gap-4 sm:gap-5'
  }
})

onMounted(() => {
  iniciarEscuchaCatalogo()
})

onUnmounted(() => {
  detenerEscucha()
})

const abrirModalCrear = () => {
  productoSeleccionado.value = null
  modalAbierto.value = true
}

const abrirModalEditar = (producto) => {
  productoSeleccionado.value = producto
  modalAbierto.value = true
}

const cerrarModal = () => {
  modalAbierto.value = false
  productoSeleccionado.value = null
}

const handleGuardar = async (datos) => {
  try {
    if (productoSeleccionado.value) {
      await actualizarProducto(productoSeleccionado.value.id, datos)
    } else {
      await agregarProducto(datos)
    }
    cerrarModal()
  } catch (err) {
    alert('No se pudo guardar el producto en el servidor: ' + (err.message || 'Error de conexión o permisos'))
  }
}

const handleEliminar = async (id) => {
  if (confirm('¿Estás segura de eliminar este producto del catálogo?')) {
    try {
      await eliminarProducto(id)
    } catch (err) {
      alert('No se pudo eliminar el producto del servidor: ' + (err.message || 'Error de conexión o permisos'))
    }
  }
}

const handleVerCalculo = (item) => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (!item?.calculo_chat) return
  guardarChatCatalogoLocal(item.id, item.calculo_chat)
  router.push({ name: 'dashboard-calculadora', query: { productoId: item.id } })
}

const handleDuplicarCalculo = (item) => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (!item?.calculo_chat) return
  guardarChatCatalogoLocal(item.id, item.calculo_chat)
  router.push({ name: 'dashboard-calculadora', query: { duplicarProductoId: item.id } })
}

const handleAbrirChatDesdeModal = (item) => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  cerrarModal()
  if (item?.id) {
    if (item.calculo_chat) {
      guardarChatCatalogoLocal(item.id, item.calculo_chat)
      router.push({ name: 'dashboard-calculadora', query: { productoId: item.id } })
    } else {
      router.push({ name: 'dashboard-calculadora', query: { recalcularProductoId: item.id } })
    }
    return
  }
  router.push({ name: 'dashboard-calculadora', query: { nuevo: '1' } })
}

const productosFiltrados = computed(() => {
  return (catalogo.value || []).filter(p => {
    const matchCat = categoriaFiltro.value === 'Todos' || p.categoria === categoriaFiltro.value
    const matchBusq = (p.titulo || '').toLowerCase().includes(busqueda.value.toLowerCase())
    return matchCat && matchBusq
  })
})

const categorias = computed(() => {
  const set = new Set((catalogo.value || []).map(p => p.categoria).filter(Boolean))
  return ['Todos', ...Array.from(set)]
})
</script>

<template>
  <div class="space-y-3 sm:space-y-5">
    <!-- Header compacto en una sola fila -->
    <div class="flex items-center justify-between gap-3 bg-white px-4 py-3 sm:px-5 sm:py-4 rounded-2xl border border-brand-border shadow-xs">
      <div class="min-w-0">
        <h1 class="text-base sm:text-xl font-bold font-serif-title text-brand-ink truncate">
          Catálogo de Productos
        </h1>
        <p class="hidden sm:block text-xs text-gray-500 mt-0.5 truncate">
          Administra tus productos terminados, precios de venta y margen comercial
        </p>
      </div>

      <button
        type="button"
        aria-label="Agregar Producto"
        @click="abrirModalCrear"
        class="px-3.5 py-2 sm:px-4 sm:py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 shrink-0 cursor-pointer"
      >
        <i class="bi bi-plus-lg"></i>
        <span class="sm:hidden">Nuevo</span>
        <span class="hidden sm:inline">Agregar Producto</span>
      </button>
    </div>

    <!-- 1. KPIs Horizontales -->
    <CatalogoStats :metricas="metricasCatalogo" />

    <!-- 2. Filtros y Búsqueda compactos -->
    <div class="bg-white p-3 sm:p-4 rounded-2xl border border-brand-border shadow-xs flex flex-col md:flex-row justify-between items-stretch md:items-center gap-2.5 sm:gap-4">
      <!-- Búsqueda -->
      <div class="w-full md:w-72 relative">
        <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
          <i class="bi bi-search text-xs"></i>
        </span>
        <input
          v-model="busqueda"
          type="text"
          placeholder="Buscar producto por nombre..."
          class="w-full pl-9 pr-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
        />
      </div>

      <!-- Filtros por Categoría + Selector de vista -->
      <div class="flex items-center justify-between gap-2 w-full md:w-auto">
        <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0 flex-1">
          <button
            v-for="cat in categorias"
            :key="cat"
            type="button"
            @click="categoriaFiltro = cat"
            class="px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold transition shrink-0 cursor-pointer"
            :class="categoriaFiltro === cat ? 'bg-brand-primary text-white shadow-xs' : 'bg-brand-surface text-gray-600 hover:bg-brand-surface-alt'"
          >
            {{ cat }}
          </button>
        </div>

        <CatalogoViewToggle v-model="columnas" />
      </div>
    </div>

    <!-- 3. Lista / Grilla de Productos -->
    <div v-if="cargando" class="text-center py-12 text-gray-400 text-xs font-semibold">
      <i class="bi bi-arrow-repeat animate-spin text-2xl block mb-2 text-brand-primary"></i>
      Cargando catálogo...
    </div>

    <div v-else-if="productosFiltrados.length === 0" class="text-center py-10 px-4 bg-white rounded-2xl border border-dashed border-brand-border space-y-2.5">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-2xl">
        <i class="bi bi-bag-plus"></i>
      </div>
      <h3 class="font-bold text-sm text-brand-ink">No hay productos en el catálogo</h3>
      <p class="text-xs text-gray-500 max-w-sm mx-auto">
        Registra tu primer producto para comenzar a vender en tu vitrina web y calcular la rentabilidad de tu stock.
      </p>
      <button
        @click="abrirModalCrear"
        class="mt-2 px-5 py-2 bg-brand-primary text-white text-xs font-bold rounded-xl shadow-xs hover:bg-brand-primary-hover transition inline-flex items-center gap-1.5"
      >
        <i class="bi bi-plus-lg"></i>
        <span>Agregar Producto Ahora</span>
      </button>
    </div>

    <div v-else class="grid" :class="gridClass">
      <CatalogoCard
        v-for="(item, index) in productosFiltrados"
        :key="item.id"
        :item="item"
        :index="index"
        :columnas="columnas"
        @editar="abrirModalEditar"
        @eliminar="handleEliminar"
        @ver-calculo="handleVerCalculo"
        @duplicar-calculo="handleDuplicarCalculo"
      />
    </div>

    <!-- 4. Modal de Creación / Edición -->
    <CatalogoModal
      :mostrar="modalAbierto"
      :productoEditar="productoSeleccionado"
      :cargando="cargando"
      @cerrar="cerrarModal"
      @guardar="handleGuardar"
      @abrir-chat="handleAbrirChatDesdeModal"
    />
  </div>
</template>
