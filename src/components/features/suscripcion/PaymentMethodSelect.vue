<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PaymentBrandLogo from './PaymentBrandLogo.vue'

const props = defineProps({
  modelValue: {
    type: String,
    required: true
  },
  options: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['update:modelValue'])

const rootRef = ref(null)
const isOpen = ref(false)

const selectedOption = computed(
  () => props.options.find((item) => item.id === props.modelValue) || props.options[0]
)

const toggleOpen = () => {
  isOpen.value = !isOpen.value
}

const selectOption = (opt) => {
  emit('update:modelValue', opt.id)
  isOpen.value = false
}

const onDocumentClick = (event) => {
  if (!isOpen.value || !rootRef.value) return
  if (!rootRef.value.contains(event.target)) {
    isOpen.value = false
  }
}

const onKeyDown = (event) => {
  if (event.key === 'Escape') isOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <div ref="rootRef" class="relative w-full">
    <label class="block text-[11px] font-bold text-gray-500 mb-1.5">
      Método de pago
    </label>

    <!-- Selector principal personalizado -->
    <button
      type="button"
      data-testid="payment-method-select-trigger"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="toggleOpen"
      class="w-full text-left px-3.5 py-2.5 rounded-2xl border bg-white transition flex items-center justify-between gap-3 cursor-pointer"
      :class="isOpen ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-brand-border hover:bg-brand-surface-alt'"
    >
      <div class="flex items-center gap-3 min-w-0">
        <PaymentBrandLogo :brand="selectedOption.brand" />
        <div class="min-w-0">
          <span class="block text-sm font-extrabold text-brand-ink truncate">{{ selectedOption.nombre }}</span>
          <span class="block text-[11px] text-gray-500 truncate">{{ selectedOption.subtitulo }}</span>
        </div>
      </div>

      <i
        class="bi bi-chevron-down text-gray-500 text-xs transition-transform shrink-0"
        :class="isOpen ? 'rotate-180 text-brand-primary' : ''"
      ></i>
    </button>

    <!-- Lista desplegable limitada exactamente a 3 filas visibles con scroll interno -->
    <div
      v-if="isOpen"
      role="listbox"
      data-testid="payment-method-listbox"
      class="mt-1.5 w-full rounded-2xl border border-brand-border bg-white shadow-lg max-h-[192px] overflow-y-auto divide-y divide-brand-surface"
    >
      <button
        v-for="opt in options"
        :key="opt.id"
        type="button"
        role="option"
        :aria-selected="opt.id === modelValue"
        :data-testid="`payment-method-${opt.id}`"
        @click="selectOption(opt)"
        class="w-full h-[64px] text-left px-3.5 flex items-center justify-between gap-3 transition cursor-pointer"
        :class="opt.id === modelValue ? 'bg-brand-primary-soft/35' : 'hover:bg-brand-surface-alt'"
      >
        <div class="flex items-center gap-3 min-w-0">
          <PaymentBrandLogo :brand="opt.brand" />
          <div class="min-w-0">
            <span class="block text-xs sm:text-sm font-extrabold text-brand-ink truncate">{{ opt.nombre }}</span>
            <span class="block text-[11px] text-gray-500 truncate">{{ opt.subtitulo }}</span>
          </div>
        </div>

        <span
          class="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
          :class="opt.id === modelValue
            ? 'bg-brand-primary border-brand-primary text-white'
            : 'border-gray-300 bg-brand-surface'"
        >
          <i v-if="opt.id === modelValue" class="bi bi-check text-xs font-bold"></i>
        </span>
      </button>
    </div>
  </div>
</template>
