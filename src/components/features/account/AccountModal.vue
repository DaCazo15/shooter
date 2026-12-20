<script setup>
import { ref, watch } from 'vue'
import { TIPOS_BILLETERA } from '../../../composables/useCuentas'

const props = defineProps({
  mostrar: Boolean,
  cuentaEditar: Object,
  monedas: Array,
  cargando: Boolean
})

const emit = defineEmits(['cerrar', 'guardar'])

const form = ref({
  nombre: '',
  moneda: 'USD',
  tipoCuenta: 'efectivo',
  saldoInicial: 0
})

watch(() => props.cuentaEditar, (cuenta) => {
  if (cuenta) {
    form.value = {
      id: cuenta.id,
      nombre: cuenta.nombre,
      moneda: cuenta.moneda,
      tipoCuenta: cuenta.tipoCuenta || 'efectivo',
      saldoInicial: cuenta.saldoInicial || 0
    }
  } else {
    form.value = { nombre: '', moneda: 'USD', tipoCuenta: 'efectivo', saldoInicial: 0 }
  }
}, { immediate: true })

const handleSubmit = () => {
  if (!form.value.nombre) return
  emit('guardar', { ...form.value, id: props.cuentaEditar?.id })
}
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 pt-safe-4 pb-safe-4"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-full flex flex-col">
      <!-- Encabezado -->
      <div class="flex justify-between items-center px-6 py-4 bg-brand-ink shrink-0">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center text-white text-sm">
            <i class="bi bi-wallet2"></i>
          </div>
          <h3 class="text-sm font-bold text-brand-surface">
            {{ cuentaEditar ? 'Editar Cuenta' : 'Nueva Cuenta' }}
          </h3>
        </div>
        <button @click="emit('cerrar')" class="text-gray-400 hover:text-white transition">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <!-- Formulario -->
      <form @submit.prevent="handleSubmit" class="p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
        <div>
          <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre de la cuenta *</label>
          <input
            v-model="form.nombre"
            type="text"
            placeholder="Banesco, PayPal, Efectivo"
            required
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Tipo de billetera</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="t in TIPOS_BILLETERA"
              :key="t.id"
              type="button"
              @click="form.tipoCuenta = t.id"
              class="py-2 px-2 rounded-xl border text-[11px] font-bold transition flex flex-col items-center gap-1 cursor-pointer"
              :class="form.tipoCuenta === t.id
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'bg-brand-surface text-gray-600 border-brand-border hover:bg-brand-surface-alt'"
            >
              <i :class="['bi text-sm', t.icon]"></i>
              <span class="truncate max-w-full">{{ t.label.split(' ')[0] }}</span>
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Moneda</label>
          <select
            v-model="form.moneda"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none appearance-none"
          >
            <option v-for="m in monedas" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Saldo inicial</label>
          <input
            v-model.number="form.saldoInicial"
            type="number"
            step="0.01"
            placeholder="0.00"
            class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
          />
        </div>

        <!-- Botones -->
        <div class="flex justify-end gap-3 pt-2">
          <button
            type="button"
            @click="emit('cerrar')"
            class="px-4 py-2.5 bg-gray-100 text-gray-600 text-xs font-bold rounded-xl hover:bg-gray-200 transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="cargando"
            class="px-5 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-2 disabled:opacity-50"
          >
            <i v-if="cargando" class="bi bi-arrow-repeat animate-spin"></i>
            <i v-else class="bi bi-check-lg"></i>
            <span>{{ cargando ? 'Guardando...' : 'Guardar Cuenta' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
