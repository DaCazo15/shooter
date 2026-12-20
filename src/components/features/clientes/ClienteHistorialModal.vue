<script setup>
import { calcularSaldoPendiente } from '../../../utils/comprobantePedido'
import { ESTADOS_TALLER } from '../../../composables/usePedidos'

defineProps({
  cliente: { type: Object, default: null }
})

defineEmits(['cerrar', 'whatsapp', 'nuevo-pedido'])

const labelEstado = (id) => ESTADOS_TALLER.find(e => e.id === id)?.label || id || 'Pendiente'
</script>

<template>
  <div
    v-if="cliente"
    class="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe pb-safe"
    @click.self="$emit('cerrar')"
  >
    <div class="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-brand-border shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]">
      <!-- Cabecera -->
      <div class="px-5 py-4 bg-brand-surface border-b border-brand-border flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-brand-primary text-white flex items-center justify-center text-sm font-extrabold shrink-0">
            {{ (cliente.nombre || '?')[0].toUpperCase() }}
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-extrabold text-brand-ink truncate">
              {{ cliente.nombre }} {{ cliente.apellido }}
            </h3>
            <p class="text-[11px] text-gray-500 truncate">
              {{ cliente.telefono }}
              <span v-if="cliente.correo"> · {{ cliente.correo }}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="$emit('cerrar')"
          class="w-8 h-8 rounded-xl bg-white hover:bg-brand-surface-alt border border-brand-border text-gray-500 flex items-center justify-center cursor-pointer"
          aria-label="Cerrar historial"
        >
          <i class="bi bi-x-lg text-xs"></i>
        </button>
      </div>

      <!-- Resumen -->
      <div class="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
        <div class="grid grid-cols-3 gap-2">
          <div class="bg-brand-surface p-2.5 rounded-xl border border-brand-border">
            <span class="block text-[10px] text-gray-400 font-bold uppercase">Pedidos</span>
            <span class="text-sm font-extrabold text-brand-ink tabular-nums">{{ cliente.totalPedidosReales }}</span>
          </div>
          <div class="bg-brand-surface p-2.5 rounded-xl border border-brand-border">
            <span class="block text-[10px] text-gray-400 font-bold uppercase">Total</span>
            <span class="text-sm font-extrabold text-emerald-700 tabular-nums">${{ cliente.totalGastado.toFixed(2) }}</span>
          </div>
          <div class="bg-brand-surface p-2.5 rounded-xl border border-brand-border">
            <span class="block text-[10px] text-gray-400 font-bold uppercase">Pendiente</span>
            <span
              class="text-sm font-extrabold tabular-nums"
              :class="cliente.saldoPendiente > 0 ? 'text-amber-600' : 'text-gray-600'"
            >
              ${{ cliente.saldoPendiente.toFixed(2) }}
            </span>
          </div>
        </div>

        <div v-if="cliente.direccion" class="text-xs text-gray-600 bg-brand-surface/70 px-3 py-2 rounded-xl border border-brand-border">
          <i class="bi bi-geo-alt text-brand-primary mr-1.5"></i>{{ cliente.direccion }}
        </div>

        <!-- Historial de pedidos reales -->
        <div>
          <h4 class="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 mb-2">
            Historial de Pedidos
          </h4>

          <div
            v-if="!cliente.pedidosCliente?.length"
            class="py-8 text-center text-xs text-gray-400 bg-brand-surface/50 rounded-2xl border border-dashed border-brand-border"
          >
            Este cliente aún no tiene pedidos registrados en taller.
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="ped in cliente.pedidosCliente"
              :key="ped.id"
              class="p-3 rounded-xl border border-brand-border bg-white flex items-center justify-between gap-3"
            >
              <div class="min-w-0">
                <p class="text-xs font-bold text-brand-ink truncate">
                  {{ ped.codigoPedido ? `${ped.codigoPedido} · ` : '' }}{{ ped.descripcion || 'Pedido' }}
                </p>
                <p class="text-[11px] text-gray-500">
                  {{ labelEstado(ped.estadoTaller) }}
                  <span v-if="ped.fechaEntrega"> · Entrega {{ ped.fechaEntrega }}</span>
                </p>
              </div>
              <div class="text-right shrink-0">
                <p class="text-xs font-extrabold text-brand-ink tabular-nums">
                  ${{ Number(ped.total || 0).toFixed(2) }}
                </p>
                <p
                  v-if="calcularSaldoPendiente(ped) > 0"
                  class="text-[10px] font-bold text-amber-600 tabular-nums"
                >
                  Debe ${{ calcularSaldoPendiente(ped).toFixed(2) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Acciones al pie -->
      <div class="px-5 py-3.5 border-t border-brand-border bg-brand-surface flex items-center gap-2">
        <button
          type="button"
          @click="$emit('whatsapp', cliente)"
          class="flex-1 py-2.5 px-3 bg-white hover:bg-brand-surface-alt border border-brand-border text-brand-ink text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <i class="bi bi-whatsapp text-brand-primary"></i>
          <span>{{ cliente.saldoPendiente > 0 ? 'Recordar saldo' : 'WhatsApp' }}</span>
        </button>

        <button
          type="button"
          @click="$emit('nuevo-pedido', cliente)"
          class="flex-1 py-2.5 px-3 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Nuevo pedido</span>
        </button>
      </div>
    </div>
  </div>
</template>
