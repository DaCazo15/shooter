<script setup>
defineEmits(['open-web', 'open-linktree'])
</script>

<template>
  <div class="flex items-center gap-3">
    <button
      type="button"
      @click="$emit('open-web')"
      class="hidden sm:inline-flex h-10 items-center gap-2 px-4 rounded-full bg-brand-ink-soft hover:bg-brand-ink-border text-brand-surface text-xs font-semibold border border-brand-ink-border transition focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
      title="Abrir tu vitrina web en una pestaña nueva"
    >
      <i class="bi bi-globe text-brand-primary-light"></i>
      <span>Ver Mi Web</span>
    </button>

    <button
      type="button"
      @click="$emit('open-linktree')"
      class="hidden md:inline-flex h-10 items-center gap-2 px-4 rounded-full bg-brand-ink-soft hover:bg-brand-ink-border text-brand-surface text-xs font-semibold border border-brand-ink-border transition focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
      title="Abrir tu perfil Linktree"
    >
      <i class="bi bi-diagram-2 text-brand-primary-light"></i>
      <span>Ver Linktree</span>
    </button>

    <div class="hidden sm:block h-6 w-px bg-brand-ink-border mx-1"></div>
  </div>
</template>
