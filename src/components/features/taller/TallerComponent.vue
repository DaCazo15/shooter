<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '../../../stores/authStore'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useStorage } from '../../../composables/useStorage'
import { useTaller } from '../../../composables/useTaller'
import { useToast } from '../../../composables/useToast'
import { crearElementoBase, generarPlantillasTaller } from './tallerConstants'
import TallerToolbar from './TallerToolbar.vue'
import TallerCanvas from './TallerCanvas.vue'
import TallerInspector from './TallerInspector.vue'
import TallerSavedModal from './TallerSavedModal.vue'

const authStore = useAuthStore()
const toast = useToast()
const { catalogo, iniciarEscuchaCatalogo, detenerEscucha: detenerCatalogo } = useCatalogo()
const { subirArchivo } = useStorage()
const {
  disenos,
  iniciarEscuchaTaller,
  detenerEscucha: detenerTaller,
  guardarDiseno,
  eliminarDiseno,
  exportarPng
} = useTaller()

const plantillas = computed(() =>
  generarPlantillasTaller(authStore.user.businessName || 'Wanter')
)

const clone = (val) => JSON.parse(JSON.stringify(val))

const plantillaInicial = plantillas.value[0]
const disenoActual = reactive({
  id: '',
  titulo: plantillaInicial.titulo,
  formato: plantillaInicial.formato,
  fondoColor: plantillaInicial.fondoColor,
  fondoGradiente: plantillaInicial.fondoGradiente,
  elementos: clone(plantillaInicial.elementos)
})

const selectedId = ref(disenoActual.elementos[0]?.id || '')
const history = ref([])
const guardando = ref(false)
const exportando = ref(false)
const galeriaAbierta = ref(false)

const elementoSeleccionado = computed(
  () => disenoActual.elementos.find(el => el.id === selectedId.value) || null
)

const pushHistory = () => {
  history.value.push({
    formato: disenoActual.formato,
    fondoColor: disenoActual.fondoColor,
    fondoGradiente: disenoActual.fondoGradiente,
    elementos: clone(disenoActual.elementos)
  })
  if (history.value.length > 25) history.value.shift()
}

const undo = () => {
  const prev = history.value.pop()
  if (!prev) return
  disenoActual.formato = prev.formato
  disenoActual.fondoColor = prev.fondoColor
  disenoActual.fondoGradiente = prev.fondoGradiente
  disenoActual.elementos = prev.elementos
  selectedId.value = ''
}

const addElement = (tipo) => {
  pushHistory()
  const el = crearElementoBase(tipo)
  disenoActual.elementos.push(el)
  selectedId.value = el.id
}

const updateElement = (id, patch) => {
  const target = disenoActual.elementos.find(el => el.id === id)
  if (target) Object.assign(target, patch)
}

const updateSelectedElement = (patch) => {
  if (!selectedId.value) return
  updateElement(selectedId.value, patch)
}

const duplicateSelected = () => {
  if (!elementoSeleccionado.value) return
  pushHistory()
  const copy = {
    ...clone(elementoSeleccionado.value),
    id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    x: Math.min(80, elementoSeleccionado.value.x + 4),
    y: Math.min(80, elementoSeleccionado.value.y + 4)
  }
  disenoActual.elementos.push(copy)
  selectedId.value = copy.id
}

const moveSelectedLayer = (dir) => {
  const idx = disenoActual.elementos.findIndex(el => el.id === selectedId.value)
  if (idx === -1) return
  const nextIdx = dir === 'up' ? idx + 1 : idx - 1
  if (nextIdx < 0 || nextIdx >= disenoActual.elementos.length) return
  pushHistory()
  const [item] = disenoActual.elementos.splice(idx, 1)
  disenoActual.elementos.splice(nextIdx, 0, item)
}

const deleteSelected = () => {
  if (!selectedId.value) return
  pushHistory()
  disenoActual.elementos = disenoActual.elementos.filter(el => el.id !== selectedId.value)
  selectedId.value = ''
}

const handleUploadImage = async (file) => {
  try {
    pushHistory()
    const uid = authStore.user.uid
    let src = ''
    if (uid && !String(uid).startsWith('demo_')) {
      src = await subirArchivo(file, `${uid}/taller/${Date.now()}_${file.name}`).catch(() => '')
    }
    if (!src) {
      src = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
    }
    const imgEl = crearElementoBase('imagen', { src })
    disenoActual.elementos.push(imgEl)
    selectedId.value = imgEl.id
    toast.success('Imagen añadida al lienzo')
  } catch (err) {
    toast.error(err?.message || 'No se pudo cargar la imagen')
  }
}

const insertProduct = (prod) => {
  pushHistory()
  const imgUrl = prod.imagen_url || prod.imagenUrl || ''
  const precio = Number(prod.precio_venta ?? prod.precioVenta ?? 0).toFixed(2)
  if (imgUrl) {
    disenoActual.elementos.push(crearElementoBase('imagen', { src: imgUrl, x: 24, y: 18, width: 52, height: 42 }))
  }
  const badge = crearElementoBase('badge', {
    contenido: `${prod.nombre} · $${precio}`,
    x: 16,
    y: 68,
    width: 68,
    height: 11
  })
  disenoActual.elementos.push(badge)
  selectedId.value = badge.id
  toast.success(`Producto "${prod.nombre}" insertado`)
}

const loadTemplate = (tpl) => {
  pushHistory()
  disenoActual.id = ''
  disenoActual.titulo = tpl.titulo
  disenoActual.formato = tpl.formato
  disenoActual.fondoColor = tpl.fondoColor
  disenoActual.fondoGradiente = tpl.fondoGradiente || ''
  disenoActual.elementos = clone(tpl.elementos)
  selectedId.value = ''
  galeriaAbierta.value = false
}

const loadDesign = (d) => {
  pushHistory()
  disenoActual.id = d.id
  disenoActual.titulo = d.titulo
  disenoActual.formato = d.formato
  disenoActual.fondoColor = d.fondoColor
  disenoActual.fondoGradiente = d.fondoGradiente || ''
  disenoActual.elementos = clone(d.elementos || [])
  selectedId.value = ''
  galeriaAbierta.value = false
}

const handleSave = async () => {
  guardando.value = true
  try {
    const saved = await guardarDiseno(clone(disenoActual))
    if (saved?.id) disenoActual.id = saved.id
    toast.success('Diseño guardado en tu Taller')
  } catch (err) {
    toast.error(err?.message || 'No se pudo guardar el diseño')
  } finally {
    guardando.value = false
  }
}

const handleExportPng = async () => {
  exportando.value = true
  try {
    await exportarPng(clone(disenoActual))
    toast.success('Tarjeta descargada en PNG')
  } catch (err) {
    toast.error(err?.message || 'Error exportando PNG')
  } finally {
    exportando.value = false
  }
}

onMounted(() => {
  iniciarEscuchaTaller()
  iniciarEscuchaCatalogo()
})

onBeforeUnmount(() => {
  detenerTaller()
  detenerCatalogo()
})
</script>

<template>
  <section class="space-y-5">
    <!-- Barra superior -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-extrabold text-brand-ink flex items-center gap-2.5">
          <span class="w-10 h-10 rounded-2xl bg-brand-accent-soft text-brand-accent flex items-center justify-center">
            <i class="bi bi-palette2"></i>
          </span>
          Taller · Editor de Tarjetas
        </h2>
        <p class="text-xs text-gray-500 mt-1">
          Diseña tarjetas promocionales, estados de WhatsApp, etiquetas y agradecimientos en segundos.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="galeriaAbierta = true"
          class="px-3.5 py-2 rounded-2xl bg-white border border-brand-border text-xs font-bold text-brand-ink hover:bg-brand-surface-alt transition cursor-pointer"
        >
          <i class="bi bi-collection-fill text-brand-primary mr-1.5"></i>Plantillas &amp; Guardados ({{ disenos.length }})
        </button>

        <button
          type="button"
          :disabled="guardando"
          @click="handleSave"
          class="px-4 py-2 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
        >
          <i class="bi bi-cloud-check-fill mr-1.5"></i>{{ guardando ? 'Guardando...' : 'Guardar' }}
        </button>

        <button
          type="button"
          :disabled="exportando"
          @click="handleExportPng"
          class="px-4 py-2 rounded-2xl bg-brand-ink hover:bg-brand-ink-soft text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
        >
          <i class="bi bi-download mr-1.5"></i>{{ exportando ? 'Generando...' : 'Descargar PNG' }}
        </button>
      </div>
    </div>

    <!-- Estudio 3 columnas -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div class="lg:col-span-3">
        <TallerToolbar
          :formato="disenoActual.formato"
          :fondo-color="disenoActual.fondoColor"
          :fondo-gradiente="disenoActual.fondoGradiente"
          :catalogo="catalogo"
          :can-undo="history.length > 0"
          @add-element="addElement"
          @upload-image="handleUploadImage"
          @insert-product="insertProduct"
          @change-format="(fmt) => { pushHistory(); disenoActual.formato = fmt }"
          @change-background="({ color, gradiente }) => { pushHistory(); disenoActual.fondoColor = color; disenoActual.fondoGradiente = gradiente }"
          @undo="undo"
        />
      </div>

      <div class="lg:col-span-6">
        <TallerCanvas
          :diseno="disenoActual"
          :selected-id="selectedId"
          @select="selectedId = $event"
          @update-element="updateElement"
          @commit-history="pushHistory"
        />
      </div>

      <div class="lg:col-span-3">
        <TallerInspector
          :elemento="elementoSeleccionado"
          :titulo-diseno="disenoActual.titulo"
          @update-title="disenoActual.titulo = $event"
          @update-element="updateSelectedElement"
          @commit-history="pushHistory"
          @duplicate="duplicateSelected"
          @move-layer="moveSelectedLayer"
          @delete="deleteSelected"
        />
      </div>
    </div>

    <TallerSavedModal
      :open="galeriaAbierta"
      :disenos="disenos"
      :plantillas="plantillas"
      @close="galeriaAbierta = false"
      @load-template="loadTemplate"
      @load-design="loadDesign"
      @delete-design="eliminarDiseno"
    />
  </section>
</template>
