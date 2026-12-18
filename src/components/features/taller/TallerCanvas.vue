<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { FORMATOS_TALLER, STICKERS_SVG } from './tallerConstants'

const props = defineProps({
  diseno: { type: Object, required: true },
  selectedId: { type: String, default: '' },
  showRulers: { type: Boolean, default: false },
  showGuides: { type: Boolean, default: false },
  brushActive: { type: Boolean, default: false },
  brushColor: { type: String, default: '#C96A3B' },
  brushSize: { type: Number, default: 6 }
})

const emit = defineEmits(['select', 'update-element', 'commit-history', 'add-stroke'])

const stageRef = ref(null)
const stageWidth = ref(360)
const centerGuideX = ref(false)
const centerGuideY = ref(false)
const draftPoints = ref([])

let resizeObserver = null
let activeDrag = null
let drawingStroke = false

const formatoMeta = computed(
  () => FORMATOS_TALLER.find(f => f.id === props.diseno.formato) || FORMATOS_TALLER[0]
)

const fontScale = computed(() => Math.max(0.5, stageWidth.value / 400))

const rulerMarksX = computed(() => {
  const step = Math.round(formatoMeta.value.width / 6)
  return Array.from({ length: 7 }, (_, idx) => Math.min(formatoMeta.value.width, idx * step))
})

const rulerMarksY = computed(() => {
  const step = Math.round(formatoMeta.value.height / 6)
  return Array.from({ length: 7 }, (_, idx) => Math.min(formatoMeta.value.height, idx * step))
})

const updateStageWidth = () => {
  if (stageRef.value) {
    stageWidth.value = stageRef.value.clientWidth || 360
  }
}

const getRelPercent = (event) => {
  const rect = stageRef.value?.getBoundingClientRect()
  if (!rect) return null
  return {
    x: Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)),
    y: Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))
  }
}

const onStagePointerDown = (event) => {
  if (!props.brushActive) {
    emit('select', '')
    return
  }
  const pt = getRelPercent(event)
  if (!pt) return
  drawingStroke = true
  draftPoints.value = [pt]
  window.addEventListener('pointermove', onBrushMove)
  window.addEventListener('pointerup', onBrushUp)
}

const onBrushMove = (event) => {
  if (!drawingStroke) return
  const pt = getRelPercent(event)
  if (pt) draftPoints.value.push(pt)
}

const onBrushUp = () => {
  if (drawingStroke && draftPoints.value.length > 1) {
    emit('add-stroke', [...draftPoints.value])
  }
  drawingStroke = false
  draftPoints.value = []
  window.removeEventListener('pointermove', onBrushMove)
  window.removeEventListener('pointerup', onBrushUp)
}

const onPointerDownElement = (el, mode, event) => {
  if (props.brushActive || el.tipo === 'trazo') return
  event.stopPropagation()
  emit('select', el.id)
  if (!stageRef.value) return
  const rect = stageRef.value.getBoundingClientRect()
  activeDrag = {
    id: el.id,
    mode,
    startX: event.clientX,
    startY: event.clientY,
    origX: el.x,
    origY: el.y,
    origW: el.width,
    origH: el.height,
    rectW: rect.width,
    rectH: rect.height,
    moved: false
  }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
}

const onPointerMove = (event) => {
  if (!activeDrag) return
  const dxPct = ((event.clientX - activeDrag.startX) / activeDrag.rectW) * 100
  const dyPct = ((event.clientY - activeDrag.startY) / activeDrag.rectH) * 100
  if (Math.abs(dxPct) > 0.2 || Math.abs(dyPct) > 0.2) {
    if (!activeDrag.moved) {
      emit('commit-history')
      activeDrag.moved = true
    }
  }

  if (activeDrag.mode === 'move') {
    let nextX = Math.max(-20, Math.min(95, activeDrag.origX + dxPct))
    let nextY = Math.max(-20, Math.min(95, activeDrag.origY + dyPct))

    const centerX = nextX + activeDrag.origW / 2
    const centerY = nextY + activeDrag.origH / 2
    if (Math.abs(centerX - 50) < 2) {
      nextX = 50 - activeDrag.origW / 2
      centerGuideX.value = true
    } else {
      centerGuideX.value = false
    }

    if (Math.abs(centerY - 50) < 2) {
      nextY = 50 - activeDrag.origH / 2
      centerGuideY.value = true
    } else {
      centerGuideY.value = false
    }

    emit('update-element', activeDrag.id, {
      x: Math.round(nextX * 10) / 10,
      y: Math.round(nextY * 10) / 10
    })
  } else if (activeDrag.mode === 'resize') {
    const nextW = Math.max(5, Math.min(100, activeDrag.origW + dxPct))
    const nextH = Math.max(5, Math.min(100, activeDrag.origH + dyPct))
    emit('update-element', activeDrag.id, {
      width: Math.round(nextW * 10) / 10,
      height: Math.round(nextH * 10) / 10
    })
  }
}

const onPointerUp = () => {
  activeDrag = null
  centerGuideX.value = false
  centerGuideY.value = false
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
}

onMounted(() => {
  updateStageWidth()
  if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
    resizeObserver = new ResizeObserver(updateStageWidth)
    resizeObserver.observe(stageRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  onPointerUp()
  onBrushUp()
})

const cropClipPath = (el) => {
  const shape = el.cropShape || 'rect'
  if (shape === 'circle') return 'circle(50% at 50% 50%)'
  if (shape === 'diamond') return 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
  if (shape === 'arch') return 'inset(0 round 50% 50% 0 0)'
  const t = Number(el.cropTop) || 0
  const r = Number(el.cropRight) || 0
  const b = Number(el.cropBottom) || 0
  const l = Number(el.cropLeft) || 0
  if (t || r || b || l) {
    return `inset(${t}% ${r}% ${b}% ${l}% round ${(Number(el.borderRadius) || 0) * fontScale.value}px)`
  }
  return 'none'
}

const elementStyle = (el) => {
  const transforms = []
  if (el.rotation) transforms.push(`rotate(${el.rotation}deg)`)
  if (el.flipX) transforms.push('scaleX(-1)')
  if (el.flipY) transforms.push('scaleY(-1)')

  return {
    left: `${el.x}%`,
    top: `${el.y}%`,
    width: `${el.width}%`,
    height: `${el.height}%`,
    opacity: (el.opacity ?? 100) / 100,
    transform: transforms.length ? transforms.join(' ') : 'none',
    backgroundColor: el.bgColor || 'transparent',
    borderRadius: `${(Number(el.borderRadius) || 0) * fontScale.value}px`,
    color: el.color || '#18181B',
    fontFamily: `"${el.fontFamily || 'Plus Jakarta Sans'}", sans-serif`,
    fontSize: `${Math.max(10, Math.round((Number(el.fontSize) || 18) * fontScale.value))}px`,
    fontWeight: el.fontWeight === 'bold' ? '700' : '500',
    textAlign: el.align || 'center'
  }
}

const stickerMeta = (id) => STICKERS_SVG.find(s => s.id === id)
const pointsAttr = (pts) => (pts || []).map(p => `${p.x},${p.y}`).join(' ')
</script>

<template>
  <div
    class="relative isolate z-0 flex flex-col items-center justify-center bg-brand-surface-alt rounded-3xl border border-brand-border p-4 sm:p-6 min-h-104 select-none overflow-hidden"
    @click="!brushActive && $emit('select', '')"
  >
    <div class="relative flex items-start justify-center w-full" :class="showRulers ? 'pt-6 pl-7' : ''">
      <!-- Regla superior -->
      <div
        v-if="showRulers"
        class="absolute top-0 left-7 right-0 mx-auto flex justify-between px-1 text-[9px] font-mono text-gray-500 border-b border-gray-300 bg-white/80 rounded-t"
        :class="diseno.formato === 'story' ? 'max-w-68' : diseno.formato === 'tarjeta' ? 'max-w-lg' : 'max-w-md'"
      >
        <span v-for="mark in rulerMarksX" :key="`rx_${mark}`">{{ mark }}</span>
      </div>

      <!-- Regla izquierda -->
      <div
        v-if="showRulers"
        class="absolute left-0 top-6 bottom-0 w-6 flex flex-col justify-between py-1 text-[9px] font-mono text-gray-500 border-r border-gray-300 bg-white/80 rounded-l text-right pr-1"
      >
        <span v-for="mark in rulerMarksY" :key="`ry_${mark}`">{{ mark }}</span>
      </div>

      <div
        ref="stageRef"
        class="relative isolate z-0 w-full shadow-2xl overflow-hidden transition-all"
        :class="[
          diseno.formato === 'story' ? 'max-w-68' : diseno.formato === 'tarjeta' ? 'max-w-lg' : 'max-w-md',
          brushActive ? 'cursor-crosshair touch-none' : ''
        ]"
        :style="{
          aspectRatio: formatoMeta.ratio,
          backgroundColor: diseno.fondoColor || '#F9F9F6',
          backgroundImage: diseno.fondoGradiente || 'none'
        }"
        @pointerdown="onStagePointerDown"
      >
        <!-- Líneas guía permanentes (centro + tercios) -->
        <template v-if="showGuides">
          <div class="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-brand-primary/70 pointer-events-none z-20"></div>
          <div class="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-brand-primary/70 pointer-events-none z-20"></div>
          <div class="absolute inset-y-0 left-1/3 w-px border-l border-dotted border-gray-400/50 pointer-events-none z-20"></div>
          <div class="absolute inset-y-0 left-2/3 w-px border-l border-dotted border-gray-400/50 pointer-events-none z-20"></div>
          <div class="absolute inset-x-0 top-1/3 h-px border-t border-dotted border-gray-400/50 pointer-events-none z-20"></div>
          <div class="absolute inset-x-0 top-2/3 h-px border-t border-dotted border-gray-400/50 pointer-events-none z-20"></div>
        </template>

        <!-- Guías dinámicas al arrastrar -->
        <div
          v-if="centerGuideX"
          class="absolute inset-y-0 left-1/2 w-px bg-brand-accent/90 pointer-events-none z-30"
        ></div>
        <div
          v-if="centerGuideY"
          class="absolute inset-x-0 top-1/2 h-px bg-brand-accent/90 pointer-events-none z-30"
        ></div>

        <!-- Capas regulares -->
        <template v-for="el in diseno.elementos" :key="el.id">
          <div
            v-if="el.tipo !== 'trazo'"
            @pointerdown="onPointerDownElement(el, 'move', $event)"
            @click.stop="!brushActive && $emit('select', el.id)"
            class="absolute flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
            :class="selectedId === el.id ? 'ring-2 ring-brand-primary ring-offset-1 z-20' : 'hover:ring-1 hover:ring-brand-primary/50 z-10'"
            :style="elementStyle(el)"
          >
            <img
              v-if="(el.tipo === 'imagen' || el.tipo === 'qr') && el.src"
              :src="el.src"
              alt="Capa visual"
              class="w-full h-full pointer-events-none"
              :class="el.tipo === 'qr' ? 'object-contain' : 'object-cover'"
              :style="{
                borderRadius: `${(Number(el.borderRadius) || 0) * fontScale}px`,
                clipPath: cropClipPath(el)
              }"
            />

            <svg
              v-else-if="el.tipo === 'sticker' && stickerMeta(el.stickerId)"
              :viewBox="stickerMeta(el.stickerId).viewBox"
              class="w-full h-full pointer-events-none"
              :style="{ fill: el.color || '#C96A3B' }"
            >
              <path :d="stickerMeta(el.stickerId).path" />
            </svg>

            <span
              v-else-if="el.tipo === 'texto' || el.tipo === 'badge'"
              class="w-full px-2 leading-tight whitespace-pre-wrap wrap-break-word pointer-events-none"
            >
              {{ el.contenido }}
            </span>

            <button
              v-if="selectedId === el.id && !brushActive"
              type="button"
              aria-label="Redimensionar elemento"
              @pointerdown.stop="onPointerDownElement(el, 'resize', $event)"
              class="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-full bg-white border-2 border-brand-primary shadow cursor-nwse-resize z-30"
            ></button>
          </div>
        </template>

        <!-- Trazos de pincel SVG -->
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          class="absolute inset-0 w-full h-full pointer-events-none z-10"
        >
          <polyline
            v-for="tr in diseno.elementos.filter(e => e.tipo === 'trazo')"
            :key="tr.id"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
            :points="pointsAttr(tr.points)"
            :stroke="tr.color || '#C96A3B'"
            :stroke-width="Math.max(0.4, (Number(tr.strokeWidth) || 4) * 0.25)"
          />
          <polyline
            v-if="draftPoints.length > 1"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
            :points="pointsAttr(draftPoints)"
            :stroke="brushColor"
            :stroke-width="Math.max(0.4, brushSize * 0.25)"
          />
        </svg>
      </div>
    </div>
  </div>
</template>
