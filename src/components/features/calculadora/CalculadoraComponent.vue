<script setup>
import { onMounted, onUnmounted, ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { useCatalogo, obtenerChatCatalogoLocal } from '../../../composables/useCatalogo'
import { useClientes } from '../../../composables/useClientes'
import { useInventario } from '../../../composables/useInventario'
import { usePedidos } from '../../../composables/usePedidos'
import { useCalculadoraChats, isCalcChatFullscreen } from '../../../composables/useCalculadoraChats'
import { getNichePreset } from '../../../data/niches'
import CalculadoraKPIs from './CalculadoraKPIs.vue'
import CalculadoraChatFeed from './CalculadoraChatFeed.vue'
import CalculadoraChatRoom from './CalculadoraChatRoom.vue'
import CalculadoraCatalogoModal from './CalculadoraCatalogoModal.vue'
import CalculadoraWhatsAppModal from './CalculadoraWhatsAppModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { isOnline } = useOfflineSync()
const toast = useToast()

const { catalogo, iniciarEscuchaCatalogo, detenerEscucha: detenerEscuchaCatalogo, agregarProducto, actualizarProducto, cargando: catalogoCargando } = useCatalogo()
const { clientes, obtenerClientes } = useClientes()
const { materiales, obtenerMateriales } = useInventario()
const { crearPedido } = usePedidos()

const symbol = computed(() => authStore.user?.currencySymbol || '$')

const {
  chats,
  activeChat,
  externalCatalogChat,
  chatComputado,
  limiteAlcanzado,
  auditando,
  errorAuditoria,
  crearNuevoChat,
  abrirChat,
  cerrarChat,
  eliminarChat,
  duplicarChat,
  abrirChatDeProducto,
  iniciarChatParaProducto,
  exportarSnapshotParaCatalogo,
  liberarChatTrasPublicar,
  enviarRespuesta,
  editarTurno
} = useCalculadoraChats({ symbolRef: symbol, materialesRef: materiales })

const modalCatalogoAbierto = ref(false)
const modalWhatsAppAbierto = ref(false)
const creandoPedido = ref(false)
const catalogoExitoso = ref(false)

let detenerClientes = null
let detenerInventario = null

const resolverQueryCatalogo = () => {
  const productoId = route.query?.productoId
  const duplicarId = route.query?.duplicarProductoId
  const recalcularId = route.query?.recalcularProductoId
  const crearNuevo = route.query?.nuevo === '1'

  if (!productoId && !duplicarId && !recalcularId && !crearNuevo) return

  if (crearNuevo) {
    const res = crearNuevoChat()
    if (!res.ok) toast.warning(res.message)
    router.replace({ name: 'dashboard-calculadora' })
    return
  }

  const targetId = String(productoId || duplicarId || recalcularId)
  const itemCatalogo = catalogo.value.find((p) => String(p.id) === targetId)
  const chatLocal = obtenerChatCatalogoLocal(targetId)

  if (!itemCatalogo && !chatLocal && catalogoCargando.value) {
    return
  }

  const producto = itemCatalogo
    ? { ...itemCatalogo, calculo_chat: itemCatalogo.calculo_chat || chatLocal }
    : chatLocal
      ? { id: targetId, titulo: chatLocal.title || 'Producto', calculo_chat: chatLocal }
      : null

  if (!producto) {
    router.replace({ name: 'dashboard-calculadora' })
    return
  }

  if (recalcularId) {
    iniciarChatParaProducto(producto)
    router.replace({ name: 'dashboard-calculadora' })
    return
  }

  if (!producto.calculo_chat) {
    iniciarChatParaProducto(producto)
    router.replace({ name: 'dashboard-calculadora' })
    return
  }

  if (productoId) {
    abrirChatDeProducto(producto)
  } else if (duplicarId) {
    const res = duplicarChat(producto.calculo_chat, `${producto.titulo || producto.calculo_chat.title} (copia)`)
    if (!res.ok) {
      toast.warning(res.message)
    } else {
      toast.success('Cálculo duplicado como nuevo borrador')
    }
  }
  router.replace({ name: 'dashboard-calculadora' })
}

onMounted(() => {
  iniciarEscuchaCatalogo()
  detenerClientes = obtenerClientes()
  detenerInventario = obtenerMateriales()
  resolverQueryCatalogo()
})

watch([() => route.query, () => catalogo.value.length], resolverQueryCatalogo)

watch(isOnline, (online) => {
  if (!online) {
    modalCatalogoAbierto.value = false
    modalWhatsAppAbierto.value = false
  }
})

const salirHaciaPedidos = () => {
  cerrarChat()
  router.push({ name: 'dashboard-pedidos' })
}

onUnmounted(() => {
  isCalcChatFullscreen.value = false
  detenerEscuchaCatalogo()
  if (typeof detenerClientes === 'function') detenerClientes()
  if (typeof detenerInventario === 'function') detenerInventario()
})

const handleNuevoChat = () => {
  const res = crearNuevoChat()
  if (!res.ok) {
    toast.warning(res.message)
  }
}

const handleDuplicarChat = (chat) => {
  const res = duplicarChat(chat)
  if (!res.ok) {
    toast.warning(res.message)
  } else {
    toast.success('Cálculo duplicado como nuevo borrador')
  }
}

const handleEliminarChat = (chatId) => {
  eliminarChat(chatId)
  toast.info('Chat eliminado')
}

const datosParaCatalogo = computed(() => {
  const linked = externalCatalogChat.value?.linkedProduct
  const draft = chatComputado.value?.draft || {}
  const totals = chatComputado.value?.totals || {}
  const niche = getNichePreset(authStore.user?.businessNiche)
  const cant = draft.cantidadProduccion || 1
  const costo = Number(totals.costoTotalUnitario || 0)

  return {
    titulo: linked?.titulo || draft.nombreProyecto || niche?.calculadora?.nombreProyecto || 'Producto Especial',
    categoria: linked?.categoria || niche?.categoriaCatalogo || 'Hogar & Decoración',
    subcategoria: linked?.subcategoria || '',
    imagen: linked?.imagen || '',
    precio: Number(totals.pvpSugeridoUnitario || 0),
    costo,
    stock: linked?.stock || cant,
    destacado: linked?.destacado !== undefined ? linked.destacado : true,
    descripcion: linked?.descripcion || `Producto calculado con Wanter (${cant} uds). Costo unitario: ${symbol.value}${costo.toFixed(2)}.`
  }
})

const handlePublicarEnCatalogo = async (productoData) => {
  const snapshot = exportarSnapshotParaCatalogo()
  try {
    const linkedId = externalCatalogChat.value?.linkedProductId
    if (linkedId) {
      await actualizarProducto(linkedId, { ...productoData, calculo_chat: snapshot })
      externalCatalogChat.value.linkedProduct = {
        ...(externalCatalogChat.value.linkedProduct || {}),
        ...productoData,
        id: linkedId,
        calculo_chat: snapshot
      }
      externalCatalogChat.value.title = productoData.titulo
      toast.success('Precio y chat actualizados en el Catálogo')
    } else {
      const creado = await agregarProducto({ ...productoData, calculo_chat: snapshot })
      liberarChatTrasPublicar(activeChat.value?.id, creado)
      toast.success('Producto agregado al Catálogo con su chat vinculado')
    }
    modalCatalogoAbierto.value = false
    catalogoExitoso.value = true
    setTimeout(() => {
      catalogoExitoso.value = false
    }, 3500)
  } catch (err) {
    toast.error('Error al guardar en el catálogo: ' + (err.message || 'Error desconocido'))
  }
}

const datosCotizacionWhatsApp = computed(() => {
  const draft = chatComputado.value?.draft || {}
  const totals = chatComputado.value?.totals || {}
  return {
    nombreProyecto: draft.nombreProyecto || 'Pieza personalizada',
    cantidadProduccion: draft.cantidadProduccion || 1,
    pvpSugeridoUnitario: totals.pvpSugeridoUnitario || 0,
    facturacionTotalLote: totals.facturacionTotalLote || 0,
    nombreMarca: authStore.user?.businessName || 'Wanter',
    symbol: symbol.value
  }
})

const handleConvertirPedido = async (datosPedido) => {
  creandoPedido.value = true
  try {
    await crearPedido({
      ...datosPedido,
      abonoInicial: 0,
      estadoTaller: 'pendiente'
    })
    modalWhatsAppAbierto.value = false
    toast.success('Pedido creado en Taller desde tu cotización')
  } catch (err) {
    toast.error('No se pudo crear el pedido: ' + (err.message || 'Error desconocido'))
  } finally {
    creandoPedido.value = false
  }
}
</script>

<template>
  <div
    class="max-w-4xl mx-auto w-full"
    :class="activeChat && chatComputado ? 'flex-1 min-h-0 flex flex-col h-full overflow-hidden' : 'space-y-3.5'"
  >
    <div
      v-if="!isOnline"
      data-testid="calculadora-offline-lock-banner"
      class="mx-3 mt-3 p-3 bg-zinc-100 text-zinc-700 border border-zinc-300 rounded-2xl text-xs font-semibold flex flex-wrap items-center justify-between gap-2 shrink-0"
    >
      <div class="flex items-center gap-2 min-w-0">
        <i class="bi bi-wifi-off text-zinc-500 text-base shrink-0"></i>
        <span>
          Sin conexión a internet. La Calculadora quedó inhabilitada; si sales de aquí no podrás volver a entrar hasta reconectarte.
        </span>
      </div>
      <button
        type="button"
        @click="salirHaciaPedidos"
        class="px-3 py-1.5 rounded-xl bg-brand-ink text-white text-[11px] font-bold hover:opacity-90 transition shrink-0 cursor-pointer"
      >
        Ir a Pedidos
      </button>
    </div>

    <!-- Vista 1: Feed cronológico de chats JSON -->
    <div
      v-if="!activeChat || !chatComputado"
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-50 grayscale select-none' : ''"
    >
      <CalculadoraChatFeed
        :chats="chats"
        :symbol="symbol"
        :limiteAlcanzado="limiteAlcanzado"
        @nuevo-chat="handleNuevoChat"
        @abrir-chat="abrirChat"
        @duplicar-chat="handleDuplicarChat"
        @eliminar-chat="handleEliminarChat"
      />
    </div>

    <!-- Vista 2: Chat activo tipo WhatsApp (KPIs + barra fijos arriba -> mensajes scrolleables -> input fijo abajo) -->
    <div
      v-else
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-50 grayscale select-none' : ''"
      class="flex-1 min-h-0 flex flex-col h-full bg-brand-surface"
    >
      <div class="shrink-0 px-3 pt-safe-3 pb-2 space-y-2 bg-brand-surface">
        <CalculadoraKPIs
          :costoTotalUnitario="chatComputado.totals.costoTotalUnitario"
          :costoMaterialesUnitario="chatComputado.totals.costoMaterialesUnitario"
          :costoManoObraUnitario="chatComputado.totals.costoManoObraUnitario"
          :pvpSugeridoUnitario="chatComputado.totals.pvpSugeridoUnitario"
          :margenGanancia="chatComputado.draft.margenGanancia"
          :gananciaNetaUnitaria="chatComputado.totals.gananciaNetaUnitaria"
          :gananciaTotalLote="chatComputado.totals.gananciaTotalLote"
          :facturacionTotalLote="chatComputado.totals.facturacionTotalLote"
          :inversionTotalCompras="chatComputado.totals.inversionTotalCompras"
          :cantidadProduccion="chatComputado.draft.cantidadProduccion"
        />

        <div
          v-if="catalogoExitoso"
          class="p-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs"
        >
          <i class="bi bi-stars text-sm"></i>
          <span>Catálogo actualizado y chat vinculado correctamente.</span>
        </div>
      </div>

      <CalculadoraChatRoom
        :chat="activeChat"
        :chatComputado="chatComputado"
        :symbol="symbol"
        :auditando="auditando"
        :errorAuditoria="errorAuditoria"
        :esProductoCatalogo="Boolean(externalCatalogChat?.linkedProductId)"
        @volver="cerrarChat"
        @agregar-catalogo="modalCatalogoAbierto = true"
        @enviar-respuesta="enviarRespuesta"
        @editar-turno="editarTurno"
        @abrir-whatsapp="modalWhatsAppAbierto = true"
      />
    </div>

    <!-- Modal Publicar / Actualizar en Catálogo -->
    <CalculadoraCatalogoModal
      :mostrar="modalCatalogoAbierto"
      :cargando="catalogoCargando"
      :esActualizacion="Boolean(externalCatalogChat?.linkedProductId)"
      :datosCalculo="datosParaCatalogo"
      @cerrar="modalCatalogoAbierto = false"
      @guardar-en-catalogo="handlePublicarEnCatalogo"
    />

    <!-- Modal Cotización WhatsApp (+ autocompletado de clientes y Convertir en Pedido) -->
    <CalculadoraWhatsAppModal
      :mostrar="modalWhatsAppAbierto"
      :datosCotizacion="datosCotizacionWhatsApp"
      :clientes="clientes"
      :creandoPedido="creandoPedido"
      @cerrar="modalWhatsAppAbierto = false"
      @convertir-pedido="handleConvertirPedido"
    />
  </div>
</template>
