<script setup>
import { ref, watch } from 'vue'
import { CATEGORIAS_TRIBUTARIAS } from '../../../composables/useContabilidad'

const props = defineProps({
  mostrar: Boolean,
  tipoInicial: {
    type: String,
    default: 'ingreso'
  },
  cuentas: {
    type: Array,
    default: () => []
  },
  cargando: Boolean
})

const emit = defineEmits(['cerrar', 'guardar'])

const tipo = ref('ingreso')
const cuentaId = ref('')
const monto = ref('')
const concepto = ref('')
const categoria = ref('Venta')
const categoriaTributaria = ref('gravada_iva')
const ivaPorcentaje = ref(0)
const comprobanteNro = ref('')

const categoriasPorTipo = {
  ingreso: ['Venta', 'Abono de pedido', 'Servicio / Diseño', 'Otro ingreso'],
  egreso: ['Insumos / Materia prima', 'Empaque y envío', 'Servicios / Taller', 'Otro gasto']
}

watch(() => props.mostrar, (open) => {
  if (open) {
    tipo.value = props.tipoInicial || 'ingreso'
    cuentaId.value = props.cuentas[0]?.id || ''
    monto.value = ''
    concepto.value = ''
    categoria.value = categoriasPorTipo[tipo.value][0]
    categoriaTributaria.value = tipo.value === 'ingreso' ? 'gravada_iva' : 'gasto_deducible'
    ivaPorcentaje.value = 0
    comprobanteNro.value = ''
  }
})

watch(tipo, (nuevoTipo) => {
  categoria.value = categoriasPorTipo[nuevoTipo][0]
  categoriaTributaria.value = nuevoTipo === 'ingreso' ? 'gravada_iva' : 'gasto_deducible'
})

const handleSubmit = () => {
  if (!cuentaId.value || !monto.value || Number(monto.value) <= 0) return
  emit('guardar', {
    cuentaId: cuentaId.value,
    tipo: tipo.value,
    monto: Number(monto.value),
    concepto: concepto.value,
    categoria: categoria.value,
    categoriaTributaria: categoriaTributaria.value,
    ivaPorcentaje: Number(ivaPorcentaje.value) || 0,
    comprobanteNro: comprobanteNro.value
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
          <i :class="tipo === 'ingreso' ? 'bi bi-arrow-down-left-circle-fill text-emerald-600' : 'bi bi-arrow-up-right-circle-fill text-brand-accent'"></i>
          <span>{{ tipo === 'ingreso' ? 'Registrar Venta / Ingreso' : 'Registrar Gasto / Egreso' }}</span>
        </h3>
        <button type="button" @click="emit('cerrar')" class="text-gray-400 hover:text-gray-700 p-1">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
        <!-- Switch Ingreso / Egreso -->
        <div class="grid grid-cols-2 gap-2 bg-brand-surface p-1 rounded-xl border border-brand-border">
          <button
            type="button"
            @click="tipo = 'ingreso'"
            class="py-2 text-xs font-bold rounded-lg transition cursor-pointer"
            :class="tipo === 'ingreso' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-600'"
          >
            + Venta / Ingreso
          </button>
          <button
            type="button"
            @click="tipo = 'egreso'"
            class="py-2 text-xs font-bold rounded-lg transition cursor-pointer"
            :class="tipo === 'egreso' ? 'bg-brand-accent text-white shadow-xs' : 'text-gray-600'"
          >
            - Gasto / Insumo
          </button>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Cuenta</label>
          <select
            v-model="cuentaId"
            required
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-semibold"
          >
            <option v-for="c in cuentas" :key="c.id" :value="c.id">
              {{ c.nombre }} ({{ c.moneda }})
            </option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Monto</label>
            <input
              v-model="monto"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-bold"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Categoría</label>
            <select
              v-model="categoria"
              class="w-full px-3 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
            >
              <option v-for="cat in categoriasPorTipo[tipo]" :key="cat" :value="cat">
                {{ cat }}
              </option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1">Concepto / Detalle</label>
          <input
            v-model="concepto"
            type="text"
            required
            :placeholder="tipo === 'ingreso' ? 'Venta collar perlas' : 'Compra de empaques y cintas'"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-brand-border">
          <div>
            <label class="block text-[10px] font-bold text-gray-600 uppercase mb-1">Cat. Tributaria</label>
            <select
              v-model="categoriaTributaria"
              class="w-full px-2.5 py-2 text-[11px] bg-brand-surface border border-brand-border rounded-xl font-bold"
            >
              <option v-for="ct in CATEGORIAS_TRIBUTARIAS" :key="ct.id" :value="ct.id">
                {{ ct.label }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-gray-600 uppercase mb-1">% IVA</label>
            <input
              v-model.number="ivaPorcentaje"
              type="number"
              min="0"
              max="50"
              step="0.5"
              class="w-full px-2.5 py-2 text-[11px] bg-brand-surface border border-brand-border rounded-xl font-bold"
            />
          </div>
          <div>
            <label class="block text-[10px] font-bold text-gray-600 uppercase mb-1">Factura / Ref</label>
            <input
              v-model="comprobanteNro"
              type="text"
              placeholder="#0012"
              class="w-full px-2.5 py-2 text-[11px] bg-brand-surface border border-brand-border rounded-xl"
            />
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
            :disabled="cargando"
            class="px-5 py-2 text-xs font-bold text-white rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
            :class="tipo === 'ingreso' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-brand-accent hover:opacity-90'"
          >
            {{ cargando ? 'Guardando...' : 'Guardar Movimiento' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
