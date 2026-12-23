<script setup>
defineProps({
  offline: {
    type: Boolean,
    default: false
  }
})

defineEmits(['open-web', 'open-linktree'])
</script>

<template>
  <div class="flex items-center gap-3">
    <button
      type="button"
      :aria-disabled="offline"
      @click="$emit('open-web')"
      class="hidden sm:inline-flex h-10 items-center gap-2 px-4 rounded-full text-xs font-semibold border transition focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
      :class="offline
        ? 'bg-zinc-700/70 text-zinc-400 border-zinc-600 grayscale'
        : 'bg-brand-ink-soft hover:bg-brand-ink-border text-brand-surface border-brand-ink-border'"
      :title="offline ? 'Requiere conexión a internet' : 'Abrir tu vitrina web en una pestaña nueva'"
    >
      <i :class="offline ? 'bi bi-wifi-off text-zinc-400' : 'bi bi-globe text-brand-primary-light'"></i>
      <span>Ver Mi Web</span>
    </button>

    <button
      type="button"
      :aria-disabled="offline"
      @click="$emit('open-linktree')"
      class="hidden md:inline-flex h-10 items-center gap-2 px-4 rounded-full text-xs font-semibold border transition focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
      :class="offline
        ? 'bg-zinc-700/70 text-zinc-400 border-zinc-600 grayscale'
        : 'bg-brand-ink-soft hover:bg-brand-ink-border text-brand-surface border-brand-ink-border'"
      :title="offline ? 'Requiere conexión a internet' : 'Abrir tu perfil Linktree'"
    >
      <i :class="offline ? 'bi bi-wifi-off text-zinc-400' : 'bi bi-diagram-2 text-brand-primary-light'"></i>
      <span>Ver Linktree</span>
    </button>

    <div class="hidden sm:block h-6 w-px bg-brand-ink-border mx-1"></div>
  </div>
</template>
