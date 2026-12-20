import { ref } from 'vue'

export const PRELOADED_MODEL_PATHS = [
  '/models/mascot-maker.glb',
  '/models/mascot-recorder.glb',
  '/models/slide-calculadora.glb',
  '/models/slide-pedidos.glb',
  '/models/slide-tienda.glb'
]

const modelsReady = ref(false)
const preloadProgress = ref(0)
const resolvedModelUrls = new Map()
let preloadPromise = null

export function getPreloadedModelSrc(path) {
  return resolvedModelUrls.get(path) || path
}

export function useModelPreloader() {
  const preloadAllModels = () => {
    if (typeof window === 'undefined') {
      modelsReady.value = true
      preloadProgress.value = 100
      return Promise.resolve()
    }
    if (preloadPromise) return preloadPromise

    preloadPromise = (async () => {
      try {
        window.ModelViewerElement = window.ModelViewerElement || {}
        window.ModelViewerElement.meshoptDecoderLocation = '/libs/meshopt_decoder.js'
        const mod = await import('@google/model-viewer')
        if (mod?.ModelViewerElement) {
          mod.ModelViewerElement.meshoptDecoderLocation = '/libs/meshopt_decoder.js'
        }

        let completed = 0
        const total = PRELOADED_MODEL_PATHS.length

        for (const path of PRELOADED_MODEL_PATHS) {
          try {
            const res = await fetch(path, { cache: 'force-cache' })
            if (res.ok) {
              const blob = await res.blob()
              resolvedModelUrls.set(path, URL.createObjectURL(blob))
            }
          } catch (err) {
            console.warn(`No se pudo precargar ${path}:`, err?.message || err)
          } finally {
            completed += 1
            preloadProgress.value = Math.round((completed / total) * 100)
          }
        }
      } catch (err) {
        console.warn('Error precargando modelos 3D:', err?.message || err)
      } finally {
        preloadProgress.value = 100
        modelsReady.value = true
      }
    })()

    return preloadPromise
  }

  return {
    modelsReady,
    preloadProgress,
    preloadAllModels,
    getPreloadedModelSrc
  }
}
