<script setup>
defineProps({
  abierto: {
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
      aria-label="Abrir Wanter Copilot IA"
      class="group relative flex items-center gap-3 px-4 py-3 bg-brand-ink hover:bg-brand-ink-soft text-brand-surface rounded-full shadow-2xl hover:shadow-brand-primary/20 transition-all duration-300 transform hover:scale-[1.03] border border-brand-ink-border/80"
      title="Abrir Wanter Copilot IA"
    >
      <div class="w-9 h-9 rounded-full bg-brand-surface p-0.5 flex items-center justify-center shadow-md group-hover:scale-105 transition duration-300 shrink-0 overflow-hidden">
        <img src="/images/3d/mascot-copilot.jpg" alt="Wanter Copilot" class="w-full h-full object-cover rounded-full" />
      </div>

      <div class="text-left pr-1 hidden sm:block">
        <div class="flex items-center gap-1.5">
          <span class="text-xs font-bold font-serif-title tracking-wide text-brand-surface">Wanter Copilot</span>
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
        </div>
        <span class="block text-[10px] text-brand-primary-light font-medium tracking-tight">
          Asesor IA
        </span>
      </div>
    </button>
  </div>
</template>
