<script setup>
import { ref, watch, computed } from 'vue'
import { generarTextoCotizacionCalculadora, abrirWhatsAppTexto } from '../../../utils/comprobantePedido'

const props = defineProps({
  mostrar: { type: Boolean, default: false },
  datosCotizacion: { type: Object, default: () => ({}) },
  clientes: { type: Array, default: () => [] },
  creandoPedido: { type: Boolean, default: false }
})

const emit = defineEmits(['cerrar', 'convertir-pedido'])

const busquedaCliente = ref('')
const clienteNombre = ref('')
const telefonoDestino = ref('')
const mensaje = ref('')

const clientesSugeridos = computed(() => {
  const q = busquedaCliente.value.trim().toLowerCase()
  const lista = props.clientes || []
  if (!q) return lista.slice(0, 5)
  return lista
    .filter((c) => {
      const full = `${c.nombre || ''} ${c.apellido || ''} ${c.telefono || ''}`.toLowerCase()
      return full.includes(q)
    })
    .slice(0, 6)
})

watch(
  () => props.mostrar,
  (visible) => {
    if (visible) {
      busquedaCliente.value = ''
      clienteNombre.value = ''
      telefonoDestino.value = ''
      mensaje.value = generarTextoCotizacionCalculadora(props.datosCotizacion)
    }
  }
)

const seleccionarCliente = (cliente) => {
  clienteNombre.value = `${cliente.nombre || ''} ${cliente.apellido || ''}`.trim()
  telefonoDestino.value = cliente.telefono || ''
  busquedaCliente.value = clienteNombre.value
}

const enviarWhatsApp = () => {
  abrirWhatsAppTexto(telefonoDestino.value, mensaje.value)
}

const handleConvertirPedido = () => {
  emit('convertir-pedido', {
    clienteNombre: clienteNombre.value.trim() || busquedaCliente.value.trim() || 'Cliente WhatsApp',
    clienteTelefono: telefonoDestino.value.trim(),
    descripcion: `${props.datosCotizacion.cantidadProduccion || 1}x ${props.datosCotizacion.nombreProyecto || 'Producto personalizado'}`,
    total: Number(props.datosCotizacion.facturacionTotalLote || props.datosCotizacion.pvpSugeridoUnitario || 0)
  })
}
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe pb-safe z-50"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white max-w-lg w-full rounded-t-3xl sm:rounded-3xl shadow-2xl border border-brand-border flex flex-col max-h-full overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between px-5 py-4 border-b border-brand-surface bg-white">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-lg">
            <i class="bi bi-whatsapp"></i>
          </div>
          <div>
            <h2 class="text-sm sm:text-base font-bold text-brand-ink leading-tight">
              Enviar Cotización
            </h2>
            <p class="text-[11px] text-gray-500">
              Elige un cliente guardado o escribe el número
            </p>
          </div>
        </div>
        <button
          type="button"
          @click="emit('cerrar')"
          class="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer"
        >
          <i class="bi bi-x-lg text-sm"></i>
        </button>
      </div>

      <!-- Body -->
      <div class="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain flex-1">
        <!-- Autocompletado de clientes -->
        <div v-if="clientes.length > 0" class="space-y-1.5">
          <label class="block text-[11px] font-bold text-gray-600 uppercase tracking-wider">
            Cliente registrado (opcional)
          </label>
          <input
            v-model="busquedaCliente"
            type="text"
            placeholder="Buscar cliente por nombre o teléfono..."
            class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
          />
          <div v-if="clientesSugeridos.length > 0" class="flex flex-wrap gap-1.5 pt-0.5">
            <button
              v-for="cli in clientesSugeridos"
              :key="cli.id"
              type="button"
              @click="seleccionarCliente(cli)"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-brand-surface-alt hover:bg-brand-primary hover:text-white text-brand-ink border border-brand-border transition cursor-pointer"
            >
              {{ cli.nombre }} {{ cli.apellido }}
              <span v-if="cli.telefono" class="opacity-70">· {{ cli.telefono }}</span>
            </button>
          </div>
        </div>

        <!-- Número de WhatsApp -->
        <div>
          <label class="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
            Número de WhatsApp destino
          </label>
          <input
            v-model="telefonoDestino"
            type="tel"
            data-testid="calc-wa-phone-input"
            placeholder="Ej: +584141234567"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold text-brand-ink"
          />
        </div>

        <!-- Mensaje editable -->
        <div>
          <label class="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">
            Mensaje de cotización (editable)
          </label>
          <textarea
            v-model="mensaje"
            rows="7"
            data-testid="calc-wa-message-input"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-mono leading-relaxed text-gray-800"
          ></textarea>
        </div>
      </div>

      <!-- Footer -->
      <div class="p-4 sm:px-5 border-t border-brand-surface bg-white flex flex-col sm:flex-row justify-between gap-2">
        <button
          type="button"
          data-testid="calc-wa-create-order-btn"
          :disabled="creandoPedido"
          @click="handleConvertirPedido"
          class="px-4 py-2.5 rounded-xl bg-brand-surface-alt hover:bg-zinc-200 text-brand-ink border border-brand-border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <i class="bi bi-receipt"></i>
          <span>{{ creandoPedido ? 'Creando...' : 'Convertir en Pedido' }}</span>
        </button>

        <button
          type="button"
          data-testid="calc-wa-send-btn"
          @click="enviarWhatsApp"
          class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <i class="bi bi-whatsapp"></i>
          <span>Abrir WhatsApp</span>
        </button>
      </div>
    </div>
  </div>
</template>
