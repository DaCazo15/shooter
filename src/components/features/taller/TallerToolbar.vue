<script setup>
import { ref } from 'vue'
import { FORMATOS_TALLER, FONDOS_TALLER, COLORES_RAPIDOS } from './tallerConstants'

defineProps({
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

const herramientasAbiertas = ref(false)
const catalogoAbierto = ref(false)
const formatoAbierto = ref(false)
const fondoAbierto = ref(false)

const brushRangeDirty = ref(false)

const onBrushRangeInput = (size) => {
  brushRangeDirty.value = true
  emit('update-brush-size', size)
}

const onBrushRangeRelease = () => {
  if (!brushRangeDirty.value) return
  brushRangeDirty.value = false
  emit('scroll-canvas')
}
</script>

<template>
  <aside class="bg-white rounded-3xl border border-brand-border p-4 space-y-3 shadow-xs">
    <div class="flex items-center justify-between gap-2">
      <button
        type="button"
        @click="herramientasAbiertas = !herramientasAbiertas"
        :aria-expanded="herramientasAbiertas"
        class="flex-1 flex items-center justify-between px-3 py-2 rounded-xl bg-brand-surface-alt hover:bg-brand-primary-soft/50 text-xs font-extrabold uppercase tracking-wider text-brand-ink transition cursor-pointer"
      >
        <span>Herramientas</span>
        <i :class="herramientasAbiertas ? 'bi bi-chevron-up text-brand-primary' : 'bi bi-chevron-down text-brand-primary'"></i>
      </button>

      <button
        type="button"
        :disabled="!canUndo"
        @click="$emit('undo')"
        class="px-2.5 py-2 rounded-xl border border-brand-border text-[11px] font-bold text-gray-600 hover:bg-brand-surface-alt disabled:opacity-40 cursor-pointer shrink-0"
      >
        <i class="bi bi-arrow-counterclockwise mr-1"></i>Deshacer
      </button>
    </div>

    <!-- Botones de añadir elementos (desplegable) -->
    <div v-if="herramientasAbiertas" class="grid grid-cols-2 gap-2 pt-1">
      <button
        type="button"
        @click="$emit('add-element', 'titulo')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-type-h1 text-brand-primary text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Título</span>
      </button>

      <button
        type="button"
        @click="$emit('add-element', 'texto')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-fonts text-brand-primary text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Texto</span>
      </button>

      <button
        type="button"
        @click="$emit('add-element', 'badge')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-tag-fill text-brand-accent text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Etiqueta</span>
      </button>

      <button
        type="button"
        @click="$emit('open-modal', 'stickers')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-stars text-brand-accent text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Stickers SVG</span>
      </button>

      <button
        type="button"
        @click="$emit('add-element', 'forma')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-square-fill text-gray-600 text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Cuadrado</span>
      </button>

      <button
        type="button"
        @click="$emit('add-element', 'circulo')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-circle-fill text-brand-primary-light text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Círculo</span>
      </button>

      <button
        type="button"
        @click="$emit('open-modal', 'url')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-link-45deg text-emerald-600 text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Imagen URL</span>
      </button>

      <button
        type="button"
        @click="$emit('open-modal', 'stock')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-images text-brand-primary text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Banco Fotos</span>
      </button>

      <button
        type="button"
        @click="$emit('open-modal', 'qr')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-qr-code text-brand-ink text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Generar QR</span>
      </button>

      <button
        type="button"
        @click="$emit('toggle-brush')"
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
          @click="$emit('update-brush-size', Math.max(2, brushSize - 2)); $emit('scroll-canvas')"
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
          @click="$emit('update-brush-size', Math.min(32, brushSize + 2)); $emit('scroll-canvas')"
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
          @click="$emit('update-brush-color', col); $emit('scroll-canvas')"
          class="w-5 h-5 rounded-full border cursor-pointer"
          :class="brushColor === col ? 'ring-2 ring-brand-ink ring-offset-1' : 'border-gray-300'"
          :style="{ backgroundColor: col }"
        ></button>
        <input
          type="color"
          :value="brushColor"
          @input="$emit('update-brush-color', $event.target.value)"
          @change="$emit('scroll-canvas')"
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

      <div v-if="catalogoAbierto" class="mt-2 max-h-36 overflow-y-auto space-y-1.5">
        <button
          v-for="prod in catalogo.slice(0, 12)"
          :key="prod.id"
          type="button"
          @click="$emit('insert-product', prod)"
          class="w-full flex items-center justify-between gap-2 p-2 rounded-xl border border-brand-border hover:border-brand-primary text-left text-xs transition cursor-pointer"
        >
          <span class="font-bold text-brand-ink truncate">{{ prod.titulo }}</span>
          <span class="font-extrabold text-brand-primary shrink-0">${{ Number(prod.precio ?? 0).toFixed(2) }}</span>
        </button>
      </div>
    </div>

    <!-- Formato del lienzo (desplegable) -->
    <div class="pt-2 border-t border-brand-border space-y-2">
      <button
        type="button"
        @click="formatoAbierto = !formatoAbierto"
        class="w-full flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-gray-500 hover:text-brand-ink cursor-pointer"
      >
        <span>Formato</span>
        <i :class="formatoAbierto ? 'bi bi-chevron-up' : 'bi bi-chevron-down'"></i>
      </button>
      <div v-if="formatoAbierto" class="grid grid-cols-2 gap-1.5">
        <button
          v-for="fmt in FORMATOS_TALLER"
          :key="fmt.id"
          type="button"
          @click="$emit('change-format', fmt.id)"
          class="px-2.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer"
          :class="formato === fmt.id
            ? 'bg-brand-primary text-white border-brand-primary'
            : 'bg-brand-surface border-brand-border text-gray-600 hover:border-brand-primary'"
        >
          {{ fmt.label }}
        </button>
      </div>
    </div>

    <!-- Fondos y degradados (desplegable) -->
    <div class="pt-2 border-t border-brand-border space-y-2">
      <button
        type="button"
        @click="fondoAbierto = !fondoAbierto"
        class="w-full flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-gray-500 hover:text-brand-ink cursor-pointer"
      >
        <span>Fondo del lienzo</span>
        <i :class="fondoAbierto ? 'bi bi-chevron-up' : 'bi bi-chevron-down'"></i>
      </button>
      <div v-if="fondoAbierto" class="grid grid-cols-4 gap-2">
        <button
          v-for="f in FONDOS_TALLER"
          :key="f.id"
          type="button"
          @click="$emit('change-background', { color: f.color, gradiente: f.gradiente })"
          :title="f.label"
          class="h-8 rounded-xl border transition cursor-pointer"
          :class="fondoColor === f.color && fondoGradiente === f.gradiente
            ? 'ring-2 ring-brand-primary ring-offset-1 border-brand-primary'
            : 'border-brand-border'"
          :style="{ backgroundColor: f.color, backgroundImage: f.gradiente || 'none' }"
        ></button>
      </div>
    </div>
  </aside>
</template>
