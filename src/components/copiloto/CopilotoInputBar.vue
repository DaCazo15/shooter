<script setup>
defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  disabled: {
    type: Boolean,
    default: false
  },
  offline: {
    type: Boolean,
    default: false
  }
})

defineEmits(['update:modelValue', 'submit'])
</script>

<template>
  <div class="p-4 bg-white border-t border-brand-border shrink-0">
    <form @submit.prevent="$emit('submit')" class="relative">
      <div
        class="border border-brand-border rounded-2xl transition-all shadow-xs flex items-center p-1.5 pr-2"
        :class="offline
          ? 'bg-zinc-100 opacity-60'
          : 'bg-brand-surface focus-within:ring-2 focus-within:ring-brand-primary focus-within:border-transparent'"
      >
        <input
          :value="modelValue"
          @input="$emit('update:modelValue', $event.target.value)"
          type="text"
          :placeholder="offline ? 'Requiere conexión a internet...' : 'Hazle una consulta a wanter AI...'"
          :disabled="disabled"
          class="w-full px-3 py-2 text-xs bg-transparent focus:outline-none placeholder-gray-400 font-medium disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          :disabled="!modelValue.trim() || disabled"
          class="w-8 h-8 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white transition disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center shadow-xs shrink-0"
          title="Enviar mensaje"
        >
          <i class="bi bi-arrow-up text-sm font-bold"></i>
        </button>
      </div>
    </form>

    <p class="text-[10px] text-gray-400 text-center mt-2">
      Considera siempre una segunda opinión.
    </p>
  </div>
</template>
