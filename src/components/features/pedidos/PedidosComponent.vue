<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePedidos, ESTADOS_TALLER } from '../../../composables/usePedidos'
import { useClientes } from '../../../composables/useClientes'
import { useCuentas } from '../../../composables/useCuentas'
import { useAuthStore } from '../../../stores/authStore'
import { useToast } from '../../../composables/useToast'
import {
  generarTextoComprobantePedido,
  abrirWhatsAppTexto,
  compartirODescargarComprobantePng
} from '../../../utils/comprobantePedido'
import PedidosKPIs from './PedidosKPIs.vue'
import PedidoCard from './PedidoCard.vue'
import PedidoModal from './PedidoModal.vue'
import PedidoAbonoModal from './PedidoAbonoModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const {
  pedidos,
  totalPorCobrar,
  totalCobradoPedidos,
  pedidosActivos,
  iniciarEscuchaPedidos,
  detenerEscucha,
  crearPedido,
  registrarAbono,
  cambiarEstadoTaller,
  confirmarPedidoWeb,
  eliminarPedido
} = usePedidos()

const { clientes, obtenerClientes } = useClientes()
const { cuentas, cargarCuentas, registrarMovimiento } = useCuentas()

const filtroEstado = ref('todos')
const modalPedidoAbierto = ref(false)
const modalAbonoAbierto = ref(false)
const pedidoParaAbonar = ref(null)
const clientePrefill = ref(null)
let unsubCuentas = null

onMounted(() => {
  iniciarEscuchaPedidos()
  obtenerClientes()
  unsubCuentas = cargarCuentas()
  if (route.query.nuevo === '1') {
    clientePrefill.value = {
      nombre: String(route.query.clienteNombre || ''),
      telefono: String(route.query.clienteTelefono || '')
    }
    modalPedidoAbierto.value = true
    router.replace({ name: 'dashboard-pedidos' })
  }
})

onUnmounted(() => {
  detenerEscucha()
  if (unsubCuentas) unsubCuentas()
})

const pedidosFiltrados = computed(() => {
  if (filtroEstado.value === 'todos') return pedidos.value
  return pedidos.value.filter(p => p.estadoTaller === filtroEstado.value)
})

const handleCrearPedido = async (datos) => {
  try {
    await crearPedido(datos, registrarMovimiento)
    modalPedidoAbierto.value = false
    clientePrefill.value = null
    toast.success('Pedido creado en taller')
  } catch (err) {
    toast.error(err.message || 'No se pudo crear el pedido')
  }
}

const abrirAbono = (pedido) => {
  pedidoParaAbonar.value = pedido
  modalAbonoAbierto.value = true
}

const handleGuardarAbono = async ({ pedidoId, monto, nota, cuentaId }) => {
  try {
    await registrarAbono(pedidoId, { monto, nota, cuentaId }, registrarMovimiento)
    modalAbonoAbierto.value = false
    toast.success('Abono registrado correctamente')
  } catch (err) {
    toast.error(err.message || 'No se pudo registrar el abono')
  }
}

const handleConfirmarWeb = async (pedidoId) => {
  try {
    await confirmarPedidoWeb(pedidoId)
    toast.success('Pedido web confirmado en taller')
  } catch (err) {
    toast.error(err.message || 'No se pudo confirmar el pedido')
  }
}

const enviarComprobanteWhatsApp = (pedido) => {
  const marca = authStore.user?.businessName || 'Wanter'
  const msg = generarTextoComprobantePedido(pedido, marca)
  abrirWhatsAppTexto(pedido.clienteTelefono, msg)
}

const descargarTarjetaPng = (pedido) => {
  const marca = authStore.user?.businessName || 'Wanter'
  compartirODescargarComprobantePng(pedido, marca)
}
</script>

<template>
  <div class="space-y-3 sm:space-y-5">
    <!-- Header compacto en una sola fila -->
    <div class="flex items-center justify-between gap-3 bg-white px-4 py-3 sm:px-5 sm:py-4 rounded-2xl border border-brand-border shadow-xs">
      <div class="min-w-0">
        <h1 class="text-base sm:text-xl font-bold font-serif-title text-brand-ink truncate">
          Pedidos, Abonos &amp; Comprobantes
        </h1>
        <p class="hidden sm:block text-xs text-gray-500 mt-0.5 truncate">
          Controla anticipos del 50%, saldos por cobrar, estado en taller y envía recibos por WhatsApp
        </p>
      </div>
      <button
        type="button"
        aria-label="Nuevo Pedido"
        @click="modalPedidoAbierto = true"
        class="px-3.5 py-2 sm:px-4 sm:py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 shrink-0 cursor-pointer"
      >
        <i class="bi bi-plus-lg"></i>
        <span class="sm:hidden">Nuevo</span>
        <span class="hidden sm:inline">Nuevo Pedido</span>
      </button>
    </div>

    <PedidosKPIs
      :total-por-cobrar="totalPorCobrar"
      :total-cobrado-pedidos="totalCobradoPedidos"
      :pedidos-activos="pedidosActivos"
    />

    <!-- Filtros por estado en una sola fila horizontal deslizable -->
    <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
      <button
        type="button"
        @click="filtroEstado = 'todos'"
        class="px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer shrink-0"
        :class="filtroEstado === 'todos' ? 'bg-brand-ink text-white' : 'bg-white border border-brand-border text-gray-600 hover:bg-brand-surface-alt'"
      >
        Todos ({{ pedidos.length }})
      </button>
      <button
        v-for="est in ESTADOS_TALLER"
        :key="est.id"
        type="button"
        @click="filtroEstado = est.id"
        class="px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer shrink-0"
        :class="filtroEstado === est.id ? 'bg-brand-ink text-white' : 'bg-white border border-brand-border text-gray-600 hover:bg-brand-surface-alt'"
      >
        {{ est.label }}
      </button>
    </div>

    <!-- Estado Vacío -->
    <div v-if="!pedidosFiltrados.length" class="text-center py-10 px-4 bg-white rounded-2xl border border-dashed border-brand-border space-y-2.5">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-2xl">
        <i class="bi bi-clipboard2-check"></i>
      </div>
      <h3 class="font-bold text-sm text-brand-ink">Sin pedidos en esta vista</h3>
      <p class="text-xs text-gray-500 max-w-sm mx-auto">
        Registra tu primer pedido con anticipo del 50% para llevar control de abonos y enviar el comprobante a tu cliente.
      </p>
      <button
        type="button"
        @click="modalPedidoAbierto = true"
        class="mt-2 px-5 py-2 bg-brand-primary text-white text-xs font-bold rounded-xl shadow-xs hover:bg-brand-primary-hover transition inline-flex items-center gap-1.5"
      >
        <i class="bi bi-plus-circle"></i> Crear primer pedido
      </button>
    </div>

    <!-- Listado -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PedidoCard
        v-for="ped in pedidosFiltrados"
        :key="ped.id"
        :pedido="ped"
        @abonar="abrirAbono"
        @confirmar="handleConfirmarWeb"
        @cambiar-estado="cambiarEstadoTaller"
        @whatsapp="enviarComprobanteWhatsApp"
        @descargar-png="descargarTarjetaPng"
        @eliminar="eliminarPedido"
      />
    </div>

    <PedidoModal
      :mostrar="modalPedidoAbierto"
      :clientes="clientes"
      :cuentas="cuentas"
      :cliente-inicial="clientePrefill"
      @cerrar="modalPedidoAbierto = false; clientePrefill = null"
      @guardar="handleCrearPedido"
    />

    <PedidoAbonoModal
      :mostrar="modalAbonoAbierto"
      :pedido="pedidoParaAbonar"
      :cuentas="cuentas"
      @cerrar="modalAbonoAbierto = false"
      @guardar="handleGuardarAbono"
    />
  </div>
</template>
