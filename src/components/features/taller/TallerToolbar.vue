<script setup>
import { ref } from 'vue'
import { FORMATOS_TALLER, FONDOS_TALLER } from './tallerConstants'

defineProps({
  formato: { type: String, required: true },
  fondoColor: { type: String, required: true },
  fondoGradiente: { type: String, default: '' },
  catalogo: { type: Array, default: () => [] },
  canUndo: { type: Boolean, default: false }
})

const emit = defineEmits([
  'add-element',
  'upload-image',
  'insert-product',
  'change-format',
  'change-background',
  'undo'
])

const fileInputRef = ref(null)
const catalogoAbierto = ref(false)

const onFileChange = (event) => {
  const file = event.target.files?.[0]
  if (file) {
    emit('upload-image', file)
  }
  event.target.value = ''
}
</script>

<template>
  <aside class="bg-white rounded-3xl border border-brand-border p-4 space-y-5 shadow-xs">
    <div class="flex items-center justify-between">
      <h3 class="text-xs font-extrabold uppercase tracking-wider text-gray-500">Elementos</h3>
      <button
        type="button"
        :disabled="!canUndo"
        @click="$emit('undo')"
        class="px-2.5 py-1 rounded-lg border border-brand-border text-[11px] font-bold text-gray-600 hover:bg-brand-surface-alt disabled:opacity-40 cursor-pointer"
        title="Deshacer último cambio"
      >
        <i class="bi bi-arrow-counterclockwise mr-1"></i>Deshacer
      </button>
    </div>

    <!-- Botones de añadir -->
    <div class="grid grid-cols-2 gap-2">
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
        <span class="text-xs font-bold text-brand-ink">Etiqueta / Precio</span>
      </button>

      <button
        type="button"
        @click="$emit('add-element', 'forma')"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-square-fill text-gray-600 text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Tarjeta / Caja</span>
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
        @click="fileInputRef?.click()"
        class="p-2.5 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 text-left transition cursor-pointer"
      >
        <i class="bi bi-image text-emerald-600 text-base block"></i>
        <span class="text-xs font-bold text-brand-ink">Subir foto</span>
      </button>
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        class="hidden"
        @change="onFileChange"
      />
    </div>

    <!-- Importar producto del catálogo -->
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
          @click="$emit('insert-product', prod)"
          class="w-full flex items-center justify-between gap-2 p-2 rounded-xl border border-brand-border hover:border-brand-primary text-left text-xs transition cursor-pointer"
        >
          <span class="font-bold text-brand-ink truncate">{{ prod.nombre }}</span>
          <span class="font-extrabold text-brand-primary shrink-0">${{ Number(prod.precio_venta ?? prod.precioVenta ?? 0).toFixed(2) }}</span>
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

    <!-- Fondos y degradados -->
    <div class="pt-2 border-t border-brand-border space-y-2">
      <h4 class="text-xs font-extrabold uppercase tracking-wider text-gray-500">Fondo del lienzo</h4>
      <div class="grid grid-cols-4 gap-2">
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
