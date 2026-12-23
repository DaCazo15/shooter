<script setup>
import { ref } from 'vue'
import { FORMATOS_TALLER, FONDOS_TALLER, COLORES_RAPIDOS } from './tallerConstants'
import { useOfflineSync } from '../../../composables/useOfflineSync'

const { isOnline } = useOfflineSync()

defineProps({
  open: { type: Boolean, default: false },
  formato: { type: String, required: true },
  fondoColor: { type: String, required: true },
  fondoGradiente: { type: String, default: '' },
  catalogo: { type: Array, default: () => [] },
  canUndo: { type: Boolean, default: false },
  brushActive: { type: Boolean, default: false },
  brushSize: { type: Number, default: 6 },
  brushColor: { type: String, default: '#C96A3B' }
})

const emit = defineEmits([
  'close',
  'add-element',
  'open-modal',
  'insert-product',
  'change-format',
  'change-background',
  'undo',
  'toggle-brush',
  'update-brush-size',
  'update-brush-color',
  'scroll-canvas'
])

const catalogoAbierto = ref(false)
const brushRangeDirty = ref(false)

const pickAndClose = (eventName, payload) => {
  emit(eventName, payload)
  emit('close')
}

const onBrushRangeInput = (size) => {
  brushRangeDirty.value = true
  emit('update-brush-size', size)
}

const onBrushRangeRelease = () => {
  if (!brushRangeDirty.value) return
  brushRangeDirty.value = false
  emit('scroll-canvas')
  emit('close')
}
</script>

<template>
  <div>
    <div
      v-if="open"
      @click="$emit('close')"
      class="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
    ></div>

    <transition name="taller-slide-left">
      <aside
        v-if="open"
        aria-label="Herramientas del taller"
        data-testid="taller-tools-sidebar"
        class="fixed inset-y-0 left-0 z-50 w-76 sm:w-84 bg-white shadow-2xl border-r border-brand-border flex flex-col overflow-hidden"
      >
        <div class="px-4 py-3.5 border-b border-brand-border flex items-center justify-between bg-brand-surface shrink-0">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-brand-ink flex items-center gap-2">
            <i class="bi bi-tools text-brand-primary"></i>
            <span>Herramientas</span>
          </h3>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="!canUndo"
              @click="$emit('undo')"
              class="px-2.5 py-1 rounded-lg border border-brand-border bg-white text-[11px] font-bold text-gray-600 hover:bg-brand-surface-alt disabled:opacity-40 cursor-pointer"
            >
              <i class="bi bi-arrow-counterclockwise mr-1"></i>Deshacer
            </button>
            <button
              type="button"
              @click="$emit('close')"
              aria-label="Cerrar herramientas"
              class="p-1.5 rounded-lg text-gray-400 hover:text-brand-ink hover:bg-white cursor-pointer"
            >
              <i class="bi bi-x-lg text-xs"></i>
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-4">
          <!-- Botones de añadir elementos -->
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              @click="pickAndClose('add-element', 'titulo')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-type-h1 text-brand-primary text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Título</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('add-element', 'texto')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-fonts text-brand-primary text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Texto</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('add-element', 'badge')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-tag-fill text-brand-accent text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Etiqueta</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('open-modal', 'stickers')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-stars text-brand-accent text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Stickers SVG</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('add-element', 'forma')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-square-fill text-gray-600 text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Cuadrado</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('add-element', 'circulo')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-circle-fill text-brand-primary-light text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Círculo</span>
            </button>

            <button
              type="button"
              :aria-disabled="!isOnline"
              @click="pickAndClose('open-modal', 'url')"
              class="p-2.5 rounded-2xl border text-left transition cursor-pointer"
              :class="!isOnline
                ? 'bg-zinc-100 border-zinc-200 text-zinc-400 grayscale'
                : 'border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50'"
              :title="!isOnline ? 'Requiere conexión a internet' : 'Insertar imagen por URL'"
            >
              <i :class="!isOnline ? 'bi bi-wifi-off text-zinc-400 text-base block' : 'bi bi-link-45deg text-emerald-600 text-base block'"></i>
              <span class="text-xs font-bold" :class="!isOnline ? 'text-zinc-400' : 'text-brand-ink'">Imagen URL</span>
            </button>

            <button
              type="button"
              :aria-disabled="!isOnline"
              @click="pickAndClose('open-modal', 'stock')"
              class="p-2.5 rounded-2xl border text-left transition cursor-pointer"
              :class="!isOnline
                ? 'bg-zinc-100 border-zinc-200 text-zinc-400 grayscale'
                : 'border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50'"
              :title="!isOnline ? 'Requiere conexión a internet' : 'Banco de imágenes públicas'"
            >
              <i :class="!isOnline ? 'bi bi-wifi-off text-zinc-400 text-base block' : 'bi bi-images text-brand-primary text-base block'"></i>
              <span class="text-xs font-bold" :class="!isOnline ? 'text-zinc-400' : 'text-brand-ink'">Banco Fotos</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('open-modal', 'qr')"
              class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
            >
              <i class="bi bi-qr-code text-brand-ink text-base block"></i>
              <span class="text-xs font-bold text-brand-ink">Generar QR</span>
            </button>

            <button
              type="button"
              @click="pickAndClose('toggle-brush')"
              class="p-2.5 rounded-2xl border text-left transition cursor-pointer"
              :class="brushActive
                ? 'bg-brand-accent text-white border-brand-accent shadow-xs'
                : 'border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-brand-ink'"
            >
              <i class="bi bi-brush-fill text-base block"></i>
              <span class="text-xs font-bold">{{ brushActive ? 'Pincel ON' : 'Pincel' }}</span>
            </button>
          </div>

          <!-- Controles de pincel -->
          <div v-if="brushActive" class="p-3 rounded-2xl bg-brand-accent-soft border border-brand-accent/30 space-y-2.5">
            <div class="flex items-center justify-between text-[11px] font-bold text-brand-ink">
              <span>Radio del pincel</span>
              <span>{{ brushSize }} px</span>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="$emit('update-brush-size', Math.max(2, brushSize - 2)); $emit('scroll-canvas'); $emit('close')"
                class="w-7 h-7 rounded-lg bg-white border border-brand-border font-extrabold cursor-pointer"
              >
                -
              </button>
              <input
                type="range"
                min="2"
                max="32"
                :value="brushSize"
                @input="onBrushRangeInput(Number($event.target.value))"
                @change="onBrushRangeRelease"
                @pointerup="onBrushRangeRelease"
                @touchend="onBrushRangeRelease"
                class="flex-1 accent-brand-accent"
              />
              <button
                type="button"
                @click="$emit('update-brush-size', Math.min(32, brushSize + 2)); $emit('scroll-canvas'); $emit('close')"
                class="w-7 h-7 rounded-lg bg-white border border-brand-border font-extrabold cursor-pointer"
              >
                +
              </button>
            </div>
            <div class="flex flex-wrap gap-1.5 items-center">
              <button
                v-for="col in COLORES_RAPIDOS"
                :key="`br_${col}`"
                type="button"
                @click="$emit('update-brush-color', col); $emit('scroll-canvas'); $emit('close')"
                class="w-5 h-5 rounded-full border cursor-pointer"
                :class="brushColor === col ? 'ring-2 ring-brand-ink ring-offset-1' : 'border-gray-300'"
                :style="{ backgroundColor: col }"
              ></button>
              <input
                type="color"
                :value="brushColor"
                @input="$emit('update-brush-color', $event.target.value)"
                @change="$emit('scroll-canvas'); $emit('close')"
                class="w-6 h-5 rounded border-0 cursor-pointer"
              />
            </div>
          </div>

          <!-- Insertar desde Catálogo -->
          <div v-if="catalogo.length > 0" class="pt-2 border-t border-brand-border">
            <button
              type="button"
              @click="catalogoAbierto = !catalogoAbierto"
              class="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-surface-alt text-xs font-bold text-brand-ink hover:bg-brand-primary-soft transition cursor-pointer"
            >
              <span><i class="bi bi-grid-fill text-brand-primary mr-1.5"></i>Insertar del Catálogo</span>
              <i :class="catalogoAbierto ? 'bi bi-chevron-up' : 'bi bi-chevron-down'"></i>
            </button>

            <div v-if="catalogoAbierto" class="mt-2 max-h-40 overflow-y-auto space-y-1.5">
              <button
                v-for="prod in catalogo.slice(0, 12)"
                :key="prod.id"
                type="button"
                @click="pickAndClose('insert-product', prod)"
                class="w-full flex items-center justify-between gap-2 p-2 rounded-xl border border-brand-border hover:border-brand-primary text-left text-xs transition cursor-pointer"
              >
                <span class="font-bold text-brand-ink truncate">{{ prod.titulo }}</span>
                <span class="font-extrabold text-brand-primary shrink-0">${{ Number(prod.precio ?? 0).toFixed(2) }}</span>
              </button>
            </div>
          </div>

          <!-- Formato del lienzo -->
          <div class="pt-2 border-t border-brand-border space-y-2">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-gray-500">Formato</h4>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                v-for="fmt in FORMATOS_TALLER"
                :key="fmt.id"
                type="button"
                @click="pickAndClose('change-format', fmt.id)"
                class="px-2.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer"
                :class="formato === fmt.id
                  ? 'bg-brand-primary text-white border-brand-primary'
                  : 'bg-brand-surface border-brand-border text-gray-600 hover:border-brand-primary'"
              >
                {{ fmt.label }}
              </button>
            </div>
          </div>

          <!-- Fondos y degradados -->
          <div class="pt-2 border-t border-brand-border space-y-2">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-gray-500">Fondo del lienzo</h4>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="f in FONDOS_TALLER"
                :key="f.id"
                type="button"
                @click="pickAndClose('change-background', { color: f.color, gradiente: f.gradiente })"
                :title="f.label"
                class="h-8 rounded-xl border transition cursor-pointer"
                :class="fondoColor === f.color && fondoGradiente === f.gradiente
                  ? 'ring-2 ring-brand-primary ring-offset-1 border-brand-primary'
                  : 'border-brand-border'"
                :style="{ backgroundColor: f.color, backgroundImage: f.gradiente || 'none' }"
              ></button>
            </div>
          </div>
        </div>
      </aside>
    </transition>
  </div>
</template>

<style scoped>
.taller-slide-left-enter-active,
.taller-slide-left-leave-active {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
}

.taller-slide-left-enter-from,
.taller-slide-left-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}
</style>
