<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import gsap from 'gsap'
import { useAuthStore } from '../../stores/authStore'
import { NICHE_OPTIONS } from '../../data/niches'
import Tilt3DCard from '../../components/ui/Tilt3DCard.vue'
import Model3DViewer from '../../components/ui/Model3DViewer.vue'
import BusinessNameAvailability from '../../components/ui/BusinessNameAvailability.vue'
import { useModelPreloader } from '../../composables/useModelPreloader'
import { useBusinessNameCheck } from '../../composables/useBusinessNameCheck'
import { buildPublicStoreLinks, sanitizeBusinessName } from '../../utils/subdomain'

const router = useRouter()
const authStore = useAuthStore()
const { preloadAllModels } = useModelPreloader()

const pasoActual = ref(0)
const nombreMarca = ref(authStore.user.businessName !== 'Mi Negocio' ? authStore.user.businessName : '')
const {
  checking: checkingBrand,
  available: brandAvailable,
  reason: brandReason,
  suggestions: brandSuggestions,
  verificarAhora: verificarMarcaAhora,
  programarVerificacion: programarVerificacionMarca
} = useBusinessNameCheck()

const actualizarNombreMarca = (val) => {
  const clean = sanitizeBusinessName(val)
  nombreMarca.value = clean
  programarVerificacionMarca(clean)
}

const elegirSugerenciaMarca = (alt) => {
  nombreMarca.value = sanitizeBusinessName(alt)
  verificarMarcaAhora(nombreMarca.value)
}
const monedaSeleccionada = ref(authStore.user.currency || 'USD')
const rubroSeleccionado = ref(authStore.user.businessNiche || 'ropa')
const visualRef = ref(null)
let floatTween = null

const monedas = [
  { codigo: 'USD', simbolo: '$', etiqueta: 'USD ($)' },
  { codigo: 'VES', simbolo: 'Bs.', etiqueta: 'VES (Bs.)' },
  { codigo: 'EUR', simbolo: '€', etiqueta: 'EUR (€)' },
  { codigo: 'COP', simbolo: '$', etiqueta: 'COP ($)' },
  { codigo: 'MXN', simbolo: '$', etiqueta: 'MXN ($)' }
]

const slides = [
  {
    id: 'calculadora',
    modelo: '/models/slide-calculadora.glb',
    imagen: '/images/3d/slide-calculadora.jpg',
    companero: '/images/3d/mascot-copilot.jpg',
    etiqueta: 'Paso 1 · Calculadora Inteligente',
    titulo: 'Calcula precios',
    descripcion: 'Fracciona insumos por paquete, rollo o unidad. Suma tus horas de taller y define tu margen de ganancia real.'
  },
  {
    id: 'pedidos',
    modelo: '/models/slide-pedidos.glb',
    imagen: '/images/3d/slide-pedidos.jpg',
    companero: '/images/3d/mascot-copilot.jpg',
    etiqueta: 'Paso 2 · Pedidos & Caja',
    titulo: 'Controla tu taller',
    descripcion: 'Registra pedidos, anticipos y abonos del 50%, controla el saldo pendiente por cobrar y envía comprobantes.'
  },
  {
    id: 'rubro',
    etiqueta: 'Paso 3 · Tu Nicho',
    titulo: '¿Qué vendes?',
    descripcion: 'Elige tu rubro para configurar tu Calculadora.'
  },
  {
    id: 'marca',
    modelo: '/models/slide-tienda.glb',
    imagen: '/images/3d/slide-tienda.jpg',
    companero: '/images/3d/mascot-maker.jpg',
    etiqueta: 'Paso 4 · Identidad',
    titulo: 'Configura tu marca',
    descripcion: 'Personaliza el nombre de tu negocio y tu moneda principal.'
  }
]

const slideActual = computed(() => slides[pasoActual.value])
const esPasoRubro = computed(() => slideActual.value?.id === 'rubro')
const esUltimoPaso = computed(() => pasoActual.value === slides.length - 1)

const animarVisual = () => {
  nextTick(() => {
    if (floatTween) {
      floatTween.kill()
      floatTween = null
    }
    if (!visualRef.value) return
    gsap.fromTo(
      visualRef.value,
      { scale: 0.94, opacity: 0, y: 10 },
      { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' }
    )
    floatTween = gsap.to(visualRef.value, {
      y: -5,
      duration: 2.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: 0.45
    })
  })
}

watch(pasoActual, animarVisual)
onMounted(() => {
  preloadAllModels()
  animarVisual()
})
onBeforeUnmount(() => {
  if (floatTween) floatTween.kill()
})

const guardarYIrA = async (routeName) => {
  if (routeName === 'register' && nombreMarca.value.trim()) {
    const check = await verificarMarcaAhora(nombreMarca.value)
    if (check && check.available === false) return
  }
  const monedaObj = monedas.find(m => m.codigo === monedaSeleccionada.value) || monedas[0]
  authStore.completarOnboarding({
    businessName: nombreMarca.value.trim() || undefined,
    businessNiche: rubroSeleccionado.value,
    currency: monedaObj.codigo,
    currencySymbol: monedaObj.simbolo
  })
  router.push({ name: routeName })
}

const siguiente = () => {
  if (!esUltimoPaso.value) {
    pasoActual.value++
  } else {
    guardarYIrA('register')
  }
}
</script>

<template>
  <div class="min-h-[100dvh] bg-white text-brand-ink flex flex-col justify-between p-4 sm:p-6 pt-safe-4 pb-safe-4 overflow-y-auto">
    <!-- Barra superior: botones grises + progreso verde/gris -->
    <div class="max-w-md mx-auto w-full flex items-center justify-between pt-1">
      <button
        v-if="pasoActual > 0"
        type="button"
        @click="pasoActual--"
        class="px-3.5 py-2 rounded-xl bg-zinc-200 hover:bg-zinc-300 text-zinc-800 border border-zinc-300 transition text-xs font-bold flex items-center gap-1.5 cursor-pointer"
      >
        Atrás
      </button>
      <div v-else class="flex items-center gap-2">
        <div class="w-10 h-10 rounded-xl bg-brand-ink p-1.5 flex items-center justify-center shadow-sm">
          <img src="/logo.png" alt="Wanter" class="w-full h-full object-contain rounded-md" />
        </div>
        <span class="font-serif-title text-base font-extrabold text-brand-ink">Wanter</span>
      </div>

      <!-- Indicadores -->
      <div class="flex items-center gap-1.5">
        <span
          v-for="(s, idx) in slides"
          :key="s.id"
          class="h-2 rounded-full transition-all duration-300"
          :class="idx === pasoActual ? 'w-7 bg-brand-primary' : 'w-2 bg-zinc-300'"
        ></span>
      </div>

      <button
        type="button"
        @click="guardarYIrA('login')"
        class="text-xs font-bold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-200 transition px-3 py-2 rounded-xl cursor-pointer"
      >
        Omitir
      </button>
    </div>

    <!-- Tarjeta oscura principal sobre fondo blanco -->
    <div class="max-w-md mx-auto w-full my-auto py-4">
      <div class="bg-brand-ink text-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-zinc-800 space-y-5 text-center relative overflow-hidden">
        <!-- Halo terracota exclusivo de la animación del objeto 3D -->
        <div
          v-if="!esPasoRubro"
          class="absolute top-12 left-1/2 -translate-x-1/2 w-48 h-24 bg-brand-accent/25 rounded-full blur-3xl animate-pulse pointer-events-none"
        ></div>

        <!-- Render 3D interactivo .glb (precargado detrás del skeleton inicial, sin barra de carga) + mascota compañera -->
        <div v-if="!esPasoRubro" ref="visualRef" class="relative mx-auto w-44 h-44 sm:w-48 sm:h-48 z-10">
          <div class="w-full h-full rounded-3xl bg-brand-surface p-1.5 shadow-xl border border-zinc-700/70 overflow-hidden">
            <Model3DViewer
              :src="slideActual.modelo"
              :alt="slideActual.titulo"
              camera-orbit="90deg 75deg 105%"
              auto-rotate
              class="rounded-2xl"
            />
          </div>
          <!-- Mascota correlacionada en esquina (Copiloto B o Artesano A) -->
          <div
            v-if="slideActual.companero"
            class="absolute -bottom-2 -right-3 w-14 h-14 rounded-2xl bg-brand-surface p-1 shadow-xl border-2 border-brand-ink overflow-hidden pointer-events-none"
          >
            <img
              :src="slideActual.companero"
              alt="Mascota Wanter"
              class="w-full h-full object-cover rounded-xl"
            />
          </div>
        </div>

        <div class="space-y-2 relative z-10">
          <span class="inline-block text-[10px] font-bold uppercase tracking-widest text-brand-primary-light">
            {{ slideActual.etiqueta }}
          </span>
          <h1 class="text-2xl sm:text-3xl font-serif-title font-bold text-white leading-tight">
            {{ slideActual.titulo }}
          </h1>
          <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-sm mx-auto">
            {{ slideActual.descripcion }}
          </p>
        </div>

        <!-- Selector visual 3D interactivo de rubro en el paso 3 -->
        <div v-if="esPasoRubro" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left relative z-10">
          <Tilt3DCard
            v-for="niche in NICHE_OPTIONS"
            :key="niche.id"
            :max-tilt="10"
            :scale="1.02"
            :glare-opacity="0.14"
            class="rounded-2xl"
          >
            <button
              type="button"
              :data-testid="`niche-card-${niche.id}`"
              @click="rubroSeleccionado = niche.id"
              class="w-full h-full p-3 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3 relative overflow-hidden text-left"
              :class="rubroSeleccionado === niche.id
                ? 'border-brand-primary bg-zinc-800 shadow-lg'
                : 'border-zinc-700/80 bg-brand-ink-soft hover:bg-zinc-800'"
            >
              <div
                v-if="rubroSeleccionado === niche.id"
                class="absolute -left-2 top-1/2 -translate-y-1/2 w-16 h-16 bg-brand-accent/25 rounded-full blur-xl animate-pulse pointer-events-none"
              ></div>
              <div class="w-14 h-14 rounded-xl bg-brand-surface p-0.5 shrink-0 overflow-hidden shadow-md relative z-10">
                <img :src="niche.imagen" :alt="niche.titulo" class="w-full h-full object-cover rounded-lg" />
              </div>
              <div class="min-w-0 relative z-10">
                <p class="text-xs font-extrabold text-white leading-tight">{{ niche.titulo }}</p>
                <p class="text-[11px] text-zinc-400 mt-0.5 leading-snug">{{ niche.descripcion }}</p>
              </div>
            </button>
          </Tilt3DCard>
        </div>

        <!-- Formulario oscuro en el último paso -->
        <div v-if="esUltimoPaso" class="bg-brand-ink-soft p-4 sm:p-5 rounded-2xl border border-zinc-700/80 space-y-4 text-left relative z-10">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
              Nombre de tu taller o marca
            </label>
            <input
              :value="nombreMarca"
              @input="actualizarNombreMarca($event.target.value)"
              type="text"
              placeholder="Taller Luna Artesanal"
              class="w-full px-3.5 py-2.5 text-xs bg-zinc-900 text-white placeholder-zinc-500 border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-semibold"
            />
            <p class="text-[10px] text-zinc-400 mt-1">
              Solo letras, números y espacios · Tu tienda: <span class="text-emerald-400 font-semibold">{{ buildPublicStoreLinks(nombreMarca || 'tu empresa').webHost }}</span>
            </p>
            <BusinessNameAvailability
              :checking="checkingBrand"
              :available="brandAvailable"
              :reason="brandReason"
              :suggestions="brandSuggestions"
              :dark="true"
              @select="elegirSugerenciaMarca"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
              Moneda principal
            </label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="m in monedas"
                :key="m.codigo"
                type="button"
                @click="monedaSeleccionada = m.codigo"
                class="py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer"
                :class="monedaSeleccionada === m.codigo
                  ? 'bg-brand-primary text-white border-brand-primary shadow-xs'
                  : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'"
              >
                {{ m.etiqueta }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Pie de navegación: botones verde y gris -->
    <div class="max-w-md mx-auto w-full space-y-2.5 pb-2">
      <button
        type="button"
        @click="siguiente"
        class="w-full py-3.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>{{ esUltimoPaso ? 'Crear mi cuenta' : 'Continuar' }}</span>
      </button>

      <button
        v-if="esUltimoPaso"
        type="button"
        @click="guardarYIrA('login')"
        class="w-full py-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 border border-zinc-300 rounded-2xl text-xs font-bold transition cursor-pointer"
      >
        Ya tengo cuenta
      </button>
    </div>
  </div>
</template>
