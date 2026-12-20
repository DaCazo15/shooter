<script setup>
import { ref, onMounted } from 'vue'

defineProps({
  src: { type: String, required: true },
  poster: { type: String, default: '' },
  alt: { type: String, default: 'Modelo 3D Wanter' },
  animated: { type: Boolean, default: false },
  autoRotate: { type: Boolean, default: false }
})

const viewerReady = ref(false)

onMounted(async () => {
  if (typeof window === 'undefined') return
  try {
    window.ModelViewerElement = window.ModelViewerElement || {}
    window.ModelViewerElement.meshoptDecoderLocation = '/libs/meshopt_decoder.js'
    const mod = await import('@google/model-viewer')
    if (mod?.ModelViewerElement) {
      mod.ModelViewerElement.meshoptDecoderLocation = '/libs/meshopt_decoder.js'
    }
    viewerReady.value = true
  } catch (err) {
    console.warn('No se pudo cargar el visor 3D, usando vista previa:', err?.message || err)
  }
})
</script>

<template>
  <div class="w-full h-full relative bg-brand-surface overflow-hidden">
    <model-viewer
      v-if="viewerReady"
      :src="src"
      :poster="poster || undefined"
      :alt="alt"
      :autoplay="animated ? '' : undefined"
      :auto-rotate="autoRotate ? '' : undefined"
      auto-rotate-delay="400"
      rotation-per-second="24deg"
      camera-controls
      touch-action="pan-y"
      interaction-prompt="none"
      shadow-intensity="0.55"
      exposure="1.05"
      class="w-full h-full block bg-brand-surface"
      style="--poster-color: #F9F9F6;"
    />

    <img
      v-else-if="poster"
      :src="poster"
      :alt="alt"
      class="w-full h-full object-cover"
    />
  </div>
</template>
