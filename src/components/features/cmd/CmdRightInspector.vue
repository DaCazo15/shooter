<script setup>
import { computed } from 'vue'
import { useCmdStore } from '../../../stores/cmdStore'
import CmdBlockEditor from './CmdBlockEditor.vue'
import CmdFooterSettings from './CmdFooterSettings.vue'
import CmdLinktreeSettings from './CmdLinktreeSettings.vue'
import CmdLegalSettings from './CmdLegalSettings.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  seccionId: { type: String, default: 'hero' }
})

defineEmits(['close', 'scroll-preview'])

const cmdStore = useCmdStore()

const bloqueActual = computed(
  () => cmdStore.bloquesWeb.find(b => b.id === props.seccionId) || null
)

const tituloInspector = computed(() => {
  if (props.seccionId === 'footer') return 'Footer de la Web'
  if (props.seccionId === 'linktree') return 'Perfil Linktree'
  if (props.seccionId === 'legal') return 'Términos & Legal'
  return bloqueActual.value?.tipo || 'Editar sección'
})
</script>

<template>
  <div>
    <div
      v-if="open"
      @click="$emit('close')"
      class="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
    ></div>

    <transition name="cmd-slide-right">
      <aside
        v-if="open"
        data-testid="cmd-right-inspector"
        class="fixed inset-y-0 right-0 z-50 w-[88vw] max-w-md bg-white border-l border-brand-border shadow-2xl flex flex-col pt-safe pb-safe"
      >
        <!-- Cabecera -->
        <div class="px-4 py-3.5 border-b border-brand-border bg-brand-surface flex items-center justify-between gap-2">
          <h3 class="text-sm font-extrabold text-brand-ink truncate flex items-center gap-2">
            <i class="bi bi-sliders text-brand-primary"></i>
            <span class="truncate">{{ tituloInspector }}</span>
          </h3>
          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt text-gray-500 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Cerrar inspector"
          >
            <i class="bi bi-x-lg text-sm"></i>
          </button>
        </div>

        <!-- Contenido -->
        <div class="flex-1 overflow-y-auto p-4">
          <CmdBlockEditor v-if="bloqueActual" :bloque-id="bloqueActual.id" />
          <CmdFooterSettings v-else-if="seccionId === 'footer'" />
          <CmdLinktreeSettings v-else-if="seccionId === 'linktree'" />
          <CmdLegalSettings v-else-if="seccionId === 'legal'" />
        </div>

        <!-- Pie -->
        <div class="p-3 border-t border-brand-border bg-brand-surface">
          <button
            type="button"
            @click="$emit('close'); $emit('scroll-preview')"
            class="w-full py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold cursor-pointer"
          >
            Listo · Ver en preview
          </button>
        </div>
      </aside>
    </transition>
  </div>
</template>

<style scoped>
.cmd-slide-right-enter-active,
.cmd-slide-right-leave-active {
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.cmd-slide-right-enter-from,
.cmd-slide-right-leave-to {
  transform: translateX(100%);
}
</style>
