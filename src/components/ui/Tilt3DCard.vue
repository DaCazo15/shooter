<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  maxTilt: { type: Number, default: 12 },
  scale: { type: Number, default: 1.03 },
  glareOpacity: { type: Number, default: 0.16 }
})

const cardRef = ref(null)
const rotX = ref(0)
const rotY = ref(0)
const glareX = ref(50)
const glareY = ref(50)
const active = ref(false)

const handlePointerMove = (e) => {
  const el = cardRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (!rect.width || !rect.height) return

  const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
  const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))

  rotY.value = (px - 0.5) * 2 * props.maxTilt
  rotX.value = (0.5 - py) * 2 * props.maxTilt
  glareX.value = Math.round(px * 100)
  glareY.value = Math.round(py * 100)
  active.value = true
}

const resetTilt = () => {
  active.value = false
  rotX.value = 0
  rotY.value = 0
  glareX.value = 50
  glareY.value = 50
}

const cardStyle = computed(() => ({
  transform: active.value
    ? `perspective(820px) rotateX(${rotX.value.toFixed(2)}deg) rotateY(${rotY.value.toFixed(2)}deg) scale3d(${props.scale}, ${props.scale}, 1)`
    : 'perspective(820px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
  transition: active.value ? 'transform 80ms ease-out' : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
  transformStyle: 'preserve-3d'
}))

const glareStyle = computed(() => ({
  opacity: active.value ? props.glareOpacity : 0,
  background: `radial-gradient(circle at ${glareX.value}% ${glareY.value}%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 65%)`,
  transition: active.value ? 'opacity 120ms ease-out' : 'opacity 300ms ease-out'
}))
</script>

<template>
  <div
    ref="cardRef"
    class="relative will-change-transform touch-pan-y"
    :style="cardStyle"
    @pointermove="handlePointerMove"
    @pointerdown="handlePointerMove"
    @pointerleave="resetTilt"
    @pointercancel="resetTilt"
  >
    <slot />
    <div
      class="pointer-events-none absolute inset-0 rounded-[inherit]"
      :style="glareStyle"
    ></div>
  </div>
</template>
