<script setup>
import { TIPOS_BILLETERA } from '../../../composables/useCuentas'

const props = defineProps({
  cuentas: { type: Array, default: () => [] },
  convertirAUsd: { type: Function, required: true }
})

const emit = defineEmits(['nueva-cuenta', 'editar-cuenta', 'eliminar-cuenta', 'abrir-arqueo'])

const simboloMoneda = (moneda) => {
  const map = { USD: '$', VES: 'Bs.', EUR: '€', COP: '$', MXN: '$' }
  return map[moneda] || moneda
}

const colorBadge = (moneda) => {
  const map = {
    USD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    VES: 'bg-sky-50 text-sky-700 border-sky-200',
    EUR: 'bg-amber-50 text-amber-700 border-amber-200'
  }
  return map[moneda] || 'bg-zinc-100 text-zinc-700 border-zinc-200'
}

const iconoBilletera = (tipoCuenta) => {
  return TIPOS_BILLETERA.find(t => t.id === tipoCuenta)?.icon || 'bi-wallet2'
}
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between px-0.5">
      <h2 class="text-xs font-bold uppercase tracking-wider text-gray-500">
        Tus Billeteras
      </h2>
      <button
        type="button"
        @click="emit('nueva-cuenta')"
        class="text-[11px] font-bold text-brand-primary hover:underline flex items-center gap-1 cursor-pointer"
      >
        <i class="bi bi-plus-circle"></i> Nueva Cuenta
      </button>
    </div>

    <!-- Carrusel horizontal en móvil / grilla en escritorio -->
    <div class="flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
      <div
        v-for="cuenta in cuentas"
        :key="cuenta.id"
        class="min-w-[185px] sm:min-w-0 shrink-0 bg-white rounded-2xl border border-brand-border p-3.5 shadow-xs flex flex-col justify-between gap-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <div class="w-8 h-8 rounded-xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-sm shrink-0">
              <i :class="['bi', iconoBilletera(cuenta.tipoCuenta)]"></i>
            </div>
            <span
              class="text-[10px] font-extrabold px-2 py-0.5 rounded-md border shrink-0"
              :class="colorBadge(cuenta.moneda)"
            >
              {{ cuenta.moneda }}
            </span>
          </div>

          <div class="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              @click="emit('abrir-arqueo', cuenta)"
              class="w-7 h-7 rounded-lg text-gray-400 hover:text-brand-primary hover:bg-brand-surface-alt transition flex items-center justify-center cursor-pointer"
              title="Arqueo / Cuadrar saldo"
            >
              <i class="bi bi-check2-square text-xs"></i>
            </button>
            <button
              type="button"
              @click="emit('editar-cuenta', cuenta)"
              class="w-7 h-7 rounded-lg text-gray-400 hover:text-brand-primary hover:bg-brand-surface-alt transition flex items-center justify-center cursor-pointer"
              title="Editar cuenta"
            >
              <i class="bi bi-pencil text-xs"></i>
            </button>
            <button
              type="button"
              @click="emit('eliminar-cuenta', cuenta.id)"
              class="w-7 h-7 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition flex items-center justify-center cursor-pointer"
              title="Eliminar cuenta"
            >
              <i class="bi bi-trash text-xs"></i>
            </button>
          </div>
        </div>

        <div class="min-w-0">
          <p class="text-xs font-bold text-gray-600 truncate">{{ cuenta.nombre }}</p>
          <p class="text-lg font-black text-brand-ink tabular-nums truncate">
            {{ simboloMoneda(cuenta.moneda) }}{{ Number(cuenta.saldoActual ?? cuenta.saldoInicial ?? 0).toFixed(2) }}
          </p>
          <p v-if="cuenta.moneda !== 'USD'" class="text-[10px] text-gray-400 font-semibold tabular-nums">
            ≈ ${{ props.convertirAUsd(cuenta.saldoActual ?? cuenta.saldoInicial ?? 0, cuenta.moneda).toFixed(2) }} USD
          </p>
        </div>
      </div>

      <!-- Tarjeta rápida para agregar billetera -->
      <button
        type="button"
        @click="emit('nueva-cuenta')"
        class="min-w-[140px] sm:min-w-0 shrink-0 rounded-2xl border border-dashed border-brand-border bg-white/60 hover:bg-white hover:border-brand-primary p-3.5 flex flex-col items-center justify-center gap-1.5 text-gray-500 hover:text-brand-primary transition cursor-pointer"
      >
        <i class="bi bi-plus-circle-fill text-xl"></i>
        <span class="text-xs font-bold">Agregar billetera</span>
      </button>
    </div>
  </div>
</template>
