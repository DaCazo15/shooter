<script setup>
import { computed } from 'vue'

const props = defineProps({
  mostrar: { type: Boolean, default: false },
  carrito: { type: Array, default: () => [] },
  cuentas: { type: Array, default: () => [] },
  clientes: { type: Array, default: () => [] },
  cuentaId: { type: [String, Number], default: '' },
  cuentaSecundariaId: { type: [String, Number], default: '' },
  pagoMixto: { type: Boolean, default: false },
  montoPrincipal: { type: [String, Number], default: '' },
  clienteId: { type: [String, Number], default: '' },
  ivaPct: { type: Number, default: 0 },
  subtotal: { type: Number, default: 0 },
  ivaMonto: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  restantePagoMixto: { type: Number, default: 0 },
  cobrando: { type: Boolean, default: false },
  ticketReciente: { type: Object, default: null }
})

const emit = defineEmits([
  'cerrar',
  'cobrar',
  'nueva-venta',
  'update:cuentaId',
  'update:cuentaSecundariaId',
  'update:pagoMixto',
  'update:montoPrincipal',
  'update:clienteId',
  'update:ivaPct'
])

const totalUnidades = computed(() =>
  props.carrito.reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0)
)
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 pt-safe-3 pb-safe-3"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white max-w-md w-full max-h-[88dvh] rounded-3xl shadow-2xl border border-brand-border flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <!-- Header fijo -->
      <div class="shrink-0 flex items-center justify-between px-4 py-3.5 sm:px-5 sm:py-4 border-b border-brand-border bg-white">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-brand-primary-soft text-brand-primary flex items-center justify-center shrink-0">
            <i class="bi bi-receipt-cutoff text-base"></i>
          </div>
          <div class="min-w-0">
            <h3 class="text-sm sm:text-base font-extrabold text-brand-ink truncate">
              Ticket de Venta
            </h3>
            <p class="text-[11px] text-gray-500 truncate">
              <template v-if="ticketReciente">
                Comprobante #{{ ticketReciente.nro }} · {{ ticketReciente.fecha }}
              </template>
              <template v-else>
                {{ totalUnidades }} {{ totalUnidades === 1 ? 'producto' : 'productos' }} por cobrar
              </template>
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="emit('cerrar')"
          class="w-8 h-8 rounded-full bg-brand-surface hover:bg-brand-surface-alt text-gray-500 transition flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Cerrar ticket"
        >
          <i class="bi bi-x-lg text-sm"></i>
        </button>
      </div>

      <!-- Cuerpo scrollable -->
      <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-5 sm:py-4 space-y-3.5">
        <!-- Estado 1: Confirmación tras cobrar -->
        <div v-if="ticketReciente" class="space-y-3">
          <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1 text-center">
            <i class="bi bi-check-circle-fill text-2xl text-emerald-600 block"></i>
            <p class="text-sm font-extrabold">Venta Cobrada</p>
            <p class="text-xs text-emerald-700">{{ ticketReciente.cliente }} · {{ ticketReciente.nro }}</p>
          </div>

          <div class="rounded-2xl border border-brand-border bg-brand-surface p-3 space-y-1.5 text-xs">
            <div
              v-for="item in ticketReciente.items"
              :key="item.id"
              class="flex items-center justify-between gap-2"
            >
              <span class="truncate text-brand-ink font-medium">{{ item.cantidad }}× {{ item.titulo }}</span>
              <span class="font-bold text-brand-ink shrink-0">${{ (item.precio * item.cantidad).toFixed(2) }}</span>
            </div>
            <div class="border-t border-brand-border pt-2 mt-2 space-y-1">
              <div class="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>${{ ticketReciente.subtotal.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-gray-500">
                <span>IVA</span>
                <span>${{ ticketReciente.iva.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-sm font-black text-brand-ink pt-1 border-t border-brand-border">
                <span>Total Pagado</span>
                <span class="text-brand-primary">${{ ticketReciente.total.toFixed(2) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Estado 2: Revisión y cobro -->
        <template v-else>
          <!-- Resumen breve de productos -->
          <div class="rounded-2xl border border-brand-border bg-brand-surface/70 p-3 max-h-36 overflow-y-auto space-y-1.5 text-xs">
            <div
              v-for="item in carrito"
              :key="item.id"
              class="flex items-center justify-between gap-2"
            >
              <span class="truncate text-brand-ink font-semibold">{{ item.cantidad }}× {{ item.titulo }}</span>
              <span class="font-bold text-brand-ink shrink-0 tabular-nums">${{ (item.precio * item.cantidad).toFixed(2) }}</span>
            </div>
          </div>

          <!-- Datos de pago -->
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Cuenta / Caja</label>
              <select
                :value="cuentaId"
                @change="emit('update:cuentaId', $event.target.value)"
                class="w-full px-2.5 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold"
              >
                <option v-for="c in cuentas" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.moneda }})</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">IVA (%)</label>
              <select
                :value="ivaPct"
                @change="emit('update:ivaPct', Number($event.target.value))"
                class="w-full px-2.5 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold"
              >
                <option :value="0">0% (Exento)</option>
                <option :value="16">16% (General)</option>
                <option :value="19">19%</option>
              </select>
            </div>
            <div class="col-span-2">
              <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Cliente (opcional)</label>
              <select
                :value="clienteId"
                @change="emit('update:clienteId', $event.target.value)"
                class="w-full px-2.5 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold"
              >
                <option value="">Cliente mostrador</option>
                <option v-for="cl in clientes" :key="cl.id" :value="cl.id">{{ cl.nombre }} {{ cl.apellido }}</option>
              </select>
            </div>

            <div v-if="cuentas.length > 1" class="col-span-2 space-y-2 pt-0.5">
              <label class="flex items-center gap-2 text-xs font-bold text-brand-ink cursor-pointer">
                <input
                  :checked="pagoMixto"
                  type="checkbox"
                  @change="emit('update:pagoMixto', $event.target.checked)"
                  class="rounded accent-brand-primary"
                />
                <span>Pago mixto entre 2 cuentas</span>
              </label>

              <div v-if="pagoMixto" class="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-brand-surface border border-brand-border">
                <div>
                  <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Abono cuenta 1</label>
                  <input
                    :value="montoPrincipal"
                    @input="emit('update:montoPrincipal', $event.target.value)"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Restante cuenta 2</label>
                  <select
                    :value="cuentaSecundariaId"
                    @change="emit('update:cuentaSecundariaId', $event.target.value)"
                    class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                  >
                    <option v-for="c in cuentas" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.moneda }})</option>
                  </select>
                  <p class="text-[10px] font-bold text-brand-primary mt-1 tabular-nums">
                    Cobra: {{ restantePagoMixto.toFixed(2) }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Totales -->
          <div class="p-3 rounded-2xl bg-brand-surface border border-brand-border space-y-1 text-xs">
            <div class="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span class="tabular-nums">${{ subtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-gray-500">
              <span>IVA ({{ ivaPct }}%)</span>
              <span class="tabular-nums">${{ ivaMonto.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-base font-black text-brand-ink pt-1 border-t border-brand-border">
              <span>Total a cobrar</span>
              <span class="text-brand-primary tabular-nums">${{ total.toFixed(2) }}</span>
            </div>
          </div>
        </template>
      </div>

      <!-- Footer fijo -->
      <div class="shrink-0 px-4 py-3 sm:px-5 sm:py-4 border-t border-brand-border bg-white flex items-center gap-2.5">
        <template v-if="ticketReciente">
          <button
            type="button"
            @click="emit('nueva-venta')"
            class="w-full py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold transition cursor-pointer"
          >
            Nueva Venta
          </button>
        </template>
        <template v-else>
          <button
            type="button"
            @click="emit('cerrar')"
            class="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition cursor-pointer"
          >
            Volver
          </button>
          <button
            type="button"
            :disabled="carrito.length === 0 || cobrando || cuentas.length === 0"
            @click="emit('cobrar')"
            class="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <i class="bi bi-cash-coin"></i>
            <span>{{ cobrando ? 'Procesando...' : `Cobrar $${total.toFixed(2)}` }}</span>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
