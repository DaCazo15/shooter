<script setup>
import { ref, computed } from 'vue'
import { FUENTES_TALLER, COLORES_RAPIDOS, FORMATOS_TALLER, TIPOS_RECORTE } from './tallerConstants'

const props = defineProps({
  open: { type: Boolean, default: false },
  elemento: { type: Object, default: null },
  formato: { type: String, default: 'post' }
})

const emit = defineEmits([
  'close',
  'update-element',
  'commit-history',
  'duplicate',
  'move-layer',
  'delete',
  'scroll-canvas'
])

const rangeDirty = ref(false)

const fmt = computed(
  () => FORMATOS_TALLER.find(f => f.id === props.formato) || FORMATOS_TALLER[0]
)

const widthPx = computed(() =>
  props.elemento ? Math.round((Number(props.elemento.width) / 100) * fmt.value.width) : 0
)
const heightPx = computed(() =>
  props.elemento ? Math.round((Number(props.elemento.height) / 100) * fmt.value.height) : 0
)
const xPx = computed(() =>
  props.elemento ? Math.round((Number(props.elemento.x) / 100) * fmt.value.width) : 0
)
const yPx = computed(() =>
  props.elemento ? Math.round((Number(props.elemento.y) / 100) * fmt.value.height) : 0
)

const setDimPx = (axis, rawPx) => {
  const px = Number(rawPx)
  if (!Number.isFinite(px)) return
  const total = axis === 'width' || axis === 'x' ? fmt.value.width : fmt.value.height
  const pct = Math.round(((px / total) * 100) * 10) / 10
  emit('update-element', {
    [axis]: axis === 'width' || axis === 'height' ? Math.max(4, Math.min(100, pct)) : Math.max(-20, Math.min(95, pct))
  })
}

const setField = (patch) => {
  emit('commit-history')
  emit('update-element', patch)
  emit('scroll-canvas')
  emit('close')
}

const applyAndClose = (eventName, payload) => {
  emit(eventName, payload)
  emit('close')
}

const onRangeInput = (patch) => {
  rangeDirty.value = true
  emit('update-element', patch)
}

const onRangeRelease = () => {
  if (!rangeDirty.value) return
  rangeDirty.value = false
  emit('scroll-canvas')
  emit('close')
}
</script>

<template>
  <div>
    <div
      v-if="open && elemento"
      @click="$emit('close')"
      class="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
    ></div>

    <transition name="taller-slide-right">
      <aside
        v-if="open && elemento"
        aria-label="Propiedades de capa"
        data-testid="taller-layer-sidebar"
        class="fixed inset-y-0 right-0 z-50 w-80 sm:w-96 bg-white shadow-2xl border-l border-brand-border flex flex-col overflow-hidden"
      >
        <div class="px-4 py-3.5 border-b border-brand-border flex items-center justify-between gap-2 bg-brand-surface shrink-0">
          <span class="text-xs font-extrabold uppercase tracking-wider text-brand-primary truncate">
            Capa: {{ elemento.tipo }}
          </span>

          <div class="flex items-center gap-1 shrink-0">
            <button
              type="button"
              @click="applyAndClose('move-layer', 'down')"
              title="Enviar atrás"
              class="p-1.5 rounded-lg border border-brand-border bg-white text-xs hover:bg-brand-surface-alt cursor-pointer"
            >
              <i class="bi bi-layer-backward"></i>
            </button>
            <button
              type="button"
              @click="applyAndClose('move-layer', 'up')"
              title="Traer adelante"
              class="p-1.5 rounded-lg border border-brand-border bg-white text-xs hover:bg-brand-surface-alt cursor-pointer"
            >
              <i class="bi bi-layer-forward"></i>
            </button>
            <button
              type="button"
              @click="applyAndClose('duplicate')"
              title="Duplicar"
              class="p-1.5 rounded-lg border border-brand-border bg-white text-xs hover:bg-brand-surface-alt cursor-pointer"
            >
              <i class="bi bi-copy"></i>
            </button>
            <button
              type="button"
              @click="applyAndClose('delete')"
              title="Eliminar"
              class="p-1.5 rounded-lg border border-rose-200 bg-white text-xs text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <i class="bi bi-trash"></i>
            </button>
            <button
              type="button"
              @click="$emit('close')"
              aria-label="Cerrar propiedades"
              class="p-1.5 rounded-lg text-gray-400 hover:text-brand-ink hover:bg-white cursor-pointer ml-1"
            >
              <i class="bi bi-x-lg text-xs"></i>
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-4 space-y-4">
          <!-- Medidas y Posición exactas (px) -->
          <div class="p-3 rounded-2xl bg-brand-surface border border-brand-border space-y-2">
            <p class="text-[11px] font-extrabold text-gray-600 uppercase">Medidas y posición (px)</p>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[10px] font-bold text-gray-500">Ancho</label>
                <input
                  type="number"
                  min="30"
                  :max="fmt.width"
                  :value="widthPx"
                  @input="setDimPx('width', $event.target.value)"
                  @change="$emit('scroll-canvas'); $emit('close')"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                />
              </div>
              <div>
                <label class="text-[10px] font-bold text-gray-500">Alto</label>
                <input
                  type="number"
                  min="30"
                  :max="fmt.height"
                  :value="heightPx"
                  @input="setDimPx('height', $event.target.value)"
                  @change="$emit('scroll-canvas'); $emit('close')"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                />
              </div>
              <div>
                <label class="text-[10px] font-bold text-gray-500">Posición X</label>
                <input
                  type="number"
                  :value="xPx"
                  @input="setDimPx('x', $event.target.value)"
                  @change="$emit('scroll-canvas'); $emit('close')"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                />
              </div>
              <div>
                <label class="text-[10px] font-bold text-gray-500">Posición Y</label>
                <input
                  type="number"
                  :value="yPx"
                  @input="setDimPx('y', $event.target.value)"
                  @change="$emit('scroll-canvas'); $emit('close')"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                />
              </div>
            </div>
          </div>

          <!-- Texto editable -->
          <div v-if="elemento.tipo === 'texto' || elemento.tipo === 'badge'" class="space-y-3">
            <div>
              <label class="block text-xs font-bold text-gray-600 mb-1">Contenido</label>
              <textarea
                :value="elemento.contenido"
                @input="$emit('update-element', { contenido: $event.target.value })"
                @change="$emit('scroll-canvas'); $emit('close')"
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
                  max="64"
                  :value="elemento.fontSize"
                  @input="onRangeInput({ fontSize: Number($event.target.value) })"
                  @change="onRangeRelease"
                  @pointerup="onRangeRelease"
                  @touchend="onRangeRelease"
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
          </div>

          <!-- Color de texto / sticker -->
          <div v-if="elemento.tipo === 'texto' || elemento.tipo === 'badge' || elemento.tipo === 'sticker'">
            <label class="block text-xs font-bold text-gray-600 mb-1">
              {{ elemento.tipo === 'sticker' ? 'Color del sticker' : 'Color de texto' }}
            </label>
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
                @change="$emit('scroll-canvas'); $emit('close')"
                class="w-7 h-6 rounded cursor-pointer border-0"
              />
            </div>
          </div>

          <!-- Recorte de imagen -->
          <div v-if="elemento.tipo === 'imagen'" class="p-3 rounded-2xl bg-brand-surface border border-brand-border space-y-2.5">
            <p class="text-[11px] font-extrabold text-gray-600 uppercase">Recortar imagen</p>
            <select
              :value="elemento.cropShape || 'rect'"
              @change="setField({ cropShape: $event.target.value })"
              class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
            >
              <option v-for="t in TIPOS_RECORTE" :key="t.id" :value="t.id">{{ t.label }}</option>
            </select>

            <div v-if="(elemento.cropShape || 'rect') === 'rect'" class="grid grid-cols-2 gap-2 text-[10px] font-bold text-gray-500">
              <label>
                Arriba ({{ elemento.cropTop || 0 }}%)
                <input
                  type="range"
                  min="0"
                  max="40"
                  :value="elemento.cropTop || 0"
                  @input="onRangeInput({ cropTop: Number($event.target.value) })"
                  @change="onRangeRelease"
                  @pointerup="onRangeRelease"
                  @touchend="onRangeRelease"
                  class="w-full accent-brand-primary"
                />
              </label>
              <label>
                Abajo ({{ elemento.cropBottom || 0 }}%)
                <input
                  type="range"
                  min="0"
                  max="40"
                  :value="elemento.cropBottom || 0"
                  @input="onRangeInput({ cropBottom: Number($event.target.value) })"
                  @change="onRangeRelease"
                  @pointerup="onRangeRelease"
                  @touchend="onRangeRelease"
                  class="w-full accent-brand-primary"
                />
              </label>
              <label>
                Izq ({{ elemento.cropLeft || 0 }}%)
                <input
                  type="range"
                  min="0"
                  max="40"
                  :value="elemento.cropLeft || 0"
                  @input="onRangeInput({ cropLeft: Number($event.target.value) })"
                  @change="onRangeRelease"
                  @pointerup="onRangeRelease"
                  @touchend="onRangeRelease"
                  class="w-full accent-brand-primary"
                />
              </label>
              <label>
                Der ({{ elemento.cropRight || 0 }}%)
                <input
                  type="range"
                  min="0"
                  max="40"
                  :value="elemento.cropRight || 0"
                  @input="onRangeInput({ cropRight: Number($event.target.value) })"
                  @change="onRangeRelease"
                  @pointerup="onRangeRelease"
                  @touchend="onRangeRelease"
                  class="w-full accent-brand-primary"
                />
              </label>
            </div>
          </div>

          <!-- Espejo y Rotación 0-360° -->
          <div class="space-y-2.5 pt-2 border-t border-brand-border">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold text-gray-600">Espejo</span>
              <div class="flex gap-1.5">
                <button
                  type="button"
                  @click="setField({ flipX: !elemento.flipX })"
                  class="px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer"
                  :class="elemento.flipX ? 'bg-brand-primary text-white border-brand-primary' : 'border-brand-border'"
                >
                  <i class="bi bi-symmetry-vertical mr-1"></i>Horizontal
                </button>
                <button
                  type="button"
                  @click="setField({ flipY: !elemento.flipY })"
                  class="px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer"
                  :class="elemento.flipY ? 'bg-brand-primary text-white border-brand-primary' : 'border-brand-border'"
                >
                  <i class="bi bi-symmetry-horizontal mr-1"></i>Vertical
                </button>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between text-[11px] font-bold text-gray-600 mb-1">
                <span>Rotar (0° a 360°)</span>
                <input
                  type="number"
                  min="0"
                  max="360"
                  :value="elemento.rotation || 0"
                  @input="$emit('update-element', { rotation: Math.max(0, Math.min(360, Number($event.target.value) || 0)) })"
                  @change="$emit('scroll-canvas'); $emit('close')"
                  class="w-14 px-1.5 py-0.5 rounded border border-brand-border text-right text-xs"
                />
              </div>
              <input
                type="range"
                min="0"
                max="360"
                :value="elemento.rotation || 0"
                @input="onRangeInput({ rotation: Number($event.target.value) })"
                @change="onRangeRelease"
                @pointerup="onRangeRelease"
                @touchend="onRangeRelease"
                class="w-full accent-brand-primary"
              />
            </div>
          </div>

          <!-- Fondo / caja + bordes + opacidad -->
          <div class="space-y-2.5 pt-2 border-t border-brand-border">
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-bold text-gray-600">Fondo de capa</label>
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
              <input
                type="color"
                :value="elemento.bgColor && elemento.bgColor !== 'transparent' ? elemento.bgColor : '#FFFFFF'"
                @input="$emit('update-element', { bgColor: $event.target.value })"
                @change="$emit('scroll-canvas'); $emit('close')"
                class="w-7 h-6 rounded cursor-pointer border-0"
              />
            </div>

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
                @input="onRangeInput({ borderRadius: Number($event.target.value) })"
                @change="onRangeRelease"
                @pointerup="onRangeRelease"
                @touchend="onRangeRelease"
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
                @input="onRangeInput({ opacity: Number($event.target.value) })"
                @change="onRangeRelease"
                @pointerup="onRangeRelease"
                @touchend="onRangeRelease"
                class="w-full accent-brand-primary"
              />
            </div>
          </div>
        </div>

        <div class="p-3 border-t border-brand-border bg-brand-surface shrink-0">
          <button
            type="button"
            @click="$emit('scroll-canvas'); $emit('close')"
            class="w-full py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition cursor-pointer"
          >
            Listo · Ver en mesa de trabajo
          </button>
        </div>
      </aside>
    </transition>
  </div>
</template>

<style scoped>
.taller-slide-right-enter-active,
.taller-slide-right-leave-active {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
}

.taller-slide-right-enter-from,
.taller-slide-right-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
