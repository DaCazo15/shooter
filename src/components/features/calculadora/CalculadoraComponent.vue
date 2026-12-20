<script setup>
import { onMounted, ref, computed } from 'vue'
import { useCalculadora } from '../../../composables/useCalculadora'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useAuthStore } from '../../../stores/authStore'
import { useToast } from '../../../composables/useToast'
import { getNichePreset } from '../../../data/niches'
import { generarTextoCotizacionCalculadora, abrirWhatsAppTexto } from '../../../utils/comprobantePedido'
import CalculadoraKPIs from './CalculadoraKPIs.vue'
import CalculadoraConfig from './CalculadoraConfig.vue'
import CalculadoraItemsTable from './CalculadoraItemsTable.vue'
import CalculadoraExtraCosts from './CalculadoraExtraCosts.vue'
import CalculadoraResumenStep from './CalculadoraResumenStep.vue'
import CalculadoraCatalogoModal from './CalculadoraCatalogoModal.vue'

const {
  nombreProyecto,
  pasoActual,
  tieneBorradorGuardado,
  cantidadProduccion,
  margenGanancia,
  horasTrabajo,
  precioHora,
  costoEmpaqueEnvio,
  items,
  guardando,
  inversionTotalCompras,
  costoMaterialesUnitario,
  costoManoObraUnitario,
  costoIndirectoUnitario,
  costoTotalUnitario,
  pvpSugeridoUnitario,
  gananciaNetaUnitaria,
  gananciaTotalLote,
  facturacionTotalLote,
  setMargen,
  aplicarPresetRubro,
  reiniciarCalculadora,
  limpiarBorradorStorage,
  agregarItem,
  eliminarItem,
  calcularCostoUnitario,
  calcularSubtotalItem,
  calcularInversionItem,
  guardarCalculo,
  cargarHistorial
} = useCalculadora()

const { agregarProducto, cargando: catalogoCargando } = useCatalogo()
const authStore = useAuthStore()
const toast = useToast()

const guardadoExitoso = ref(false)
const catalogoExitoso = ref(false)
const modalCatalogoAbierto = ref(false)

const pasos = [
  { id: 0, titulo: 'Producto', icono: 'bi-tag-fill' },
  { id: 1, titulo: 'Insumos', icono: 'bi-puzzle-fill' },
  { id: 2, titulo: 'Extras', icono: 'bi-clock-history' },
  { id: 3, titulo: 'Resumen', icono: 'bi-check2-circle' }
]

onMounted(() => {
  if (
    !tieneBorradorGuardado.value &&
    authStore.user?.businessNiche &&
    !nombreProyecto.value &&
    items.value.length === 1 &&
    items.value[0]?.nombre === 'Cinta satinada'
  ) {
    aplicarPresetRubro(authStore.user.businessNiche)
  }
  cargarHistorial()
})

const enviarCotizacionWhatsApp = () => {
  const msg = generarTextoCotizacionCalculadora({
    nombreProyecto: nombreProyecto.value || 'Pieza personalizada',
    cantidadProduccion: cantidadProduccion.value,
    pvpSugeridoUnitario: pvpSugeridoUnitario.value,
    facturacionTotalLote: facturacionTotalLote.value,
    nombreMarca: authStore.user?.businessName || 'Wanter',
    symbol: authStore.user?.currencySymbol || '$'
  })
  abrirWhatsAppTexto('', msg)
}

const submitCalculo = async () => {
  const ok = await guardarCalculo()
  if (ok) {
    limpiarBorradorStorage()
    guardadoExitoso.value = true
    setTimeout(() => {
      guardadoExitoso.value = false
    }, 3500)
  }
}

const datosParaCatalogo = computed(() => {
  const niche = getNichePreset(authStore.user?.businessNiche)
  return {
    titulo: nombreProyecto.value || niche?.calculadora?.nombreProyecto || 'Producto Especial',
    categoria: niche?.categoriaCatalogo || 'Hogar & Decoración',
    precio: pvpSugeridoUnitario.value,
    costo: costoTotalUnitario.value,
    stock: cantidadProduccion.value || 1,
    descripcion: `Producto elaborado con control de costos (${cantidadProduccion.value} unidades). Costo unitario: $${costoTotalUnitario.value.toFixed(2)}.`
  }
})

const handlePublicarEnCatalogo = async (productoData) => {
  try {
    await agregarProducto(productoData)
    limpiarBorradorStorage()
    modalCatalogoAbierto.value = false
    catalogoExitoso.value = true
    setTimeout(() => {
      catalogoExitoso.value = false
    }, 4000)
  } catch (err) {
    toast.error('Error al publicar el producto en el catálogo: ' + (err.message || 'Error desconocido'))
  }
}

const irPaso = (idx) => {
  if (idx >= 0 && idx < pasos.length) {
    pasoActual.value = idx
  }
}

const handleReiniciar = () => {
  reiniciarCalculadora(authStore.user?.businessNiche || '')
  toast.info('Borrador reiniciado para un nuevo cálculo')
}
</script>

<template>
  <div class="space-y-3.5 sm:space-y-5 max-w-4xl mx-auto">
    <!-- Header compacto en una sola fila -->
    <div class="flex items-center justify-between gap-3 bg-white px-4 py-3 sm:px-5 sm:py-4 rounded-2xl border border-brand-border shadow-xs">
      <div class="min-w-0">
        <h1 class="text-lg sm:text-xl font-bold font-serif-title text-brand-ink truncate">
          Calculadora de Costos
        </h1>
        <p class="text-[11px] text-gray-500 truncate">
          Tus datos se guardan automáticamente mientras avanzas
        </p>
      </div>

      <button
        type="button"
        @click="handleReiniciar"
        class="px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-200 text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
        title="Limpiar borrador e iniciar cálculo nuevo"
      >
        <i class="bi bi-arrow-counterclockwise"></i>
        <span>Nuevo</span>
      </button>
    </div>

    <!-- 1. KPIs Horizontales siempre visibles arriba -->
    <CalculadoraKPIs
      :costoTotalUnitario="costoTotalUnitario"
      :costoMaterialesUnitario="costoMaterialesUnitario"
      :costoManoObraUnitario="costoManoObraUnitario"
      :pvpSugeridoUnitario="pvpSugeridoUnitario"
      :margenGanancia="margenGanancia"
      :gananciaNetaUnitaria="gananciaNetaUnitaria"
      :gananciaTotalLote="gananciaTotalLote"
      :facturacionTotalLote="facturacionTotalLote"
      :inversionTotalCompras="inversionTotalCompras"
      :cantidadProduccion="cantidadProduccion"
    />

    <!-- Navegador por pasos / facetas (clickable en cualquier momento) -->
    <div
      role="tablist"
      aria-label="Pasos de la calculadora"
      class="grid grid-cols-4 gap-1.5 bg-white p-1.5 rounded-2xl border border-brand-border shadow-xs"
    >
      <button
        v-for="paso in pasos"
        :key="paso.id"
        type="button"
        role="tab"
        :data-testid="`calc-step-tab-${paso.id}`"
        :aria-selected="pasoActual === paso.id"
        :aria-label="paso.titulo"
        :title="paso.titulo"
        @click="irPaso(paso.id)"
        class="py-2 px-1.5 sm:px-3 rounded-xl text-sm sm:text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer truncate"
        :class="pasoActual === paso.id
          ? 'bg-brand-primary text-white shadow-xs'
          : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i :class="['bi', paso.icono]"></i>
        <span class="hidden sm:inline truncate">{{ paso.titulo }}</span>
      </button>
    </div>

    <!-- Mensajes de Notificación -->
    <div v-if="guardadoExitoso" class="p-3.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
      <i class="bi bi-check-circle-fill text-emerald-600"></i>
      ¡Presupuesto guardado exitosamente en tu historial!
    </div>

    <div v-if="catalogoExitoso" class="p-3.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm">
      <i class="bi bi-stars text-base"></i>
      ¡Producto publicado en tu Catálogo con su precio y costo listos!
    </div>

    <!-- Contenido del Paso Activo (sin empujar todo hacia abajo) -->
    <CalculadoraConfig
      v-if="pasoActual === 0"
      v-model:nombreProyecto="nombreProyecto"
      v-model:cantidadProduccion="cantidadProduccion"
      v-model:margenGanancia="margenGanancia"
      @set-margen="setMargen"
    />

    <CalculadoraItemsTable
      v-else-if="pasoActual === 1"
      :items="items"
      :cantidadProduccion="cantidadProduccion"
      :calcularCostoUnitario="calcularCostoUnitario"
      :calcularSubtotalItem="calcularSubtotalItem"
      :calcularInversionItem="calcularInversionItem"
      @agregar-item="agregarItem"
      @eliminar-item="eliminarItem"
    />

    <CalculadoraExtraCosts
      v-else-if="pasoActual === 2"
      v-model:horasTrabajo="horasTrabajo"
      v-model:precioHora="precioHora"
      v-model:costoEmpaqueEnvio="costoEmpaqueEnvio"
      :costoManoObraUnitario="costoManoObraUnitario"
      :cantidadProduccion="cantidadProduccion"
    />

    <CalculadoraResumenStep
      v-else
      :nombreProyecto="nombreProyecto"
      :cantidadProduccion="cantidadProduccion"
      :margenGanancia="margenGanancia"
      :symbol="authStore.user?.currencySymbol || '$'"
      :inversionTotalCompras="inversionTotalCompras"
      :costoMaterialesUnitario="costoMaterialesUnitario"
      :costoManoObraUnitario="costoManoObraUnitario"
      :costoIndirectoUnitario="costoIndirectoUnitario"
      :costoTotalUnitario="costoTotalUnitario"
      :pvpSugeridoUnitario="pvpSugeridoUnitario"
      :gananciaNetaUnitaria="gananciaNetaUnitaria"
      :gananciaTotalLote="gananciaTotalLote"
      :facturacionTotalLote="facturacionTotalLote"
      :itemsCount="items.length"
      :guardando="guardando"
      @cotizar-whatsapp="enviarCotizacionWhatsApp"
      @guardar-presupuesto="submitCalculo"
      @publicar-catalogo="modalCatalogoAbierto = true"
      @nuevo-calculo="handleReiniciar"
    />

    <!-- Navegación inferior entre pasos -->
    <div class="flex items-center justify-between gap-3 pt-1">
      <button
        type="button"
        data-testid="calc-prev-btn"
        :disabled="pasoActual === 0"
        @click="irPaso(pasoActual - 1)"
        class="px-4 py-2.5 rounded-xl bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <i class="bi bi-arrow-left"></i>
        <span>Anterior</span>
      </button>

      <span class="text-[11px] font-bold text-gray-400">
        Paso {{ pasoActual + 1 }} de {{ pasos.length }}
      </span>

      <button
        v-if="pasoActual < pasos.length - 1"
        type="button"
        data-testid="calc-next-btn"
        @click="irPaso(pasoActual + 1)"
        class="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer"
      >
        <span>Siguiente</span>
        <i class="bi bi-arrow-right"></i>
      </button>
      <button
        v-else
        type="button"
        @click="modalCatalogoAbierto = true"
        class="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer"
      >
        <i class="bi bi-bag-plus-fill"></i>
        <span>Publicar</span>
      </button>
    </div>

    <!-- Modal de Publicación al Catálogo -->
    <CalculadoraCatalogoModal
      :mostrar="modalCatalogoAbierto"
      :cargando="catalogoCargando"
      :datosCalculo="datosParaCatalogo"
      @cerrar="modalCatalogoAbierto = false"
      @guardar-en-catalogo="handlePublicarEnCatalogo"
    />
  </div>
</template>
