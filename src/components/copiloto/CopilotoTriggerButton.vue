<script setup>
const mascotCopilotImg = '/images/3d/mascot-copilot.jpg'

defineProps({
  abierto: {
    type: Boolean,
    default: false
  },
  offline: {
    type: Boolean,
    default: false
  }
})

defineEmits(['toggle'])
</script>

<template>
  <div class="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40">
    <button
      @click="$emit('toggle')"
      type="button"
      :aria-expanded="abierto"
      :aria-disabled="offline && !abierto"
      aria-label="Abrir wanter AI IA"
      class="group relative flex items-center gap-3 px-4 py-3 rounded-full shadow-2xl transition-all duration-300 border cursor-pointer"
      :class="offline
        ? 'bg-zinc-300 text-zinc-600 border-zinc-400 grayscale'
        : 'bg-brand-ink hover:bg-brand-ink-soft text-brand-surface hover:shadow-brand-primary/20 transform hover:scale-[1.03] border-brand-ink-border/80'"
      :title="offline ? 'Requiere conexión a internet' : 'Abrir wanter AI IA'"
    >
      <div class="w-9 h-9 rounded-full bg-brand-surface p-0.5 flex items-center justify-center shadow-md group-hover:scale-105 transition duration-300 shrink-0 overflow-hidden">
        <img :src="mascotCopilotImg" alt="wanter AI" class="w-full h-full object-cover rounded-full" />
      </div>

      <div class="text-left pr-1 hidden sm:block">
        <div class="flex items-center gap-1.5">
          <span
            class="text-xs font-bold font-serif-title tracking-wide"
            :class="offline ? 'text-zinc-700' : 'text-brand-surface'"
          >wanter AI</span>
          <i v-if="offline" class="bi bi-wifi-off text-[10px] text-zinc-500"></i>
          <span v-else class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
        </div>
        <span
          class="block text-[10px] font-medium tracking-tight"
          :class="offline ? 'text-zinc-500' : 'text-brand-primary-light'"
        >
          {{ offline ? 'Sin conexión' : 'Asesor IA' }}
        </span>
      </div>
    </button>
  </div>
</template>
