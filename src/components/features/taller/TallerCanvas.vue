<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { FORMATOS_TALLER } from './tallerConstants'

const props = defineProps({
  diseno: { type: Object, required: true },
  selectedId: { type: String, default: '' }
})

const emit = defineEmits(['select', 'update-element', 'commit-history'])

const stageRef = ref(null)
const stageWidth = ref(360)
const centerGuideX = ref(false)
const centerGuideY = ref(false)

let resizeObserver = null
let activeDrag = null

const formatoMeta = computed(
  () => FORMATOS_TALLER.find(f => f.id === props.diseno.formato) || FORMATOS_TALLER[0]
)

const fontScale = computed(() => Math.max(0.5, stageWidth.value / 400))

const updateStageWidth = () => {
  if (stageRef.value) {
    stageWidth.value = stageRef.value.clientWidth || 360
  }
}

const onPointerDownElement = (el, mode, event) => {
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
    const nextW = Math.max(8, Math.min(100, activeDrag.origW + dxPct))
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
})

const elementStyle = (el) => ({
  left: `${el.x}%`,
  top: `${el.y}%`,
  width: `${el.width}%`,
  height: `${el.height}%`,
  opacity: (el.opacity ?? 100) / 100,
  transform: el.rotation ? `rotate(${el.rotation}deg)` : 'none',
  backgroundColor: el.bgColor || 'transparent',
  borderRadius: `${(Number(el.borderRadius) || 0) * fontScale.value}px`,
  color: el.color || '#18181B',
  fontFamily: `"${el.fontFamily || 'Plus Jakarta Sans'}", sans-serif`,
  fontSize: `${Math.max(10, Math.round((Number(el.fontSize) || 18) * fontScale.value))}px`,
  fontWeight: el.fontWeight === 'bold' ? '700' : '500',
  textAlign: el.align || 'center'
})
</script>

<template>
  <div
    class="flex items-center justify-center bg-brand-surface-alt rounded-3xl border border-brand-border p-4 sm:p-6 min-h-96 select-none overflow-hidden"
    @click="$emit('select', '')"
  >
    <div
      ref="stageRef"
      class="relative w-full shadow-2xl overflow-hidden transition-all"
      :class="diseno.formato === 'story' ? 'max-w-68' : diseno.formato === 'tarjeta' ? 'max-w-lg' : 'max-w-md'"
      :style="{
        aspectRatio: formatoMeta.ratio,
        backgroundColor: diseno.fondoColor || '#F9F9F6',
        backgroundImage: diseno.fondoGradiente || 'none'
      }"
      @click.stop="$emit('select', '')"
    >
      <!-- Guías de centrado -->
      <div
        v-if="centerGuideX"
        class="absolute inset-y-0 left-1/2 w-px bg-brand-accent/80 pointer-events-none z-40"
      ></div>
      <div
        v-if="centerGuideY"
        class="absolute inset-x-0 top-1/2 h-px bg-brand-accent/80 pointer-events-none z-40"
      ></div>

      <!-- Capas -->
      <div
        v-for="el in diseno.elementos"
        :key="el.id"
        @pointerdown="onPointerDownElement(el, 'move', $event)"
        @click.stop="$emit('select', el.id)"
        class="absolute flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        :class="selectedId === el.id ? 'ring-2 ring-brand-primary ring-offset-1 z-30' : 'hover:ring-1 hover:ring-brand-primary/50'"
        :style="elementStyle(el)"
      >
        <img
          v-if="el.tipo === 'imagen' && el.src"
          :src="el.src"
          alt="Imagen en tarjeta"
          class="w-full h-full object-cover pointer-events-none"
          :style="{ borderRadius: `${(Number(el.borderRadius) || 0) * fontScale}px` }"
        />

        <span
          v-else-if="el.tipo === 'texto' || el.tipo === 'badge'"
          class="w-full px-2 leading-tight whitespace-pre-wrap wrap-break-word pointer-events-none"
        >
          {{ el.contenido }}
        </span>

        <!-- Handle de redimensionado -->
        <button
          v-if="selectedId === el.id"
          type="button"
          aria-label="Redimensionar elemento"
          @pointerdown.stop="onPointerDownElement(el, 'resize', $event)"
          class="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-full bg-white border-2 border-brand-primary shadow cursor-nwse-resize z-40"
        ></button>
      </div>
    </div>
  </div>
</template>
