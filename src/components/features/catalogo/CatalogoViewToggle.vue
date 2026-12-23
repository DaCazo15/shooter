<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['update:modelValue'])

const abierto = ref(false)
const containerRef = ref(null)

const OPCIONES_VISTA = [
  { cols: 1, label: 'Un cuadro', shortLabel: '1 cuadro' },
  { cols: 2, label: '2 cuadros', shortLabel: '2 cuadros' },
  { cols: 3, label: '3 cuadros', shortLabel: '3 cuadros' },
  { cols: 4, label: '4 cuadros', shortLabel: '4 cuadros' }
]

const opcionActual = computed(
  () => OPCIONES_VISTA.find(o => o.cols === props.modelValue) || OPCIONES_VISTA[0]
)

const seleccionar = (cols) => {
  emit('update:modelValue', cols)
  abierto.value = false
}

const handleClickOutside = (event) => {
  if (!abierto.value || !containerRef.value) return
  if (!containerRef.value.contains(event.target)) {
    abierto.value = false
  }
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('click', handleClickOutside)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('click', handleClickOutside)
  }
})
</script>

<template>
  <div ref="containerRef" class="relative shrink-0">
    <button
      type="button"
      data-testid="catalogo-view-toggle-btn"
      :aria-expanded="abierto"
      aria-haspopup="listbox"
      @click="abierto = !abierto"
      class="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-brand-surface hover:bg-brand-surface-alt border border-brand-border text-xs font-bold text-brand-ink transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
      title="Cambiar vista de cuadros"
    >
      <!-- Icono dinámico según cuadros -->
      <svg v-if="opcionActual.cols === 1" class="w-3.5 h-3.5 text-brand-primary shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <rect x="2" y="2" width="12" height="12" rx="2.2" />
      </svg>
      <svg v-else-if="opcionActual.cols === 2" class="w-3.5 h-3.5 text-brand-primary shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <rect x="1.5" y="2" width="5.5" height="12" rx="1.4" />
        <rect x="9" y="2" width="5.5" height="12" rx="1.4" />
      </svg>
      <svg v-else-if="opcionActual.cols === 3" class="w-3.5 h-3.5 text-brand-primary shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <rect x="1" y="2.5" width="3.8" height="11" rx="1" />
        <rect x="6.1" y="2.5" width="3.8" height="11" rx="1" />
        <rect x="11.2" y="2.5" width="3.8" height="11" rx="1" />
      </svg>
      <svg v-else class="w-3.5 h-3.5 text-brand-primary shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" />
        <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" />
        <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" />
        <rect x="9" y="9" width="5.5" height="5.5" rx="1.2" />
      </svg>

      <span class="whitespace-nowrap">{{ opcionActual.shortLabel }}</span>
      <i class="bi bi-chevron-down text-[10px] text-gray-500 transition-transform" :class="abierto ? 'rotate-180' : ''"></i>
    </button>

    <div
      v-if="abierto"
      role="listbox"
      class="absolute right-0 mt-1.5 w-40 bg-white rounded-2xl border border-brand-border shadow-xl p-1.5 z-40 space-y-0.5"
    >
      <button
        v-for="opt in OPCIONES_VISTA"
        :key="opt.cols"
        type="button"
        role="option"
        :aria-selected="modelValue === opt.cols"
        :data-testid="`catalogo-view-opt-${opt.cols}`"
        @click="seleccionar(opt.cols)"
        class="w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer"
        :class="
          modelValue === opt.cols
            ? 'bg-brand-primary text-white shadow-xs'
            : 'text-brand-ink hover:bg-brand-surface-alt'
        "
      >
        <span class="flex items-center gap-2">
          <svg v-if="opt.cols === 1" class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <rect x="2" y="2" width="12" height="12" rx="2.2" />
          </svg>
          <svg v-else-if="opt.cols === 2" class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <rect x="1.5" y="2" width="5.5" height="12" rx="1.4" />
            <rect x="9" y="2" width="5.5" height="12" rx="1.4" />
          </svg>
          <svg v-else-if="opt.cols === 3" class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <rect x="1" y="2.5" width="3.8" height="11" rx="1" />
            <rect x="6.1" y="2.5" width="3.8" height="11" rx="1" />
            <rect x="11.2" y="2.5" width="3.8" height="11" rx="1" />
          </svg>
          <svg v-else class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" />
            <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" />
            <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" />
            <rect x="9" y="9" width="5.5" height="5.5" rx="1.2" />
          </svg>
          <span>{{ opt.label }}</span>
        </span>
        <i v-if="modelValue === opt.cols" class="bi bi-check2 text-xs"></i>
      </button>
    </div>
  </div>
</template>
