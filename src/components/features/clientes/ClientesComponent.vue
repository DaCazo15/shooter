<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useClientes } from '../../../composables/useClientes'
import { usePedidos } from '../../../composables/usePedidos'
import { useToast } from '../../../composables/useToast'
import { useAuthStore } from '../../../stores/authStore'
import { enriquecerClientesConPedidos } from '../../../utils/clientesMetrics'
import ClientesKPIs from './ClientesKPIs.vue'
import ClientesFilters from './ClientesFilters.vue'
import ClientesCardList from './ClientesCardList.vue'
import ClienteHistorialModal from './ClienteHistorialModal.vue'
import ClienteModal from './ClienteModal.vue'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const {
  clientes,
  cargando,
  esModalAbierta,
  clienteSeleccionado,
  abrirModalCrear,
  abrirModalEditar,
  cerrarModal,
  guardarCliente,
  eliminarCliente,
  abrirWhatsApp
} = useClientes()

const { pedidos, iniciarEscuchaPedidos, detenerEscucha: detenerPedidos } = usePedidos()

const busqueda = ref('')
const segmento = ref('todos')
const clienteHistorial = ref(null)

onMounted(() => {
  iniciarEscuchaPedidos()
})

onUnmounted(() => {
  detenerPedidos()
})

const clientesEnriquecidos = computed(() =>
  enriquecerClientesConPedidos(clientes.value, pedidos.value)
)

const totalClientes = computed(() => clientesEnriquecidos.value.length)
const clientesFrecuentes = computed(
  () => clientesEnriquecidos.value.filter(c => c.totalPedidosReales >= 2).length
)
const clientesConSaldo = computed(
  () => clientesEnriquecidos.value.filter(c => c.saldoPendiente > 0).length
)

const clientesFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return clientesEnriquecidos.value.filter((c) => {
    const matchText = !q ||
      `${c.nombre || ''} ${c.apellido || ''}`.toLowerCase().includes(q) ||
      (c.telefono || '').toLowerCase().includes(q) ||
      (c.direccion || '').toLowerCase().includes(q)

    const matchSegmento = segmento.value === 'todos'
      ? true
      : segmento.value === 'con_saldo'
        ? c.saldoPendiente > 0
        : c.totalPedidosReales >= 2

    return matchText && matchSegmento
  })
})

const handleWhatsAppCliente = (cliente) => {
  if (!cliente?.telefono) {
    toast.error('Este cliente no tiene teléfono registrado')
    return
  }
  const marca = authStore.user?.businessName || 'nuestro negocio'
  const mensaje = cliente.saldoPendiente > 0
    ? `Hola ${cliente.nombre}, te escribimos de ${marca}. Te recordamos que tienes un saldo pendiente de $${cliente.saldoPendiente.toFixed(2)} en tus pedidos. ¿Cómo te ayudamos hoy?`
    : ''
  abrirWhatsApp(cliente.telefono, mensaje)
}

const irANuevoPedido = (cliente) => {
  const nombre = `${cliente.nombre || ''} ${cliente.apellido || ''}`.trim()
  clienteHistorial.value = null
  router.push({
    name: 'dashboard-pedidos',
    query: {
      nuevo: '1',
      clienteNombre: nombre,
      clienteTelefono: cliente.telefono || ''
    }
  })
}

const handleGuardarCliente = async (datos) => {
  try {
    await guardarCliente(datos)
    toast.success('Cliente guardado')
  } catch (err) {
    toast.error('No se pudo guardar el cliente: ' + (err.message || 'Error de conexión'))
  }
}

const handleEliminarCliente = async (id) => {
  try {
    await eliminarCliente(id)
    toast.info('Cliente eliminado')
  } catch (err) {
    toast.error('No se pudo eliminar el cliente: ' + (err.message || 'Error de conexión'))
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- Cabecera compacta + CTA -->
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-xl sm:text-2xl font-extrabold text-brand-ink flex items-center gap-2">
        <span class="w-9 h-9 rounded-xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-base shrink-0" aria-hidden="true">
          <i class="bi bi-people"></i>
        </span>
        <span>Clientes</span>
      </h1>

      <button
        type="button"
        @click="abrirModalCrear"
        class="px-4 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer"
      >
        <i class="bi bi-person-plus"></i>
        <span>Cliente</span>
      </button>
    </div>

    <!-- KPIs en fila horizontal compacta -->
    <ClientesKPIs
      :total-clientes="totalClientes"
      :clientes-frecuentes="clientesFrecuentes"
      :clientes-con-saldo="clientesConSaldo"
    />

    <!-- Buscador y segmentación -->
    <ClientesFilters
      v-model:busqueda="busqueda"
      v-model:segmento="segmento"
    />

    <!-- Cargando -->
    <div v-if="cargando && !clientes.length" class="text-center py-12">
      <i class="bi bi-arrow-repeat animate-spin text-2xl text-brand-primary"></i>
      <p class="text-xs text-gray-500 mt-2">Cargando clientes...</p>
    </div>

    <!-- Vacío sin clientes o sin coincidencias -->
    <div
      v-else-if="!clientesFiltrados.length"
      class="text-center py-12 bg-white rounded-2xl border border-dashed border-brand-border space-y-2.5 px-4"
    >
      <div class="w-12 h-12 mx-auto rounded-2xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-xl">
        <i class="bi bi-people"></i>
      </div>
      <h3 class="font-bold text-sm text-brand-ink">
        {{ clientes.length ? 'Sin resultados para ese filtro' : 'Aún no tienes clientes registrados' }}
      </h3>
      <p class="text-xs text-gray-500 max-w-sm mx-auto">
        {{
          clientes.length
            ? 'Prueba cambiando la búsqueda o selecciona Todos.'
            : 'Registra a tus clientes para ver cuánto te compran, saldos pendientes y enviarles WhatsApp en 1 toque.'
        }}
      </p>
      <button
        v-if="!clientes.length"
        type="button"
        @click="abrirModalCrear"
        class="mt-1 px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
      >
        <i class="bi bi-person-plus"></i> Agregar primer cliente
      </button>
    </div>

    <!-- Tarjetas de clientes -->
    <ClientesCardList
      v-else
      :clientes="clientesFiltrados"
      @whatsapp="handleWhatsAppCliente"
      @ver-historial="clienteHistorial = $event"
      @editar="abrirModalEditar"
      @eliminar="handleEliminarCliente"
    />

    <!-- Historial y nuevo pedido rápido -->
    <ClienteHistorialModal
      :cliente="clienteHistorial"
      @cerrar="clienteHistorial = null"
      @whatsapp="handleWhatsAppCliente"
      @nuevo-pedido="irANuevoPedido"
    />

    <!-- Modal crear/editar -->
    <ClienteModal
      :mostrar="esModalAbierta"
      :cliente="clienteSeleccionado"
      :cargando="cargando"
      @cerrar="cerrarModal"
      @guardar="handleGuardarCliente"
    />
  </div>
</template>
