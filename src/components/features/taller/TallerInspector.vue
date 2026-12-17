<script setup>
import { FUENTES_TALLER, COLORES_RAPIDOS } from './tallerConstants'

defineProps({
  elemento: { type: Object, default: null },
  tituloDiseno: { type: String, default: '' }
})

const emit = defineEmits([
  'update-title',
  'update-element',
  'commit-history',
  'duplicate',
  'move-layer',
  'delete'
])

const setField = (patch) => {
  emit('commit-history')
  emit('update-element', patch)
}
</script>

<template>
  <aside class="bg-white rounded-3xl border border-brand-border p-4 space-y-4 shadow-xs">
    <div>
      <label class="block text-[11px] font-extrabold uppercase tracking-wider text-gray-500 mb-1">
        Nombre del diseño
      </label>
      <input
        :value="tituloDiseno"
        @input="$emit('update-title', $event.target.value)"
        type="text"
        class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-bold text-brand-ink"
      />
    </div>

    <div v-if="!elemento" class="py-10 text-center text-gray-400 border-t border-brand-border">
      <i class="bi bi-cursor text-2xl block mb-2"></i>
      <p class="text-xs font-semibold">
        Toca un elemento en el lienzo para editar texto, colores, rotación o capas.
      </p>
    </div>

    <div v-else class="space-y-4 pt-3 border-t border-brand-border">
      <div class="flex items-center justify-between">
        <span class="text-xs font-extrabold uppercase tracking-wider text-brand-primary">
          Capa: {{ elemento.tipo }}
        </span>
        <div class="flex items-center gap-1">
          <button
            type="button"
            @click="$emit('move-layer', 'down')"
            title="Enviar atrás"
            class="p-1.5 rounded-lg border border-brand-border text-xs hover:bg-brand-surface-alt cursor-pointer"
          >
            <i class="bi bi-layer-backward"></i>
          </button>
          <button
            type="button"
            @click="$emit('move-layer', 'up')"
            title="Traer adelante"
            class="p-1.5 rounded-lg border border-brand-border text-xs hover:bg-brand-surface-alt cursor-pointer"
          >
            <i class="bi bi-layer-forward"></i>
          </button>
          <button
            type="button"
            @click="$emit('duplicate')"
            title="Duplicar"
            class="p-1.5 rounded-lg border border-brand-border text-xs hover:bg-brand-surface-alt cursor-pointer"
          >
            <i class="bi bi-copy"></i>
          </button>
          <button
            type="button"
            @click="$emit('delete')"
            title="Eliminar"
            class="p-1.5 rounded-lg border border-rose-200 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>

      <!-- Texto editable -->
      <div v-if="elemento.tipo === 'texto' || elemento.tipo === 'badge'" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Contenido</label>
          <textarea
            :value="elemento.contenido"
            @input="$emit('update-element', { contenido: $event.target.value })"
            rows="2"
            class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-semibold"
          ></textarea>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Tipografía</label>
            <select
              :value="elemento.fontFamily"
              @change="setField({ fontFamily: $event.target.value })"
              class="w-full px-2 py-2 rounded-xl border border-brand-border text-xs font-bold"
            >
              <option v-for="f in FUENTES_TALLER" :key="f.id" :value="f.id">
                {{ f.label }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">
              Tamaño ({{ elemento.fontSize }}px)
            </label>
            <input
              type="range"
              min="10"
              max="54"
              :value="elemento.fontSize"
              @input="$emit('update-element', { fontSize: Number($event.target.value) })"
              class="w-full accent-brand-primary"
            />
          </div>
        </div>

        <div class="flex items-center justify-between gap-2">
          <div class="flex gap-1">
            <button
              v-for="al in ['left', 'center', 'right']"
              :key="al"
              type="button"
              @click="setField({ align: al })"
              class="px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer"
              :class="elemento.align === al ? 'bg-brand-primary text-white border-brand-primary' : 'border-brand-border'"
            >
              <i :class="`bi bi-text-${al}`"></i>
            </button>
          </div>
          <button
            type="button"
            @click="setField({ fontWeight: elemento.fontWeight === 'bold' ? 'normal' : 'bold' })"
            class="px-3 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer"
            :class="elemento.fontWeight === 'bold' ? 'bg-brand-ink text-white border-brand-ink' : 'border-brand-border'"
          >
            Negrita
          </button>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Color de texto</label>
          <div class="flex flex-wrap gap-1.5 items-center">
            <button
              v-for="col in COLORES_RAPIDOS"
              :key="`txt_${col}`"
              type="button"
              @click="setField({ color: col })"
              class="w-6 h-6 rounded-full border cursor-pointer"
              :class="elemento.color === col ? 'ring-2 ring-brand-primary ring-offset-1' : 'border-gray-300'"
              :style="{ backgroundColor: col }"
            ></button>
            <input
              type="color"
              :value="elemento.color"
              @input="$emit('update-element', { color: $event.target.value })"
              class="w-7 h-6 rounded cursor-pointer border-0"
            />
          </div>
        </div>
      </div>

      <!-- Relleno / Fondo de elemento -->
      <div>
        <div class="flex items-center justify-between mb-1">
          <label class="text-xs font-bold text-gray-600">Color de fondo / caja</label>
          <button
            type="button"
            @click="setField({ bgColor: 'transparent' })"
            class="text-[11px] font-bold text-gray-500 hover:underline cursor-pointer"
          >
            Sin fondo
          </button>
        </div>
        <div class="flex flex-wrap gap-1.5 items-center">
          <button
            v-for="col in COLORES_RAPIDOS"
            :key="`bg_${col}`"
            type="button"
            @click="setField({ bgColor: col })"
            class="w-6 h-6 rounded-full border cursor-pointer"
            :class="elemento.bgColor === col ? 'ring-2 ring-brand-primary ring-offset-1' : 'border-gray-300'"
            :style="{ backgroundColor: col }"
          ></button>
        </div>
      </div>

      <!-- Bordes, opacidad y rotación -->
      <div class="grid grid-cols-1 gap-2.5 pt-2 border-t border-brand-border">
        <div>
          <label class="flex justify-between text-[11px] font-bold text-gray-600">
            <span>Bordes redondeados</span>
            <span>{{ elemento.borderRadius }}px</span>
          </label>
          <input
            type="range"
            min="0"
            max="120"
            :value="elemento.borderRadius"
            @input="$emit('update-element', { borderRadius: Number($event.target.value) })"
            class="w-full accent-brand-primary"
          />
        </div>

        <div>
          <label class="flex justify-between text-[11px] font-bold text-gray-600">
            <span>Opacidad</span>
            <span>{{ elemento.opacity ?? 100 }}%</span>
          </label>
          <input
            type="range"
            min="15"
            max="100"
            :value="elemento.opacity ?? 100"
            @input="$emit('update-element', { opacity: Number($event.target.value) })"
            class="w-full accent-brand-primary"
          />
        </div>

        <div>
          <label class="flex justify-between text-[11px] font-bold text-gray-600">
            <span>Rotación</span>
            <span>{{ elemento.rotation || 0 }}°</span>
          </label>
          <input
            type="range"
            min="-45"
            max="45"
            :value="elemento.rotation || 0"
            @input="$emit('update-element', { rotation: Number($event.target.value) })"
            class="w-full accent-brand-primary"
          />
        </div>
      </div>
    </div>
  </aside>
</template>
