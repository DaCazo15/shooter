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
import CalculadoraCatalogoModal from './CalculadoraCatalogoModal.vue'

const {
  nombreProyecto,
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
  costoTotalUnitario,
  pvpSugeridoUnitario,
  gananciaNetaUnitaria,
  gananciaTotalLote,
  facturacionTotalLote,
  setMargen,
  aplicarPresetRubro,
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

const guardadoExitoso = ref(false)
const catalogoExitoso = ref(false)
const modalCatalogoAbierto = ref(false)

onMounted(() => {
  if (
    authStore.user?.businessNiche &&
    !nombreProyecto.value &&
    items.value.length === 1 &&
    items.value[0]?.nombre === 'Cinta satinada'
  ) {
    aplicarPresetRubro(authStore.user.businessNiche)
  }
  cargarHistorial()
})

const submitCalculo = async () => {
  const ok = await guardarCalculo()
  if (ok) {
    guardadoExitoso.value = true
    setTimeout(() => {
      guardadoExitoso.value = false
    }, 3000)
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
    modalCatalogoAbierto.value = false
    catalogoExitoso.value = true
    setTimeout(() => {
      catalogoExitoso.value = false
    }, 4000)
  } catch (err) {
    toast.error('Error al publicar el producto en el catálogo: ' + (err.message || 'Error desconocido'))
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header Principal con Acciones Rápidas -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-brand-border shadow-xs">
      <div>
        <h1 class="text-2xl font-bold font-serif-title text-brand-ink">Calculadora de Costos & Precios de Venta</h1>
        <p class="text-xs text-gray-500 mt-1">Calcula insumos por rollo o fijos, mano de obra y fija tu precio de venta con ganancia real garantizada</p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- Botón Enviar Cotización por WhatsApp -->
        <button
          type="button"
          @click="enviarCotizacionWhatsApp"
          class="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs rounded-xl transition flex items-center gap-2 cursor-pointer"
        >
          <i class="bi bi-whatsapp"></i>
          <span>Cotizar WhatsApp</span>
        </button>

        <!-- Botón Guardar Presupuesto -->
        <button
          @click="submitCalculo"
          :disabled="guardando"
          class="px-4 py-2.5 bg-brand-surface hover:bg-brand-surface-alt text-brand-primary border border-brand-border font-bold text-xs rounded-xl transition flex items-center gap-2"
        >
          <i v-if="guardando" class="bi bi-arrow-repeat animate-spin"></i>
          <i v-else class="bi bi-save2"></i>
          <span>{{ guardando ? 'Guardando...' : 'Guardar Presupuesto' }}</span>
        </button>

        <!-- Botón Convertir en Catálogo -->
        <button
          @click="modalCatalogoAbierto = true"
          class="px-5 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
        >
          <i class="bi bi-bag-plus-fill"></i>
          <span>Convertir a Producto de Catálogo ✨</span>
        </button>
      </div>
    </div>

    <!-- Mensajes de Notificación -->
    <div v-if="guardadoExitoso" class="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
      <i class="bi bi-check-circle-fill text-emerald-600"></i>
      ¡Presupuesto guardado exitosamente en tu historial!
    </div>

    <div v-if="catalogoExitoso" class="p-4 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md animate-in fade-in">
      <i class="bi bi-stars text-lg"></i>
      ¡Excelente! Este producto ya fue publicado en tu Catálogo con su precio y costo listos para tus clientes.
    </div>

    <!-- 1. KPIs Financieros / Resumen Inversión y Ganancias -->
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

    <!-- 2. Configuración General (Producto, Lote y Margen con Botones Rápidos) -->
    <CalculadoraConfig
      v-model:nombreProyecto="nombreProyecto"
      v-model:cantidadProduccion="cantidadProduccion"
      v-model:margenGanancia="margenGanancia"
      @set-margen="setMargen"
    />

    <!-- 3. Insumos y Materiales (Con soporte para paquetes y gastos directos) -->
    <CalculadoraItemsTable
      :items="items"
      :cantidadProduccion="cantidadProduccion"
      :calcularCostoUnitario="calcularCostoUnitario"
      :calcularSubtotalItem="calcularSubtotalItem"
      :calcularInversionItem="calcularInversionItem"
      @agregar-item="agregarItem"
      @eliminar-item="eliminarItem"
    />

    <!-- 4. Mano de Obra y Costos Indirectos -->
    <CalculadoraExtraCosts
      v-model:horasTrabajo="horasTrabajo"
      v-model:precioHora="precioHora"
      v-model:costoEmpaqueEnvio="costoEmpaqueEnvio"
      :costoManoObraUnitario="costoManoObraUnitario"
      :cantidadProduccion="cantidadProduccion"
    />

    <!-- 5. Modal de Publicación al Catálogo -->
    <CalculadoraCatalogoModal
      :mostrar="modalCatalogoAbierto"
      :cargando="catalogoCargando"
      :datosCalculo="datosParaCatalogo"
      @cerrar="modalCatalogoAbierto = false"
      @guardar-en-catalogo="handlePublicarEnCatalogo"
    />
  </div>
</template>
