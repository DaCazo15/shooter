<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  mostrar: Boolean,
  cuentas: { type: Array, default: () => [] },
  cuentaInicial: { type: Object, default: null },
  cargando: Boolean
})

const emit = defineEmits(['cerrar', 'cuadrar'])

const cuentaId = ref('')
const saldoFisico = ref('')
const nota = ref('')

const cuentaActiva = computed(() => props.cuentas.find(c => c.id === cuentaId.value))
const saldoSistema = computed(() => Number(cuentaActiva.value?.saldoActual ?? cuentaActiva.value?.saldoInicial ?? 0))
const diferencia = computed(() => {
  if (saldoFisico.value === '' || saldoFisico.value === null) return 0
  return Math.round((Number(saldoFisico.value) - saldoSistema.value) * 100) / 100
})

watch(() => props.mostrar, (open) => {
  if (open) {
    const target = props.cuentaInicial || props.cuentas[0]
    cuentaId.value = target?.id || ''
    saldoFisico.value = target ? Number(target.saldoActual ?? target.saldoInicial ?? 0) : ''
    nota.value = ''
  }
})

const handleSubmit = () => {
  if (!cuentaId.value || saldoFisico.value === '') return
  emit('cuadrar', {
    cuentaId: cuentaId.value,
    saldoFisico: Number(saldoFisico.value),
    nota: nota.value
  })
}
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 pt-safe-4 pb-safe-4 z-50"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white w-full max-w-md rounded-2xl border border-brand-border shadow-2xl overflow-hidden max-h-full flex flex-col">
      <div class="px-5 py-4 border-b border-brand-border flex items-center justify-between bg-brand-surface shrink-0">
        <h3 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-check2-square text-brand-primary"></i>
          <span>Arqueo / Cierre de Caja</span>
        </h3>
        <button type="button" @click="emit('cerrar')" class="text-gray-400 hover:text-gray-700 p-1 cursor-pointer">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-5 space-y-3.5 text-xs overflow-y-auto flex-1 min-h-0">
        <div>
          <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">Billetera a verificar</label>
          <select v-model="cuentaId" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface font-bold">
            <option v-for="c in cuentas" :key="c.id" :value="c.id">
              {{ c.nombre }} ({{ c.moneda }})
            </option>
          </select>
        </div>

        <div class="p-3 rounded-xl bg-brand-surface border border-brand-border flex items-center justify-between">
          <span class="text-gray-500 font-semibold">Saldo registrado en Wanter</span>
          <span class="text-sm font-black text-brand-ink tabular-nums">
            {{ saldoSistema.toFixed(2) }} {{ cuentaActiva?.moneda || 'USD' }}
          </span>
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">
            Efectivo o saldo real contado *
          </label>
          <input
            v-model.number="saldoFisico"
            type="number"
            step="0.01"
            min="0"
            required
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border bg-brand-surface font-black text-base focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </div>

        <div
          class="p-3 rounded-xl border text-xs font-bold flex items-center justify-between"
          :class="Math.abs(diferencia) < 0.01
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : diferencia > 0
              ? 'bg-sky-50 border-sky-200 text-sky-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'"
        >
          <span>
            {{ Math.abs(diferencia) < 0.01 ? '¡Caja cuadrada!' : diferencia > 0 ? 'Sobrante detectado (se ajustará)' : 'Faltante detectado (se ajustará)' }}
          </span>
          <span class="tabular-nums">{{ diferencia >= 0 ? '+' : '' }}{{ diferencia.toFixed(2) }}</span>
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">Observación (opcional)</label>
          <input
            v-model="nota"
            type="text"
            placeholder="Cierre de turno tarde"
            class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface"
          />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="emit('cerrar')" class="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-bold cursor-pointer">
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="cargando"
            class="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white font-bold shadow-xs cursor-pointer"
          >
            {{ Math.abs(diferencia) < 0.01 ? 'Confirmar Cierre' : 'Cuadrar Caja' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
