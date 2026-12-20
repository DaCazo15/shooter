<script setup>
import { ref, computed, onMounted } from 'vue'
import { useModelPreloader } from '../../composables/useModelPreloader'

const props = defineProps({
  src: { type: String, required: true },
  poster: { type: String, default: '' },
  alt: { type: String, default: 'Modelo 3D Wanter' },
  animated: { type: Boolean, default: false },
  autoRotate: { type: Boolean, default: false },
  cameraOrbit: { type: String, default: '90deg 78deg 105%' },
  transparent: { type: Boolean, default: false }
})

const { modelsReady, preloadAllModels, getPreloadedModelSrc } = useModelPreloader()
const hasLoadedOnce = ref(false)

const resolvedSrc = computed(() => getPreloadedModelSrc(props.src))
const mostrarSkeleton = computed(() => !modelsReady.value || !hasLoadedOnce.value)

const handleModelLoad = (event) => {
  const viewer = event?.target
  if (props.animated && viewer && typeof viewer.currentTime === 'number') {
    viewer.currentTime = 0.35
  }
  hasLoadedOnce.value = true
}

onMounted(() => {
  preloadAllModels()
})
</script>

<template>
  <div
    class="w-full h-full relative overflow-hidden"
    :class="transparent ? 'bg-transparent' : 'bg-brand-surface'"
  >
    <!-- Skeleton visible hasta que el .glb termine de precargar y decodificarse en su pose inicial -->
    <div
      v-if="mostrarSkeleton"
      class="absolute inset-0 z-10 w-full h-full flex flex-col items-center justify-center gap-2.5 animate-pulse p-4"
      :class="transparent ? 'bg-transparent' : 'bg-zinc-800'"
      aria-label="Cargando escena 3D"
    >
      <div
        class="w-16 h-16 rounded-2xl"
        :class="transparent ? 'bg-brand-primary/15' : 'bg-zinc-700/80'"
      ></div>
      <div
        class="w-24 h-2.5 rounded-full"
        :class="transparent ? 'bg-brand-primary/10' : 'bg-zinc-700/70'"
      ></div>
    </div>

    <model-viewer
      v-if="modelsReady"
      :src="resolvedSrc"
      :alt="alt"
      :camera-orbit="cameraOrbit"
      :autoplay="animated ? '' : undefined"
      :auto-rotate="autoRotate ? '' : undefined"
      auto-rotate-delay="400"
      rotation-per-second="22deg"
      camera-controls
      touch-action="pan-y"
      interaction-prompt="none"
      shadow-intensity="0"
      exposure="1.05"
      class="wanter-model-viewer w-full h-full block transition-opacity duration-300"
      :class="[
        hasLoadedOnce ? 'opacity-100' : 'opacity-0',
        transparent ? 'bg-transparent' : 'bg-brand-surface'
      ]"
      style="--poster-color: transparent;"
      @load="handleModelLoad"
      @error="hasLoadedOnce = true"
    >
      <!-- Ocultar barra de carga nativa de model-viewer -->
      <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
      <div slot="progress-bar" class="hidden"></div>
    </model-viewer>
  </div>
</template>

<style scoped>
.wanter-model-viewer::part(default-progress-bar) {
  display: none;
}
</style>
