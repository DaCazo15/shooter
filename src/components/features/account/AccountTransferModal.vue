<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  mostrar: Boolean,
  cuentas: { type: Array, default: () => [] },
  convertirEntreMonedas: { type: Function, required: true },
  tasasCambio: { type: Object, default: () => ({ USD: 1, VES: 52.4 }) },
  cargando: Boolean
})

const emit = defineEmits(['cerrar', 'transferir'])

const origenId = ref('')
const destinoId = ref('')
const montoOrigen = ref('')
const tasaPersonalizada = ref('')
const montoDestinoManual = ref('')
const nota = ref('')

const cuentaOrigen = computed(() => props.cuentas.find(c => c.id === origenId.value))
const cuentaDestino = computed(() => props.cuentas.find(c => c.id === destinoId.value))
const distintaMoneda = computed(() =>
  cuentaOrigen.value && cuentaDestino.value && cuentaOrigen.value.moneda !== cuentaDestino.value.moneda
)

const montoCalculado = computed(() => {
  const m = Number(montoOrigen.value) || 0
  if (m <= 0 || !cuentaOrigen.value || !cuentaDestino.value) return 0
  return props.convertirEntreMonedas(
    m,
    cuentaOrigen.value.moneda,
    cuentaDestino.value.moneda,
    tasaPersonalizada.value ? Number(tasaPersonalizada.value) : null
  )
})

watch(() => props.mostrar, (open) => {
  if (open && props.cuentas.length >= 2) {
    origenId.value = props.cuentas[0].id
    destinoId.value = props.cuentas[1].id
    montoOrigen.value = ''
    tasaPersonalizada.value = ''
    montoDestinoManual.value = ''
    nota.value = ''
  }
})

const handleSubmit = () => {
  if (!origenId.value || !destinoId.value || origenId.value === destinoId.value) return
  if (!montoOrigen.value || Number(montoOrigen.value) <= 0) return

  emit('transferir', {
    origenId: origenId.value,
    destinoId: destinoId.value,
    montoOrigen: Number(montoOrigen.value),
    tasaAplicada: tasaPersonalizada.value ? Number(tasaPersonalizada.value) : null,
    montoDestinoCustom: montoDestinoManual.value ? Number(montoDestinoManual.value) : null,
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
          <i class="bi bi-arrow-left-right text-brand-primary"></i>
          <span>Transferir / Cambiar Divisa</span>
        </h3>
        <button type="button" @click="emit('cerrar')" class="text-gray-400 hover:text-gray-700 p-1 cursor-pointer">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-5 space-y-3.5 text-xs overflow-y-auto flex-1 min-h-0">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">Sale de</label>
            <select v-model="origenId" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface font-bold">
              <option v-for="c in cuentas" :key="c.id" :value="c.id">
                {{ c.nombre }} ({{ c.moneda }})
              </option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">Entra en</label>
            <select v-model="destinoId" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface font-bold">
              <option v-for="c in cuentas" :key="c.id" :value="c.id">
                {{ c.nombre }} ({{ c.moneda }})
              </option>
            </select>
          </div>
        </div>

        <div v-if="origenId === destinoId" class="text-rose-600 font-semibold text-[11px]">
          Elige dos cuentas distintas para realizar la transferencia.
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">
            Monto que sale ({{ cuentaOrigen?.moneda || 'USD' }}) *
          </label>
          <input
            v-model.number="montoOrigen"
            type="number"
            step="0.01"
            min="0.01"
            required
            placeholder="0.00"
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border bg-brand-surface font-black text-base focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </div>

        <div v-if="distintaMoneda" class="grid grid-cols-2 gap-3 p-3 rounded-xl bg-brand-surface border border-brand-border">
          <div>
            <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Tasa (opc.)</label>
            <input
              v-model="tasaPersonalizada"
              type="number"
              step="0.01"
              min="0.01"
              :placeholder="String(tasasCambio?.[cuentaDestino?.moneda] || tasasCambio?.[cuentaOrigen?.moneda] || 'Auto')"
              class="w-full px-2.5 py-2 rounded-lg border border-brand-border bg-white font-bold"
            />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">
              Recibe ({{ cuentaDestino?.moneda }})
            </label>
            <input
              v-model="montoDestinoManual"
              type="number"
              step="0.01"
              min="0.01"
              :placeholder="montoCalculado ? montoCalculado.toFixed(2) : '0.00'"
              class="w-full px-2.5 py-2 rounded-lg border border-brand-border bg-white font-extrabold text-brand-primary"
            />
          </div>
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase text-gray-500 mb-1">Nota (opcional)</label>
          <input
            v-model="nota"
            type="text"
            placeholder="Cambio de efectivo a Pago Móvil"
            class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface"
          />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            @click="emit('cerrar')"
            class="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 font-bold cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="cargando || origenId === destinoId"
            class="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white font-bold shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {{ cargando ? 'Transfiriendo...' : 'Confirmar Transferencia' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
