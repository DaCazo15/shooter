<script setup>
import { ref, computed, watch } from 'vue'
import {
  RECETA_UNIT_OPTIONS,
  EMPAQUE_UNIT_OPTIONS,
  resolvePackageAndUsageUnits
} from '../../../utils/calculadoraUnits'

const props = defineProps({
  step: { type: String, required: true },
  productType: { type: String, default: 'reposteria' },
  cantidadProduccion: { type: Number, default: 1 },
  currencySymbol: { type: String, default: '$' },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['submit-item'])

const expanded = ref(true)
const nombre = ref('')
const precio = ref('')
const paqCant = ref('')
const paqUnit = ref('kg')
const usoCant = ref('')
const usoUnit = ref('gm')
const alcance = ref('lote')
const formError = ref('')

const isReceta = computed(() => props.step === 'receta')
const isEmpaque = computed(() => props.step === 'empaque')

const unitOptions = computed(() => (
  isReceta.value ? RECETA_UNIT_OPTIONS : EMPAQUE_UNIT_OPTIONS
))

const ejemplos = computed(() => {
  if (isReceta.value) {
    return props.productType === 'cocina'
      ? { nombre: 'Ej: Pollo', precio: '4.50', paq: '1', paqUnit: 'kg', uso: '600', usoUnit: 'gm' }
      : { nombre: 'Ej: Harina', precio: '1.50', paq: '1', paqUnit: 'kg', uso: '234', usoUnit: 'gm' }
  }
  if (isEmpaque.value) {
    return { nombre: 'Ej: Lazo', precio: '5', paq: '20', paqUnit: 'm', uso: '15', usoUnit: 'mm' }
  }
  return { nombre: 'Ej: Caja', precio: '12', paq: '10', paqUnit: 'und', uso: '1', usoUnit: 'und' }
})

const headerLabel = computed(() => {
  if (isReceta.value) return 'Ingrediente de receta'
  if (isEmpaque.value) return 'Material de empaque'
  return 'Insumo o material'
})

watch(() => props.step, (newStep) => {
  formError.value = ''
  if (newStep === 'receta') {
    paqUnit.value = 'kg'
    usoUnit.value = 'gm'
    alcance.value = 'lote'
    expanded.value = true
  } else if (newStep === 'empaque') {
    paqUnit.value = 'm'
    usoUnit.value = 'mm'
    alcance.value = 'unidad'
    expanded.value = true
  } else {
    paqUnit.value = 'und'
    usoUnit.value = 'und'
    alcance.value = 'unidad'
    expanded.value = false
  }
}, { immediate: true })

const previewCalculation = computed(() => {
  const p = Number(String(precio.value).replace(',', '.'))
  const pq = Number(String(paqCant.value).replace(',', '.'))
  const us = Number(String(usoCant.value).replace(',', '.'))
  if (!Number.isFinite(p) || p <= 0) return null
  if (!Number.isFinite(pq) || pq <= 0 || !Number.isFinite(us) || us <= 0) {
    return { valid: true, costoUso: p, factorText: '' }
  }
  const conv = resolvePackageAndUsageUnits({
    packValue: pq,
    packUnit: paqUnit.value,
    useValue: us,
    useUnit: usoUnit.value
  })
  if (!conv.valid) return { valid: false, error: conv.feedback }
  const costoUso = conv.packBase > 0 ? p * (conv.useBase / conv.packBase) : p
  const div = Math.max(1, Number(props.cantidadProduccion || 1))
  const costoUnit = alcance.value === 'lote' ? costoUso / div : costoUso
  return {
    valid: true,
    costoUso,
    costoUnit,
    packDisplay: conv.packDisplay,
    useDisplay: conv.useDisplay
  }
})

const canSubmit = computed(() => {
  if (props.disabled) return false
  const p = Number(String(precio.value).replace(',', '.'))
  if (!nombre.value.trim() || !Number.isFinite(p) || p <= 0) return false
  if (previewCalculation.value && !previewCalculation.value.valid) return false
  return true
})

function resetFields() {
  nombre.value = ''
  precio.value = ''
  paqCant.value = ''
  usoCant.value = ''
  formError.value = ''
}

function submitGuidedItem() {
  formError.value = ''
  const cleanName = nombre.value.trim()
  const p = Number(String(precio.value).replace(',', '.'))
  const pq = Number(String(paqCant.value).replace(',', '.'))
  const us = Number(String(usoCant.value).replace(',', '.'))

  if (!cleanName) {
    formError.value = 'Escribe el nombre del producto o material.'
    return
  }
  if (!Number.isFinite(p) || p <= 0) {
    formError.value = 'Indica el precio del paquete o compra.'
    return
  }

  let formatted = `${cleanName} ${p}`
  if (Number.isFinite(pq) && pq > 0) {
    const usedVal = Number.isFinite(us) && us > 0 ? us : pq
    if (previewCalculation.value && !previewCalculation.value.valid) {
      formError.value = previewCalculation.value.error
      return
    }
    formatted += ` paquete ${pq}${paqUnit.value} use ${usedVal}${usoUnit.value}`
  }
  formatted += ` [alcance:${alcance.value}]`

  emit('submit-item', formatted)
  resetFields()
}
</script>

<template>
  <div class="rounded-xl border border-brand-border bg-brand-surface/70 px-2.5 py-2 space-y-2">
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        @click="expanded = !expanded"
        class="flex items-center gap-1.5 text-[11px] font-bold text-brand-ink cursor-pointer"
      >
        <i :class="['bi', isReceta ? 'bi-egg-fried text-brand-accent' : 'bi-box2-heart text-brand-primary']"></i>
        <span>{{ headerLabel }}</span>
        <i :class="['bi text-[10px] text-brand-muted', expanded ? 'bi-chevron-down' : 'bi-chevron-up']"></i>
      </button>

      <div v-if="expanded && cantidadProduccion > 1" class="inline-flex rounded-lg border border-brand-border bg-white p-0.5 text-[10px] font-bold">
        <button
          type="button"
          @click="alcance = 'lote'"
          class="px-2 py-0.5 rounded-md transition cursor-pointer"
          :class="alcance === 'lote' ? 'bg-brand-primary text-white' : 'text-brand-muted hover:text-brand-ink'"
        >
          Receta (÷{{ cantidadProduccion }})
        </button>
        <button
          type="button"
          @click="alcance = 'unidad'"
          class="px-2 py-0.5 rounded-md transition cursor-pointer"
          :class="alcance === 'unidad' ? 'bg-brand-primary text-white' : 'text-brand-muted hover:text-brand-ink'"
        >
          Por unidad
        </button>
      </div>
    </div>

    <div v-if="expanded" class="space-y-1.5">
      <div class="grid grid-cols-2 gap-1.5">
        <input
          v-model="nombre"
          type="text"
          data-testid="guided-item-nombre"
          :disabled="disabled"
          :placeholder="ejemplos.nombre"
          class="px-2.5 py-1.5 text-xs bg-white border border-brand-border rounded-lg focus:ring-2 focus:ring-brand-primary focus:outline-none text-brand-ink font-medium"
        />
        <div class="relative">
          <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-brand-muted">{{ currencySymbol }}</span>
          <input
            v-model="precio"
            type="number"
            step="any"
            min="0"
            data-testid="guided-item-precio"
            :disabled="disabled"
            :placeholder="`Precio (${ejemplos.precio})`"
            class="w-full pl-6 pr-2 py-1.5 text-xs bg-white border border-brand-border rounded-lg focus:ring-2 focus:ring-brand-primary focus:outline-none text-brand-ink font-medium"
          />
        </div>

        <div class="flex items-center bg-white border border-brand-border rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-brand-primary">
          <input
            v-model="paqCant"
            type="number"
            step="any"
            min="0"
            data-testid="guided-item-paquete"
            :disabled="disabled"
            :placeholder="`Trae (${ejemplos.paq})`"
            class="w-full min-w-0 px-2 py-1.5 text-xs focus:outline-none text-brand-ink font-medium"
          />
          <select
            v-model="paqUnit"
            data-testid="guided-item-paq-unit"
            :disabled="disabled"
            class="bg-brand-surface-alt border-l border-brand-border px-1.5 py-1.5 text-[11px] font-bold text-brand-ink focus:outline-none shrink-0"
          >
            <option v-for="u in unitOptions" :key="u.value" :value="u.value">{{ u.label }}</option>
          </select>
        </div>

        <div class="flex items-center bg-white border border-brand-border rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-brand-primary">
          <input
            v-model="usoCant"
            type="number"
            step="any"
            min="0"
            data-testid="guided-item-uso"
            :disabled="disabled"
            :placeholder="`Usé (${ejemplos.uso})`"
            class="w-full min-w-0 px-2 py-1.5 text-xs focus:outline-none text-brand-ink font-medium"
          />
          <select
            v-model="usoUnit"
            data-testid="guided-item-uso-unit"
            :disabled="disabled"
            class="bg-brand-surface-alt border-l border-brand-border px-1.5 py-1.5 text-[11px] font-bold text-brand-ink focus:outline-none shrink-0"
          >
            <option v-for="u in unitOptions" :key="u.value" :value="u.value">{{ u.label }}</option>
          </select>
        </div>
      </div>

      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0 text-[10px] font-semibold truncate">
          <span v-if="formError" class="text-red-600">{{ formError }}</span>
          <span v-else-if="previewCalculation && !previewCalculation.valid" class="text-red-600">
            {{ previewCalculation.error }}
          </span>
          <span v-else-if="previewCalculation?.valid" class="text-brand-primary">
            Uso: {{ currencySymbol }}{{ previewCalculation.costoUso.toFixed(2) }}
            <template v-if="cantidadProduccion > 1 && alcance === 'lote'">
              · {{ currencySymbol }}{{ previewCalculation.costoUnit.toFixed(2) }}/und
            </template>
          </span>
          <span v-else class="text-brand-muted">
            {{ isReceta ? 'Convierte kg, gm, mg, lb, L, ml, gal' : 'Convierte mm, cm, m, km y und' }}
          </span>
        </div>

        <button
          type="button"
          data-testid="guided-item-add-btn"
          :disabled="!canSubmit"
          @click="submitGuidedItem"
          class="px-3 py-1.5 rounded-lg bg-brand-primary hover:bg-brand-primary-hover text-white text-[11px] font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Agregar</span>
        </button>
      </div>
    </div>
  </div>
</template>
