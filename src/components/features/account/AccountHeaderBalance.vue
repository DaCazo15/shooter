<script setup>
import { ref } from 'vue'

const props = defineProps({
  balanceConsolidadoUsd: { type: Number, default: 0 },
  ingresosMesUsd: { type: Number, default: 0 },
  egresosMesUsd: { type: Number, default: 0 },
  totalCuentas: { type: Number, default: 0 },
  tasasCambio: { type: Object, default: () => ({ USD: 1, VES: 52.4 }) },
  puedeTransferir: { type: Boolean, default: false }
})

const emit = defineEmits(['nuevo-ingreso', 'nuevo-egreso', 'nueva-transferencia', 'actualizar-tasa'])

const editandoTasas = ref(false)
const monedaEditada = ref('VES')
const valorTasa = ref(props.tasasCambio?.VES || 52.4)

const monedasConTasa = ['VES', 'EUR', 'COP', 'MXN']

const seleccionarMonedaTasa = (moneda) => {
  monedaEditada.value = moneda
  valorTasa.value = props.tasasCambio?.[moneda] || 1
}

const guardarTasa = () => {
  const num = Number(valorTasa.value)
  if (!Number.isFinite(num) || num <= 0) return
  emit('actualizar-tasa', monedaEditada.value, num)
  editandoTasas.value = false
}
</script>

<template>
  <div class="space-y-2.5">
    <!-- Tarjeta principal consolidada -->
    <div class="bg-brand-ink text-white rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h1 class="text-xs font-bold uppercase tracking-wider text-zinc-400 truncate">
            Caja &amp; Cuentas Multimoneda
          </h1>
          <p class="text-2xl sm:text-3xl font-black tracking-tight tabular-nums mt-0.5">
            ${{ balanceConsolidadoUsd.toFixed(2) }}
            <span class="text-xs font-semibold text-zinc-400 ml-1">USD equiv.</span>
          </p>
        </div>

        <button
          type="button"
          data-testid="caja-rate-toggle"
          @click="editandoTasas = !editandoTasas"
          class="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-emerald-300 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
          title="Configurar tasas de cambio respecto a 1 USD"
        >
          <i class="bi bi-currency-exchange"></i>
          <span>1$ = {{ Number(tasasCambio?.VES || 52.4).toFixed(2) }} Bs</span>
        </button>
      </div>

      <!-- Editor rápido de tasa de cambio -->
      <div v-if="editandoTasas" class="p-2.5 rounded-xl bg-white/10 border border-white/10 flex flex-wrap items-center gap-2">
        <select
          :value="monedaEditada"
          @change="seleccionarMonedaTasa($event.target.value)"
          class="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs font-bold text-white"
        >
          <option v-for="m in monedasConTasa" :key="m" :value="m">1 USD en {{ m }}</option>
        </select>
        <input
          v-model.number="valorTasa"
          type="number"
          step="0.01"
          min="0.01"
          class="w-24 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs font-bold text-white focus:outline-none"
        />
        <button
          type="button"
          @click="guardarTasa"
          class="px-3 py-1.5 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold cursor-pointer"
        >
          Guardar tasa
        </button>
      </div>

      <!-- 3 mini indicadores horizontales -->
      <div class="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
        <div class="min-w-0">
          <span class="text-[10px] text-zinc-400 uppercase font-bold block">Ingresos mes</span>
          <span class="text-xs sm:text-sm font-extrabold text-emerald-400 tabular-nums truncate block">
            +${{ ingresosMesUsd.toFixed(2) }}
          </span>
        </div>
        <div class="min-w-0">
          <span class="text-[10px] text-zinc-400 uppercase font-bold block">Gastos mes</span>
          <span class="text-xs sm:text-sm font-extrabold text-rose-300 tabular-nums truncate block">
            -${{ egresosMesUsd.toFixed(2) }}
          </span>
        </div>
        <div class="min-w-0 text-right">
          <span class="text-[10px] text-zinc-400 uppercase font-bold block">Billeteras</span>
          <span class="text-xs sm:text-sm font-extrabold text-white tabular-nums block">
            {{ totalCuentas }}
          </span>
        </div>
      </div>
    </div>

    <!-- Acciones rápidas en 3 columnas -->
    <div class="grid grid-cols-3 gap-2">
      <button
        type="button"
        data-testid="caja-quick-venta"
        :disabled="totalCuentas === 0"
        @click="emit('nuevo-ingreso')"
        class="py-2.5 px-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
      >
        <i class="bi bi-plus-circle-fill"></i>
        <span>Venta</span>
      </button>

      <button
        type="button"
        data-testid="caja-quick-gasto"
        :disabled="totalCuentas === 0"
        @click="emit('nuevo-egreso')"
        class="py-2.5 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
      >
        <i class="bi bi-dash-circle-fill"></i>
        <span>Gasto</span>
      </button>

      <button
        type="button"
        data-testid="caja-quick-transfer"
        :disabled="!puedeTransferir"
        @click="emit('nueva-transferencia')"
        class="py-2.5 px-2 rounded-xl bg-white hover:bg-brand-surface-alt text-brand-ink border border-brand-border text-xs font-bold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
        :title="puedeTransferir ? 'Mover o cambiar divisas entre cuentas' : 'Crea al menos 2 cuentas para transferir'"
      >
        <i class="bi bi-arrow-left-right"></i>
        <span>Transferir</span>
      </button>
    </div>
  </div>
</template>
