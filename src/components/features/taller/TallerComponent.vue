<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useTaller } from '../../../composables/useTaller'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { crearElementoBase, generarPlantillasTaller } from './tallerConstants'
import TallerToolbar from './TallerToolbar.vue'
import TallerCanvas from './TallerCanvas.vue'
import TallerInspector from './TallerInspector.vue'
import TallerSavedModal from './TallerSavedModal.vue'
import TallerAssetModals from './TallerAssetModals.vue'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()
const { catalogo, iniciarEscuchaCatalogo, detenerEscucha: detenerCatalogo } = useCatalogo()
const {
  cargarBorradorLocal,
  guardarBorradorLocal,
  limpiarBorradorLocal,
  exportarPng,
  exportarPdf
} = useTaller()

const plantillas = computed(() =>
  generarPlantillasTaller(authStore.user.businessName || 'Wanter')
)

const clone = (val) => JSON.parse(JSON.stringify(val))

const borrador = cargarBorradorLocal()
const plantillaInicial = plantillas.value[0]
const disenoActual = reactive({
  titulo: borrador?.titulo || plantillaInicial.titulo,
  formato: borrador?.formato || plantillaInicial.formato,
  fondoColor: borrador?.fondoColor || plantillaInicial.fondoColor,
  fondoGradiente: borrador?.fondoGradiente ?? plantillaInicial.fondoGradiente,
  elementos: clone(borrador?.elementos || plantillaInicial.elementos)
})

const selectedId = ref('')
const history = ref([])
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

let draftTimer = null
watch(
  disenoActual,
  () => {
    if (draftTimer) clearTimeout(draftTimer)
    draftTimer = setTimeout(() => {
      guardarBorradorLocal(disenoActual)
    }, 250)
  },
  { deep: true }
)

const volverAlDashboard = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: isOnline.value ? 'dashboard-calculadora' : 'dashboard-pedidos' })
  }
}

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

const handleOpenAssetModal = (mode) => {
  if ((mode === 'stock' || mode === 'url') && !isOnline.value) {
    notifyOfflineRequired()
    return
  }
  assetModalMode.value = mode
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
  disenoActual.titulo = tpl.titulo
  disenoActual.formato = tpl.formato
  disenoActual.fondoColor = tpl.fondoColor
  disenoActual.fondoGradiente = tpl.fondoGradiente || ''
  disenoActual.elementos = clone(tpl.elementos)
  selectedId.value = ''
  galeriaAbierta.value = false
  scrollAMesaTrabajo()
}

const handleResetCanvas = () => {
  pushHistory()
  const base = plantillas.value[0]
  disenoActual.titulo = 'Nuevo diseño'
  disenoActual.formato = base.formato
  disenoActual.fondoColor = '#FFFFFF'
  disenoActual.fondoGradiente = ''
  disenoActual.elementos = []
  selectedId.value = ''
  limpiarBorradorLocal()
  toast.info('Lienzo limpio listo para diseñar')
}

const handleExport = async (tipo) => {
  exportando.value = true
  try {
    if (tipo === 'pdf') {
      const res = await exportarPdf(clone(disenoActual))
      toast.success(res?.method === 'android_downloads' ? `Guardado en ${res.location}` : 'Tarjeta exportada en PDF')
    } else {
      const res = await exportarPng(clone(disenoActual))
      toast.success(res?.method === 'android_downloads' ? `Guardado en ${res.location}` : 'Tarjeta descargada en PNG')
    }
  } catch (err) {
    toast.error(err?.message || 'Error exportando tarjeta')
  } finally {
    exportando.value = false
  }
}

onMounted(() => {
  iniciarEscuchaCatalogo()
})

onBeforeUnmount(() => {
  if (draftTimer) clearTimeout(draftTimer)
  guardarBorradorLocal(disenoActual)
  detenerCatalogo()
})
</script>

<template>
  <section class="min-h-screen flex flex-col">
    <!-- Cabecera mínima de estudio: solo Volver + archivo + descarga directa -->
    <header class="sticky top-0 z-40 pt-safe bg-white/95 backdrop-blur-md border-b border-brand-border">
      <div class="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="taller-back-btn"
          @click="volverAlDashboard"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-brand-surface hover:bg-brand-surface-alt border border-brand-border text-xs font-extrabold text-brand-ink transition shrink-0 cursor-pointer"
        >
          <i class="bi bi-arrow-left text-sm"></i>
          <span>Volver</span>
        </button>

        <input
          v-model="disenoActual.titulo"
          type="text"
          aria-label="Nombre del diseño"
          placeholder="Nombre del archivo..."
          class="min-w-0 flex-1 max-w-xs px-3 py-2 rounded-2xl bg-brand-surface border border-brand-border text-xs font-bold text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="galeriaAbierta = true"
            class="px-3 py-2 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border text-xs font-bold text-brand-ink transition cursor-pointer"
            title="Plantillas rápidas"
          >
            <i class="bi bi-collection-fill text-brand-primary"></i>
            <span class="hidden sm:inline ml-1.5">Plantillas</span>
          </button>

          <button
            type="button"
            :disabled="exportando"
            @click="handleExport('png')"
            class="px-3 py-2 rounded-2xl bg-brand-ink hover:bg-brand-ink-soft text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            <i class="bi bi-file-earmark-image sm:mr-1"></i>
            <span>PNG</span>
          </button>

          <button
            type="button"
            :disabled="exportando"
            @click="handleExport('pdf')"
            class="px-3 py-2 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            <i class="bi bi-file-earmark-pdf-fill sm:mr-1"></i>
            <span>PDF</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Área principal de trabajo -->
    <div class="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 space-y-3">
      <!-- Barra flotante de estudio: Herramientas (izq), guías/reglas/limpiar y Capa seleccionada (der) -->
      <div class="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="taller-tools-btn"
            @click="sidebarCapaAbierto = false; sidebarHerramientasAbierto = true"
            class="px-3.5 py-2 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border shadow-sm text-xs font-extrabold text-brand-ink transition flex items-center gap-1.5 cursor-pointer"
          >
            <i class="bi bi-tools text-brand-primary"></i>
            <span>Herramientas</span>
          </button>

          <button
            type="button"
            :disabled="history.length === 0"
            @click="undo"
            title="Deshacer último cambio"
            aria-label="Deshacer último cambio"
            class="px-3 py-2 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border shadow-sm text-xs font-bold text-gray-600 disabled:opacity-40 cursor-pointer"
          >
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>

          <button
            type="button"
            @click="handleResetCanvas"
            title="Limpiar lienzo"
            aria-label="Limpiar lienzo"
            class="px-3 py-2 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border shadow-sm text-xs font-bold text-gray-600 cursor-pointer"
          >
            <i class="bi bi-eraser"></i>
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <label class="inline-flex items-center gap-1 px-2.5 py-2 rounded-2xl bg-white border border-brand-border shadow-sm text-[11px] font-bold text-brand-ink cursor-pointer">
            <input v-model="showRulers" @change="scrollAMesaTrabajo" type="checkbox" class="accent-brand-primary" />
            <span>Reglas</span>
          </label>

          <label class="inline-flex items-center gap-1 px-2.5 py-2 rounded-2xl bg-white border border-brand-border shadow-sm text-[11px] font-bold text-brand-ink cursor-pointer">
            <input v-model="showGuides" @change="scrollAMesaTrabajo" type="checkbox" class="accent-brand-primary" />
            <span>Guías</span>
          </label>

          <button
            v-if="elementoSeleccionado"
            type="button"
            data-testid="taller-layer-btn"
            @click="sidebarHerramientasAbierto = false; sidebarCapaAbierto = true"
            class="px-3.5 py-2 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white shadow-sm text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer"
          >
            <i class="bi bi-sliders"></i>
            <span class="capitalize">Capa: {{ elementoSeleccionado.tipo }}</span>
          </button>
        </div>
      </div>

      <!-- Barra rápida cuando Pincel está activo -->
      <div
        v-if="brushActive"
        class="px-4 py-2.5 rounded-2xl bg-brand-accent-soft border border-brand-accent/30 flex flex-wrap items-center justify-between gap-3 text-xs"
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
      <div ref="mesaTrabajoRef" class="w-full scroll-mt-32 pb-6">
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
      @open-modal="handleOpenAssetModal"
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
      :plantillas="plantillas"
      @close="galeriaAbierta = false"
      @load-template="loadTemplate"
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
