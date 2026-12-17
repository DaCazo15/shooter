<script setup>
defineProps({
  open: { type: Boolean, default: false },
  disenos: { type: Array, default: () => [] },
  plantillas: { type: Array, default: () => [] }
})

defineEmits(['close', 'load-design', 'load-template', 'delete-design'])
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
    @click.self="$emit('close')"
  >
    <div class="w-full max-w-2xl bg-white rounded-3xl border border-brand-border shadow-2xl overflow-hidden">
      <div class="px-5 py-4 border-b border-brand-border bg-brand-surface flex items-center justify-between">
        <h3 class="text-base font-extrabold text-brand-ink">Plantillas y Diseños Guardados</h3>
        <button
          type="button"
          @click="$emit('close')"
          class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt flex items-center justify-center text-gray-500 cursor-pointer"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="p-5 space-y-6 max-h-[78vh] overflow-y-auto">
        <!-- Plantillas listas -->
        <div>
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-3">
            Plantillas rápidas de Taller
          </h4>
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

        <!-- Mis diseños en Supabase -->
        <div class="pt-4 border-t border-brand-border">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-3">
            Mis diseños guardados ({{ disenos.length }})
          </h4>

          <div v-if="disenos.length === 0" class="py-6 text-center text-xs text-gray-400">
            Aún no has guardado diseños. Crea uno y pulsa "Guardar".
          </div>

          <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              v-for="d in disenos"
              :key="d.id"
              class="p-3 rounded-2xl border border-brand-border bg-white flex items-center justify-between gap-3"
            >
              <button
                type="button"
                @click="$emit('load-design', d)"
                class="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div
                  class="w-11 h-11 rounded-xl border border-brand-border shrink-0"
                  :style="{ backgroundColor: d.fondoColor, backgroundImage: d.fondoGradiente || 'none' }"
                ></div>
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-brand-ink truncate">{{ d.titulo }}</p>
                  <p class="text-[10px] text-gray-500 uppercase">
                    {{ d.formato }} · {{ d.elementos?.length || 0 }} capas
                  </p>
                </div>
              </button>

              <button
                type="button"
                @click="$emit('delete-design', d.id)"
                class="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                aria-label="Eliminar diseño"
              >
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
