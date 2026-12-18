<script setup>
import { ref, reactive, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '../../../stores/authStore'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useTaller } from '../../../composables/useTaller'
import { useToast } from '../../../composables/useToast'
import { crearElementoBase, generarPlantillasTaller } from './tallerConstants'
import TallerToolbar from './TallerToolbar.vue'
import TallerCanvas from './TallerCanvas.vue'
import TallerInspector from './TallerInspector.vue'
import TallerSavedModal from './TallerSavedModal.vue'
import TallerAssetModals from './TallerAssetModals.vue'

const authStore = useAuthStore()
const toast = useToast()
const { catalogo, iniciarEscuchaCatalogo, detenerEscucha: detenerCatalogo } = useCatalogo()
const {
  disenos,
  iniciarEscuchaTaller,
  detenerEscucha: detenerTaller,
  guardarDiseno,
  eliminarDiseno,
  exportarPng,
  exportarPdf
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

const selectedId = ref('')
const history = ref([])
const guardando = ref(false)
const exportando = ref(false)
const galeriaAbierta = ref(false)
const assetModalMode = ref('')
const showRulers = ref(false)
const showGuides = ref(true)
const brushActive = ref(false)
const brushSize = ref(6)
const brushColor = ref('#C96A3B')
const sidebarHerramientasAbierto = ref(false)
const sidebarCapaAbierto = ref(false)
const mesaTrabajoRef = ref(null)

const scrollAMesaTrabajo = () => {
  nextTick(() => {
    const el = mesaTrabajoRef.value
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  })
}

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
  if (history.value.length > 30) history.value.shift()
}

const undo = () => {
  const prev = history.value.pop()
  if (!prev) return
  disenoActual.formato = prev.formato
  disenoActual.fondoColor = prev.fondoColor
  disenoActual.fondoGradiente = prev.fondoGradiente
  disenoActual.elementos = prev.elementos
  selectedId.value = ''
  scrollAMesaTrabajo()
}

const addElement = (tipo, overrides = {}) => {
  brushActive.value = false
  pushHistory()
  const el = crearElementoBase(tipo, overrides)
  disenoActual.elementos.push(el)
  selectedId.value = el.id
  scrollAMesaTrabajo()
}

const handleAddStroke = (points) => {
  pushHistory()
  const trazo = crearElementoBase('trazo', {
    points,
    color: brushColor.value,
    strokeWidth: brushSize.value
  })
  disenoActual.elementos.push(trazo)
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
  scrollAMesaTrabajo()
}

const moveSelectedLayer = (dir) => {
  const idx = disenoActual.elementos.findIndex(el => el.id === selectedId.value)
  if (idx === -1) return
  const nextIdx = dir === 'up' ? idx + 1 : idx - 1
  if (nextIdx < 0 || nextIdx >= disenoActual.elementos.length) return
  pushHistory()
  const [item] = disenoActual.elementos.splice(idx, 1)
  disenoActual.elementos.splice(nextIdx, 0, item)
  scrollAMesaTrabajo()
}

const deleteSelected = () => {
  if (!selectedId.value) return
  pushHistory()
  disenoActual.elementos = disenoActual.elementos.filter(el => el.id !== selectedId.value)
  selectedId.value = ''
  sidebarCapaAbierto.value = false
  scrollAMesaTrabajo()
}

const insertProduct = (prod) => {
  pushHistory()
  const imgUrl = prod.imagen || ''
  const precio = Number(prod.precio ?? 0).toFixed(2)
  if (imgUrl) {
    disenoActual.elementos.push(crearElementoBase('imagen', { src: imgUrl, x: 24, y: 18, width: 52, height: 42 }))
  }
  const badge = crearElementoBase('badge', {
    contenido: `${prod.titulo || 'Producto'} · $${precio}`,
    x: 16,
    y: 68,
    width: 68,
    height: 11
  })
  disenoActual.elementos.push(badge)
  selectedId.value = badge.id
  toast.success(`Producto "${prod.titulo}" insertado`)
  scrollAMesaTrabajo()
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
  scrollAMesaTrabajo()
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
  scrollAMesaTrabajo()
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

const handleExport = async (tipo) => {
  exportando.value = true
  try {
    if (tipo === 'pdf') {
      await exportarPdf(clone(disenoActual))
      toast.success('Tarjeta exportada en PDF')
    } else {
      await exportarPng(clone(disenoActual))
      toast.success('Tarjeta descargada en PNG')
    }
  } catch (err) {
    toast.error(err?.message || 'Error exportando tarjeta')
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
  <section class="space-y-4">
    <!-- Barra superior -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-extrabold text-brand-ink flex items-center gap-2.5">
          <span class="w-10 h-10 rounded-2xl bg-brand-accent-soft text-brand-accent flex items-center justify-center">
            <i class="bi bi-palette2"></i>
          </span>
          Taller · Estudio de Imágenes
        </h2>
        <p class="text-xs text-gray-500 mt-1">
          Crea tarjetas, edita imágenes por URL, dibuja con pincel, genera QR con tu logo y exporta a PNG o PDF.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="disenoActual.titulo"
          type="text"
          aria-label="Nombre del diseño"
          placeholder="Nombre del diseño"
          class="px-3 py-2 rounded-2xl bg-white border border-brand-border text-xs font-bold text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />

        <!-- Checkboxes mesa de trabajo -->
        <label class="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white border border-brand-border text-xs font-bold text-brand-ink cursor-pointer">
          <input v-model="showRulers" @change="scrollAMesaTrabajo" type="checkbox" class="accent-brand-primary" />
          <span>Ver reglas</span>
        </label>

        <label class="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white border border-brand-border text-xs font-bold text-brand-ink cursor-pointer">
          <input v-model="showGuides" @change="scrollAMesaTrabajo" type="checkbox" class="accent-brand-primary" />
          <span>Líneas guía</span>
        </label>

        <button
          type="button"
          @click="galeriaAbierta = true"
          class="px-3.5 py-2 rounded-2xl bg-white border border-brand-border text-xs font-bold text-brand-ink hover:bg-brand-surface-alt transition cursor-pointer"
        >
          <i class="bi bi-collection-fill text-brand-primary mr-1.5"></i>Plantillas ({{ disenos.length }})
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
          @click="handleExport('png')"
          class="px-3.5 py-2 rounded-2xl bg-brand-ink hover:bg-brand-ink-soft text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
        >
          <i class="bi bi-file-earmark-image mr-1"></i>PNG
        </button>

        <button
          type="button"
          :disabled="exportando"
          @click="handleExport('pdf')"
          class="px-3.5 py-2 rounded-2xl bg-brand-accent hover:opacity-90 text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
        >
          <i class="bi bi-file-earmark-pdf-fill mr-1"></i>PDF
        </button>
      </div>
    </div>

    <!-- Barra flotante superior del estudio: Herramientas (izq) y Capa seleccionada (der) -->
    <div class="sticky top-18 z-30 flex items-center justify-between gap-2 max-w-3xl mx-auto">
      <div class="flex items-center gap-2">
        <button
          type="button"
          data-testid="taller-tools-btn"
          @click="sidebarCapaAbierto = false; sidebarHerramientasAbierto = true"
          class="px-4 py-2.5 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border shadow-md text-xs font-extrabold text-brand-ink transition flex items-center gap-2 cursor-pointer"
        >
          <i class="bi bi-tools text-brand-primary"></i>
          <span>Herramientas</span>
        </button>

        <button
          type="button"
          :disabled="history.length === 0"
          @click="undo"
          title="Deshacer último cambio"
          class="px-3 py-2.5 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border shadow-md text-xs font-bold text-gray-600 disabled:opacity-40 cursor-pointer"
        >
          <i class="bi bi-arrow-counterclockwise"></i>
        </button>
      </div>

      <button
        v-if="elementoSeleccionado"
        type="button"
        data-testid="taller-layer-btn"
        @click="sidebarHerramientasAbierto = false; sidebarCapaAbierto = true"
        class="px-4 py-2.5 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white shadow-md text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
      >
        <i class="bi bi-sliders"></i>
        <span class="capitalize">Capa: {{ elementoSeleccionado.tipo }}</span>
      </button>
    </div>

    <!-- Barra rápida cuando Pincel está activo -->
    <div
      v-if="brushActive"
      class="max-w-3xl mx-auto px-4 py-2.5 rounded-2xl bg-brand-accent-soft border border-brand-accent/30 flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      <div class="flex items-center gap-2 font-bold text-brand-ink">
        <i class="bi bi-brush-fill text-brand-accent"></i>
        <span>Pincel activo ({{ brushSize }} px)</span>
        <input
          type="range"
          min="2"
          max="32"
          v-model.number="brushSize"
          class="w-24 accent-brand-accent"
        />
      </div>
      <button
        type="button"
        @click="brushActive = false"
        class="px-3 py-1 rounded-xl bg-brand-ink text-white font-bold text-[11px] cursor-pointer"
      >
        Terminar trazo
      </button>
    </div>

    <!-- Mesa de trabajo siempre céntrica -->
    <div ref="mesaTrabajoRef" class="max-w-3xl mx-auto w-full scroll-mt-32">
      <TallerCanvas
        :diseno="disenoActual"
        :selected-id="selectedId"
        :show-rulers="showRulers"
        :show-guides="showGuides"
        :brush-active="brushActive"
        :brush-size="brushSize"
        :brush-color="brushColor"
        @select="selectedId = $event"
        @update-element="updateElement"
        @commit-history="pushHistory"
        @add-stroke="handleAddStroke"
      />
    </div>

    <!-- Sidebars ocultos deslizables -->
    <TallerToolbar
      :open="sidebarHerramientasAbierto"
      :formato="disenoActual.formato"
      :fondo-color="disenoActual.fondoColor"
      :fondo-gradiente="disenoActual.fondoGradiente"
      :catalogo="catalogo"
      :can-undo="history.length > 0"
      :brush-active="brushActive"
      :brush-size="brushSize"
      :brush-color="brushColor"
      @close="sidebarHerramientasAbierto = false"
      @add-element="addElement"
      @open-modal="assetModalMode = $event"
      @insert-product="insertProduct"
      @change-format="(fmt) => { pushHistory(); disenoActual.formato = fmt; scrollAMesaTrabajo() }"
      @change-background="({ color, gradiente }) => { pushHistory(); disenoActual.fondoColor = color; disenoActual.fondoGradiente = gradiente; scrollAMesaTrabajo() }"
      @undo="undo"
      @toggle-brush="brushActive = !brushActive; if (brushActive) scrollAMesaTrabajo()"
      @update-brush-size="brushSize = $event"
      @update-brush-color="brushColor = $event"
      @scroll-canvas="scrollAMesaTrabajo"
    />

    <TallerInspector
      :open="sidebarCapaAbierto"
      :elemento="elementoSeleccionado"
      :formato="disenoActual.formato"
      @close="sidebarCapaAbierto = false"
      @update-element="updateSelectedElement"
      @commit-history="pushHistory"
      @duplicate="duplicateSelected"
      @move-layer="moveSelectedLayer"
      @delete="deleteSelected"
      @scroll-canvas="scrollAMesaTrabajo"
    />

    <TallerSavedModal
      :open="galeriaAbierta"
      :disenos="disenos"
      :plantillas="plantillas"
      @close="galeriaAbierta = false"
      @load-template="loadTemplate"
      @load-design="loadDesign"
      @delete-design="eliminarDiseno"
    />

    <TallerAssetModals
      :mode="assetModalMode"
      :business-logo="authStore.user.avatarUrl || '/logo.png'"
      @close="assetModalMode = ''"
      @insert-image-url="addElement('imagen', { src: $event })"
      @insert-sticker="addElement('sticker', { stickerId: $event })"
      @insert-qr="addElement('qr', { qrData: $event.qrData, src: $event.src })"
    />
  </section>
</template>
