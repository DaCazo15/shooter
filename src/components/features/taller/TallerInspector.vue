<script setup>
import { ref, computed } from 'vue'
import { FUENTES_TALLER, COLORES_RAPIDOS, FORMATOS_TALLER, TIPOS_RECORTE } from './tallerConstants'

const props = defineProps({
  elemento: { type: Object, default: null },
  tituloDiseno: { type: String, default: '' },
  formato: { type: String, default: 'post' }
})

const emit = defineEmits([
  'update-title',
  'update-element',
  'commit-history',
  'duplicate',
  'move-layer',
  'delete',
  'scroll-canvas'
])

const capaAbierta = ref(true)
const medidasAbiertas = ref(false)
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
}

const onRangeInput = (patch) => {
  rangeDirty.value = true
  emit('update-element', patch)
}

const onRangeRelease = () => {
  if (!rangeDirty.value) return
  rangeDirty.value = false
  emit('scroll-canvas')
}
</script>

<template>
  <aside class="bg-white rounded-3xl border border-brand-border p-4 space-y-4 shadow-xs lg:max-h-[82vh] lg:overflow-y-auto">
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
        Toca una imagen, texto, sticker, QR o figura para editar medidas, recorte, rotación o espejo.
      </p>
    </div>

    <div v-else class="space-y-4 pt-3 border-t border-brand-border">
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          @click="capaAbierta = !capaAbierta"
          :aria-expanded="capaAbierta"
          class="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-primary hover:opacity-80 cursor-pointer"
        >
          <span>Capa: {{ elemento.tipo }}</span>
          <i :class="capaAbierta ? 'bi bi-chevron-up' : 'bi bi-chevron-down'"></i>
        </button>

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

      <div v-if="capaAbierta" class="space-y-4">
        <!-- Medidas y Posición exactas (px) - desplegable -->
        <div class="p-3 rounded-2xl bg-brand-surface border border-brand-border space-y-2">
          <button
            type="button"
            @click="medidasAbiertas = !medidasAbiertas"
            :aria-expanded="medidasAbiertas"
            class="w-full flex items-center justify-between text-[11px] font-extrabold text-gray-600 uppercase cursor-pointer"
          >
            <span>Medidas y posición (px)</span>
            <i :class="medidasAbiertas ? 'bi bi-chevron-up text-brand-primary' : 'bi bi-chevron-down text-brand-primary'"></i>
          </button>

          <div v-if="medidasAbiertas" class="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label class="text-[10px] font-bold text-gray-500">Ancho</label>
              <input
                type="number"
                min="30"
                :max="fmt.width"
                :value="widthPx"
                @input="setDimPx('width', $event.target.value)"
                @change="$emit('scroll-canvas')"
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
                @change="$emit('scroll-canvas')"
                class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
              />
            </div>
            <div>
              <label class="text-[10px] font-bold text-gray-500">Posición X</label>
              <input
                type="number"
                :value="xPx"
                @input="setDimPx('x', $event.target.value)"
                @change="$emit('scroll-canvas')"
                class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
              />
            </div>
            <div>
              <label class="text-[10px] font-bold text-gray-500">Posición Y</label>
              <input
                type="number"
                :value="yPx"
                @input="setDimPx('y', $event.target.value)"
                @change="$emit('scroll-canvas')"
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
              @change="$emit('scroll-canvas')"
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
              @change="$emit('scroll-canvas')"
              class="w-7 h-6 rounded cursor-pointer border-0"
            />
          </div>
        </div>

        <!-- Recorte de imagen (rectangular, circular, libre) -->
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
                @change="$emit('scroll-canvas')"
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
              @change="$emit('scroll-canvas')"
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
    </div>
  </aside>
</template>
