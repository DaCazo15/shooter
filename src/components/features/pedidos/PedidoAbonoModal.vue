<script setup>
import { ref, computed, watch } from 'vue'
import { calcularSaldoPendiente } from '../../../utils/comprobantePedido'

const props = defineProps({
  mostrar: Boolean,
  pedido: {
    type: Object,
    default: null
  },
  cuentas: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['cerrar', 'guardar'])

const monto = ref('')
const nota = ref('')
const cuentaId = ref('')

const saldoPendiente = computed(() =>
  props.pedido ? calcularSaldoPendiente(props.pedido) : 0
)

watch(() => props.mostrar, (open) => {
  if (open) {
    monto.value = saldoPendiente.value > 0 ? saldoPendiente.value.toFixed(2) : ''
    nota.value = 'Abono de entrega'
    cuentaId.value = props.cuentas[0]?.id || ''
  }
})

const handleSubmit = () => {
  if (!props.pedido || !monto.value || Number(monto.value) <= 0) return
  emit('guardar', {
    pedidoId: props.pedido.id,
    monto: Number(monto.value),
    nota: nota.value,
    cuentaId: cuentaId.value
  })
}
</script>

<template>
  <div
    v-if="mostrar && pedido"
    class="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 pt-safe-4 pb-safe-4 z-50"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white w-full max-w-md rounded-2xl border border-brand-border shadow-2xl overflow-hidden max-h-full flex flex-col">
      <div class="px-5 py-4 border-b border-brand-border flex items-center justify-between bg-brand-surface shrink-0">
        <h3 class="text-sm font-bold text-brand-ink">Registrar Abono · {{ pedido.clienteNombre }}</h3>
        <button type="button" @click="emit('cerrar')" class="text-gray-400 hover:text-gray-700 p-1">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
        <div class="p-3 rounded-xl bg-brand-surface-alt text-xs flex justify-between items-center">
          <span class="text-gray-600">Saldo pendiente actual:</span>
          <strong class="text-brand-accent text-sm">${{ saldoPendiente.toFixed(2) }}</strong>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Monto del Abono ($)</label>
          <input
            v-model="monto"
            type="number"
            step="0.01"
            min="0.01"
            required
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-bold"
          />
        </div>

        <div v-if="cuentas.length">
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Acreditar a cuenta</label>
          <select
            v-model="cuentaId"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          >
            <option value="">Solo registrar en pedido</option>
            <option v-for="c in cuentas" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.moneda }})</option>
          </select>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Nota (opcional)</label>
          <input
            v-model="nota"
            type="text"
            placeholder="Pago móvil entrega"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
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
            Confirmar Abono
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
