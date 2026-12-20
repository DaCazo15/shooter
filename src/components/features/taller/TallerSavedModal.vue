<script setup>
defineProps({
  open: { type: Boolean, default: false },
  plantillas: { type: Array, default: () => [] }
})

defineEmits(['close', 'load-template'])
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 pt-safe pb-safe"
    @click.self="$emit('close')"
  >
    <div class="w-full max-w-xl bg-white rounded-3xl border border-brand-border shadow-2xl overflow-hidden">
      <div class="px-5 py-4 border-b border-brand-border bg-brand-surface flex items-center justify-between">
        <h3 class="text-base font-extrabold text-brand-ink">Plantillas de Taller</h3>
        <button
          type="button"
          @click="$emit('close')"
          class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt flex items-center justify-center text-gray-500 cursor-pointer"
          aria-label="Cerrar plantillas"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
        <p class="text-xs text-gray-500">
          Elige una base rápida para personalizar y descargar directo en PNG o PDF sin consumir espacio en base de datos.
        </p>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            v-for="tpl in plantillas"
            :key="tpl.key"
            type="button"
            @click="$emit('load-template', tpl)"
            class="p-3.5 rounded-2xl border border-brand-border hover:border-brand-primary bg-brand-surface/70 text-left flex items-center gap-3 transition cursor-pointer"
          >
            <div
              class="w-12 h-12 rounded-xl border border-brand-border shrink-0"
              :style="{ backgroundColor: tpl.fondoColor, backgroundImage: tpl.fondoGradiente || 'none' }"
            ></div>
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-brand-ink truncate">{{ tpl.titulo }}</p>
              <p class="text-[11px] text-gray-500 uppercase">{{ tpl.formato }}</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
