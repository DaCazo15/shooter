<script setup>
import { computed } from 'vue'
import { ESTADOS_TALLER } from '../../../composables/usePedidos'
import { calcularTotalAbonado, calcularSaldoPendiente } from '../../../utils/comprobantePedido'

const props = defineProps({
  pedido: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['abonar', 'confirmar', 'cambiar-estado', 'whatsapp', 'descargar-png', 'eliminar'])

const abonado = computed(() => calcularTotalAbonado(props.pedido))
const saldo = computed(() => calcularSaldoPendiente(props.pedido))
const total = computed(() => Number(props.pedido.total) || 0)
const porcentaje = computed(() =>
  total.value > 0 ? Math.min(100, Math.round((abonado.value / total.value) * 100)) : 0
)

const estadoInfo = computed(() =>
  ESTADOS_TALLER.find(e => e.id === props.pedido.estadoTaller) || ESTADOS_TALLER[0]
)
</script>

<template>
  <div class="bg-white rounded-2xl border border-brand-border shadow-xs p-5 space-y-4 hover:shadow-md transition">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1 min-w-0 flex-1">
        <div class="flex items-center gap-2 flex-wrap">
          <h3 class="font-bold text-sm text-brand-ink">{{ pedido.clienteNombre }}</h3>
          <span
            v-if="pedido.codigoPedido"
            class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-brand-surface-alt text-brand-ink border border-brand-border"
          >
            #{{ pedido.codigoPedido }}
          </span>
          <span
            v-if="pedido.porConfirmar"
            class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200"
          >
            Web · Por confirmar
          </span>
          <span
            class="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
            :class="estadoInfo.badgeClass"
          >
            {{ estadoInfo.label }}
          </span>
        </div>
        <p class="text-xs text-gray-600 leading-relaxed">{{ pedido.descripcion }}</p>
        <p v-if="pedido.fechaEntrega" class="text-[11px] text-brand-primary font-semibold flex items-center gap-1">
          <i class="bi bi-calendar-event"></i> Entrega: {{ pedido.fechaEntrega }}
        </p>
      </div>

      <select
        :value="pedido.estadoTaller"
        @change="emit('cambiar-estado', pedido.id, $event.target.value)"
        aria-label="Estado de taller"
        class="px-2.5 py-1.5 text-[11px] font-bold bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
      >
        <option v-for="est in ESTADOS_TALLER" :key="est.id" :value="est.id">
          {{ est.label }}
        </option>
      </select>
    </div>

    <!-- Progreso de pago -->
    <div class="space-y-1.5">
      <div class="flex items-center justify-between text-xs">
        <span class="text-gray-500 font-medium">
          Abonado <strong class="text-brand-primary">${{ abonado.toFixed(2) }}</strong> de <strong>${{ total.toFixed(2) }}</strong> ({{ porcentaje }}%)
        </span>
        <span
          class="font-black"
          :class="saldo > 0 ? 'text-brand-accent' : 'text-emerald-600'"
        >
          {{ saldo > 0 ? `Resta $${saldo.toFixed(2)}` : '¡Pagado!' }}
        </span>
      </div>

      <div class="w-full h-2 bg-brand-surface-alt rounded-full overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-300"
          :class="saldo > 0 ? 'bg-brand-primary' : 'bg-emerald-500'"
          :style="{ width: `${porcentaje}%` }"
        ></div>
      </div>
    </div>

    <!-- Acciones rápidas -->
    <div class="pt-2 border-t border-brand-surface flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-if="pedido.porConfirmar"
          type="button"
          @click="emit('confirmar', pedido.id)"
          class="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-check2-circle"></i> Confirmar pedido
        </button>

        <button
          v-if="saldo > 0"
          type="button"
          @click="emit('abonar', pedido)"
          class="px-3 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-plus-circle"></i> Registrar Abono
        </button>

        <button
          type="button"
          @click="emit('whatsapp', pedido)"
          class="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          title="Enviar comprobante por WhatsApp"
        >
          <i class="bi bi-whatsapp"></i> Comprobante
        </button>

        <button
          type="button"
          @click="emit('descargar-png', pedido)"
          class="px-3 py-1.5 bg-brand-surface-alt hover:bg-brand-border text-brand-ink text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          title="Compartir o descargar tarjeta PNG"
        >
          <i class="bi bi-image"></i> Tarjeta
        </button>
      </div>

      <button
        type="button"
        @click="emit('eliminar', pedido.id)"
        class="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition cursor-pointer"
        title="Eliminar pedido"
      >
        <i class="bi bi-trash"></i>
      </button>
    </div>
  </div>
</template>
