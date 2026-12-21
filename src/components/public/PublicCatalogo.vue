<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useCatalogo, normalizarVariantes } from '../../composables/useCatalogo'
import { useWhatsApp } from '../../composables/useWhatsApp'
import { useCmdStore } from '../../stores/cmdStore'
import { useCartStore } from '../../stores/cartStore'
import gsap from 'gsap'

const props = defineProps({
  bloque: {
    type: Object,
    default: null
  },
  uid: {
    type: String,
    default: ''
  }
})

const { catalogo, iniciarEscuchaCatalogo, detenerEscucha } = useCatalogo(props.uid, { publico: true })
const { contactarWhatsApp } = useWhatsApp()
const cmdStore = useCmdStore()
const cartStore = useCartStore()

const busqueda = ref('')
const categoriaSeleccionada = ref('Todos')
const variantePorProducto = ref({})

const variantesDe = (prod) => normalizarVariantes(prod?.variantes)

const varianteActivaDe = (prod) => {
  const lista = variantesDe(prod)
  if (lista.length === 0) return ''
  return variantePorProducto.value[prod.id] || lista[0]
}

const seleccionarVariante = (prodId, variante) => {
  variantePorProducto.value[prodId] = variante
}

const stockDisponible = (prod) => {
  if (prod?.stock === undefined || prod?.stock === null || prod?.stock === '') return null
  const num = Number(prod.stock)
  return Number.isFinite(num) ? Math.max(0, Math.floor(num)) : null
}

const puedeAgregarMas = (prod) => {
  const stock = stockDisponible(prod)
  if (stock === null) return true
  if (stock <= 0) return false
  return cartStore.totalCantidadProducto(prod.id) < stock
}

const listaProductos = computed(() => {
  const lista = catalogo.value || []
  return lista.filter(p => {
    const matchCat = categoriaSeleccionada.value === 'Todos' || p.categoria === categoriaSeleccionada.value
    const q = busqueda.value.toLowerCase()
    const matchBusqueda =
      (p.titulo || '').toLowerCase().includes(q) ||
      (p.subcategoria || '').toLowerCase().includes(q)
    return matchCat && matchBusqueda
  })
})

const categorias = computed(() => {
  const lista = catalogo.value || []
  const set = new Set(lista.map(p => p.categoria).filter(Boolean))
  return ['Todos', ...Array.from(set)]
})

watch(() => props.uid, (nuevoUid) => {
  if (nuevoUid) {
    iniciarEscuchaCatalogo(nuevoUid)
  }
})

onMounted(() => {
  iniciarEscuchaCatalogo(props.uid)
  nextTick(() => {
    gsap.from('.gsap-card', {
      duration: 0.7,
      y: 30,
      opacity: 0,
      stagger: 0.12,
      delay: 0.3,
      ease: 'power2.out'
    })
  })
})

onUnmounted(() => {
  detenerEscucha()
})

const refrescarCatalogo = () => {
  iniciarEscuchaCatalogo(props.uid)
}

defineExpose({ detenerEscucha, refrescarCatalogo })
</script>

<template>
  <section v-if="bloque && bloque.activo" id="catalogo" class="max-w-6xl mx-auto px-4 sm:px-6 py-16 w-full">
    <div class="text-center max-w-2xl mx-auto mb-10 space-y-2">
      <h2 class="text-2xl sm:text-3xl font-serif-title font-bold text-store-ink">
        {{ bloque.contenido.titulo || 'Catálogo de Productos' }}
      </h2>
      <p class="text-xs text-gray-500">
        {{
          cmdStore.tipoSitio === 'ecommerce'
            ? 'Agrega tus productos al carrito y finaliza tu compra directo por WhatsApp.'
            : 'Selecciona el producto que deseas y contáctanos directamente por WhatsApp para concretar tu pedido.'
        }}
      </p>
    </div>

    <!-- Barra de Búsqueda y Filtros -->
    <div class="mb-8 space-y-4">
      <div v-if="bloque.contenido.mostrarBuscador" class="max-w-md mx-auto relative">
        <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
          <i class="bi bi-search"></i>
        </span>
        <input
          v-model="busqueda"
          type="text"
          placeholder="Buscar por nombre de producto..."
          class="w-full pl-10 pr-4 py-2.5 bg-store-surface border border-store-border rounded-full text-xs text-store-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-store-primary"
        />
      </div>

      <div v-if="bloque.contenido.mostrarFiltros && categorias.length > 1" class="flex flex-wrap justify-center gap-2">
        <button
          v-for="cat in categorias"
          :key="cat"
          @click="categoriaSeleccionada = cat"
          class="px-4 py-1.5 rounded-full text-xs font-semibold transition"
          :class="categoriaSeleccionada === cat ? 'bg-store-primary text-white shadow-sm' : 'bg-store-surface text-gray-600 border border-store-border hover:bg-store-surface-alt'"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- Estado Vacío -->
    <div v-if="listaProductos.length === 0" class="text-center py-16 bg-store-surface rounded-3xl border border-dashed border-store-border p-8 space-y-3">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-store-surface-alt text-store-primary flex items-center justify-center text-2xl">
        <i class="bi bi-bag"></i>
      </div>
      <h3 class="font-bold text-sm text-store-ink">Próximamente nuevas creaciones</h3>
      <p class="text-xs text-gray-500 max-w-sm mx-auto">
        Estamos preparando piezas exclusivas para nuestro catálogo. Puedes consultarnos vía WhatsApp para pedidos bajo encargo.
      </p>
      <button
        @click="contactarWhatsApp()"
        class="mt-2 px-5 py-2 bg-store-primary text-white text-xs font-bold rounded-xl shadow-xs hover:bg-store-primary-hover transition inline-flex items-center gap-1.5"
      >
        <i class="bi bi-whatsapp"></i>
        <span>Consultar por WhatsApp</span>
      </button>
    </div>

    <!-- Grilla de Productos -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="prod in listaProductos"
        :key="prod.id"
        class="gsap-card bg-store-surface rounded-2xl border border-store-border shadow-xs overflow-hidden hover:shadow-md transition duration-200 flex flex-col group"
      >
        <div class="h-48 overflow-hidden relative bg-gray-100">
          <img
            v-if="prod.imagen"
            :src="prod.imagen"
            :alt="prod.titulo"
            class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
          <div v-else class="w-full h-full bg-store-bg flex flex-col items-center justify-center text-gray-400">
            <i class="bi bi-image text-3xl text-gray-300"></i>
            <span class="text-[11px] mt-1">Wanter Atelier</span>
          </div>
          <span class="absolute top-2.5 right-2.5 px-2.5 py-1 bg-white/90 backdrop-blur-sm text-[10px] font-bold text-store-primary rounded-full shadow-xs max-w-[65%] truncate">
            {{ prod.categoria || 'Colección' }}<template v-if="prod.subcategoria"> · {{ prod.subcategoria }}</template>
          </span>
          <span
            v-if="stockDisponible(prod) === 0"
            class="absolute top-2.5 left-2.5 px-2.5 py-1 bg-rose-600 text-white text-[10px] font-bold rounded-full shadow-xs"
          >
            Agotado
          </span>
        </div>

        <div class="p-4 flex-1 flex flex-col justify-between">
          <div class="space-y-2">
            <div>
              <h3 class="font-bold text-sm text-store-ink group-hover:text-store-primary transition">
                {{ prod.titulo }}
              </h3>
              <p class="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                {{ prod.descripcion }}
              </p>
            </div>

            <div v-if="variantesDe(prod).length > 0" class="flex flex-wrap gap-1 pt-0.5">
              <button
                v-for="v in variantesDe(prod)"
                :key="v"
                type="button"
                @click="seleccionarVariante(prod.id, v)"
                class="px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer"
                :class="varianteActivaDe(prod) === v
                  ? 'bg-store-primary text-white border-store-primary'
                  : 'bg-store-bg text-gray-600 border-store-border hover:border-store-primary'"
              >
                {{ v }}
              </button>
            </div>

            <p v-if="stockDisponible(prod) !== null && stockDisponible(prod) > 0" class="text-[10px] text-gray-400 font-semibold">
              Disponibles: {{ stockDisponible(prod) }}
            </p>
          </div>

          <div class="pt-4 border-t border-store-bg mt-4 flex items-center justify-between gap-2">
            <span class="text-lg font-black text-store-ink">
              ${{ Number(prod.precio || 0).toFixed(2) }}
            </span>

            <div v-if="cmdStore.tipoSitio === 'ecommerce'" class="flex items-center gap-1.5">
              <div v-if="cartStore.cantidadDe(prod.id, varianteActivaDe(prod)) > 0" class="flex items-center gap-1">
                <button
                  type="button"
                  @click="cartStore.actualizarCantidad(
                    varianteActivaDe(prod) ? `${prod.id}::${varianteActivaDe(prod)}` : prod.id,
                    cartStore.cantidadDe(prod.id, varianteActivaDe(prod)) - 1
                  )"
                  aria-label="Restar del carrito"
                  class="w-7 h-7 rounded-lg border border-store-border text-xs font-bold text-store-ink hover:bg-store-bg cursor-pointer"
                >
                  -
                </button>
                <span class="text-xs font-bold text-store-ink min-w-5 text-center">
                  {{ cartStore.cantidadDe(prod.id, varianteActivaDe(prod)) }}
                </span>
                <button
                  type="button"
                  :disabled="!puedeAgregarMas(prod)"
                  @click="cartStore.agregarProducto(prod, 1, varianteActivaDe(prod))"
                  aria-label="Sumar al carrito"
                  class="w-7 h-7 rounded-lg border border-store-border text-xs font-bold text-store-ink hover:bg-store-bg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  +
                </button>
                <button
                  type="button"
                  @click="cartStore.abrirDrawer()"
                  title="Ver carrito"
                  class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-sm cursor-pointer"
                >
                  <i class="bi bi-bag-check"></i>
                </button>
              </div>
              <button
                v-else
                type="button"
                data-testid="add-to-cart-btn"
                :disabled="!puedeAgregarMas(prod)"
                @click="cartStore.agregarProducto(prod, 1, varianteActivaDe(prod))"
                class="px-3.5 py-1.5 bg-store-primary hover:bg-store-primary-hover text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <i class="bi bi-cart-plus"></i>
                <span>{{ stockDisponible(prod) === 0 ? 'Agotado' : (puedeAgregarMas(prod) ? 'Agregar' : 'Máx. stock') }}</span>
              </button>
            </div>

            <button
              v-else
              type="button"
              @click="contactarWhatsApp(prod)"
              class="px-3.5 py-1.5 bg-store-primary hover:bg-store-primary-hover text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <i class="bi bi-bag-plus"></i> Pedir
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
