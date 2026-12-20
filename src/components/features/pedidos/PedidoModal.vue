<script setup>
import { ref, watch } from 'vue'
import { ESTADOS_TALLER } from '../../../composables/usePedidos'

const props = defineProps({
  mostrar: Boolean,
  clientes: {
    type: Array,
    default: () => []
  },
  cuentas: {
    type: Array,
    default: () => []
  },
  clienteInicial: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['cerrar', 'guardar'])

const clienteNombre = ref('')
const clienteTelefono = ref('')
const descripcion = ref('')
const total = ref('')
const abonoInicial = ref('')
const cuentaId = ref('')
const fechaEntrega = ref('')
const estadoTaller = ref('pendiente')

watch(() => props.mostrar, (open) => {
  if (open) {
    clienteNombre.value = props.clienteInicial?.nombre || ''
    clienteTelefono.value = props.clienteInicial?.telefono || ''
    descripcion.value = ''
    total.value = ''
    abonoInicial.value = ''
    cuentaId.value = props.cuentas[0]?.id || ''
    fechaEntrega.value = ''
    estadoTaller.value = 'pendiente'
  }
})

const seleccionarClienteExistente = (e) => {
  const c = props.clientes.find(item => item.id === e.target.value)
  if (c) {
    clienteNombre.value = c.nombre || ''
    clienteTelefono.value = c.telefono || c.whatsapp || ''
  }
}

const aplicarAnticipo50 = () => {
  const t = parseFloat(total.value) || 0
  if (t > 0) {
    abonoInicial.value = (t * 0.5).toFixed(2)
  }
}

const handleSubmit = () => {
  if (!clienteNombre.value.trim() || !descripcion.value.trim() || !total.value) return
  emit('guardar', {
    clienteNombre: clienteNombre.value,
    clienteTelefono: clienteTelefono.value,
    descripcion: descripcion.value,
    total: Number(total.value),
    abonoInicial: Number(abonoInicial.value) || 0,
    cuentaId: cuentaId.value,
    fechaEntrega: fechaEntrega.value,
    estadoTaller: estadoTaller.value
  })
}
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 pt-safe-4 pb-safe-4 z-50"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white w-full max-w-lg rounded-2xl border border-brand-border shadow-2xl overflow-hidden max-h-full flex flex-col">
      <div class="px-5 py-4 border-b border-brand-border flex items-center justify-between bg-brand-surface shrink-0">
        <h3 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-clipboard2-plus-fill text-brand-primary"></i>
          <span>Nuevo Pedido de Taller</span>
        </h3>
        <button type="button" @click="emit('cerrar')" class="text-gray-400 hover:text-gray-700 p-1">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-5 space-y-4 overflow-y-auto">
        <div v-if="clientes.length">
          <label class="block text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-1">Elegir cliente registrado (opcional)</label>
          <select
            @change="seleccionarClienteExistente"
            class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          >
            <option value="">-- Escribir cliente nuevo --</option>
            <option v-for="c in clientes" :key="c.id" :value="c.id">{{ c.nombre }}</option>
          </select>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre del Cliente</label>
            <input
              v-model="clienteNombre"
              type="text"
              required
              placeholder="Laura Méndez"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-semibold"
            />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">WhatsApp del Cliente</label>
            <input
              v-model="clienteTelefono"
              type="text"
              placeholder="+584121234567"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Detalle del Pedido</label>
          <textarea
            v-model="descripcion"
            rows="2"
            required
            placeholder="Ramo de 12 rosas eternas + tarjeta personalizada"
            class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Total del Pedido ($)</label>
            <input
              v-model="total"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-bold"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider">Anticipo recibido ($)</label>
              <button
                type="button"
                @click="aplicarAnticipo50"
                class="text-[10px] font-bold text-brand-primary hover:underline cursor-pointer"
              >
                Usar 50%
              </button>
            </div>
            <input
              v-model="abonoInicial"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-bold"
            />
          </div>
        </div>

        <div v-if="Number(abonoInicial) > 0 && cuentas.length">
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Sumar anticipo a cuenta</label>
          <select
            v-model="cuentaId"
            class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          >
            <option value="">No registrar en caja todavía</option>
            <option v-for="c in cuentas" :key="c.id" :value="c.id">
              {{ c.nombre }} ({{ c.moneda }})
            </option>
          </select>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Fecha de Entrega</label>
            <input
              v-model="fechaEntrega"
              type="date"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Estado inicial</label>
            <select
              v-model="estadoTaller"
              class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              <option v-for="est in ESTADOS_TALLER" :key="est.id" :value="est.id">{{ est.label }}</option>
            </select>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="emit('cerrar')"
            class="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-brand-surface-alt rounded-xl transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            class="px-5 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            Guardar Pedido
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
