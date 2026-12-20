<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { NICHE_OPTIONS } from '../../data/niches'

const router = useRouter()
const authStore = useAuthStore()

const pasoActual = ref(0)
const nombreMarca = ref(authStore.user.businessName !== 'Mi Negocio' ? authStore.user.businessName : '')
const monedaSeleccionada = ref(authStore.user.currency || 'USD')
const rubroSeleccionado = ref(authStore.user.businessNiche || 'ropa')

const monedas = [
  { codigo: 'USD', simbolo: '$', etiqueta: 'USD ($)' },
  { codigo: 'VES', simbolo: 'Bs.', etiqueta: 'VES (Bs.)' },
  { codigo: 'EUR', simbolo: '€', etiqueta: 'EUR (€)' },
  { codigo: 'COP', simbolo: '$', etiqueta: 'COP ($)' },
  { codigo: 'MXN', simbolo: '$', etiqueta: 'MXN ($)' }
]

const slides = [
  {
    icono: 'bi-calculator-fill',
    titulo: 'Calcula precios sin regalar tu trabajo',
    descripcion: 'Fracciona insumos por paquete o rollo, suma tus horas de taller y define tu margen de ganancia real.'
  },
  {
    icono: 'bi-clipboard2-check-fill',
    titulo: 'Cobra anticipos y controla tu taller',
    descripcion: 'Registra pedidos con abono del 50%, controla el saldo pendiente por cobrar y envía comprobantes por WhatsApp.'
  },
  {
    id: 'rubro',
    icono: 'bi-stars',
    titulo: '¿Qué vendes o produces?',
    descripcion: 'Elige tu rubro para pre-configurar tu Calculadora y la categoría principal de tu Catálogo.'
  },
  {
    id: 'marca',
    icono: 'bi-shop-window',
    titulo: 'Configura tu marca en segundos',
    descripcion: 'Personaliza el nombre de tu negocio y tu moneda principal antes de crear tu cuenta.'
  }
]

const slideActual = computed(() => slides[pasoActual.value])
const esPasoRubro = computed(() => slideActual.value?.id === 'rubro')
const esUltimoPaso = computed(() => pasoActual.value === slides.length - 1)

const guardarYIrA = (routeName) => {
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
  <div class="min-h-screen bg-brand-ink text-white flex flex-col justify-between p-4 sm:p-6 pt-safe pb-safe relative overflow-hidden">
    <!-- Brillos ambientales consistentes con Intro / Login -->
    <div class="absolute -top-28 -right-28 w-80 h-80 bg-brand-primary/30 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-28 -left-28 w-80 h-80 bg-brand-primary-light/15 rounded-full blur-3xl pointer-events-none"></div>

    <!-- Barra superior -->
    <div class="max-w-md mx-auto w-full flex items-center justify-between relative z-10 pt-1">
      <button
        v-if="pasoActual > 0"
        type="button"
        @click="pasoActual--"
        class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-brand-surface border border-white/10 transition text-xs font-bold flex items-center gap-1 cursor-pointer"
      >
        <i class="bi bi-arrow-left"></i> Atrás
      </button>
      <div v-else class="flex items-center gap-2.5">
        <div class="w-12 h-12 rounded-2xl bg-brand-surface p-0.5 flex items-center justify-center shadow-sm">
          <img src="/logo.png" alt="Wanter" class="w-full h-full object-contain rounded-xl" />
        </div>
        <span class="font-serif-title text-base font-extrabold text-brand-surface">Wanter</span>
      </div>

      <!-- Indicadores -->
      <div class="flex items-center gap-1.5">
        <span
          v-for="(_, idx) in slides"
          :key="idx"
          class="h-2 rounded-full transition-all duration-300"
          :class="idx === pasoActual ? 'w-7 bg-brand-primary' : 'w-2 bg-white/25'"
        ></span>
      </div>

      <button
        type="button"
        @click="guardarYIrA('login')"
        class="text-xs font-bold text-brand-primary-light hover:text-white transition px-2.5 py-1.5 rounded-xl hover:bg-white/10 cursor-pointer"
      >
        Omitir
      </button>
    </div>

    <!-- Tarjeta central unificada con Login / Registro -->
    <div class="max-w-md mx-auto w-full my-auto py-6 relative z-10">
      <div class="bg-brand-surface text-brand-ink rounded-3xl p-6 sm:p-8 shadow-2xl border border-brand-border/40 space-y-6 text-center">
        <div class="w-20 h-20 mx-auto rounded-3xl bg-brand-primary text-brand-surface flex items-center justify-center text-3xl shadow-lg shadow-brand-primary/25">
          <i :class="['bi', slideActual.icono]"></i>
        </div>

        <div class="space-y-2.5">
          <h1 class="text-2xl sm:text-3xl font-serif-title font-bold text-brand-ink leading-tight">
            {{ slideActual.titulo }}
          </h1>
          <p class="text-xs sm:text-sm text-gray-600 leading-relaxed max-w-sm mx-auto">
            {{ slideActual.descripcion }}
          </p>
        </div>

        <!-- Selector visual de rubro en el paso 3 -->
        <div v-if="esPasoRubro" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
          <button
            v-for="niche in NICHE_OPTIONS"
            :key="niche.id"
            type="button"
            :data-testid="`niche-card-${niche.id}`"
            @click="rubroSeleccionado = niche.id"
            class="p-3.5 rounded-2xl border-2 transition cursor-pointer flex items-start gap-3"
            :class="rubroSeleccionado === niche.id
              ? 'border-brand-primary bg-brand-primary-soft/50 shadow-xs'
              : 'border-brand-border bg-white hover:bg-brand-surface-alt'"
          >
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0 border"
              :class="niche.colorBadge"
            >
              <i :class="['bi', niche.icono]"></i>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-brand-ink leading-tight">{{ niche.titulo }}</p>
              <p class="text-[11px] text-gray-500 mt-0.5 leading-snug">{{ niche.descripcion }}</p>
            </div>
          </button>
        </div>

        <!-- Formulario rápido en el último paso -->
        <div v-if="esUltimoPaso" class="bg-white p-4 sm:p-5 rounded-2xl border border-brand-border shadow-xs space-y-4 text-left">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
              Nombre de tu taller o marca
            </label>
            <input
              v-model="nombreMarca"
              type="text"
              placeholder="Taller Luna Artesanal"
              class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary font-semibold"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1.5">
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
                  : 'bg-brand-surface text-gray-700 border-brand-border hover:bg-brand-surface-alt'"
              >
                {{ m.etiqueta }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Pie de navegación -->
    <div class="max-w-md mx-auto w-full space-y-2.5 pb-2 relative z-10">
      <button
        type="button"
        @click="siguiente"
        class="w-full py-3.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-2xl shadow-xl transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>{{ esUltimoPaso ? 'Crear mi cuenta' : 'Continuar' }}</span>
        <i :class="esUltimoPaso ? 'bi bi-person-plus-fill' : 'bi bi-arrow-right'"></i>
      </button>

      <button
        v-if="esUltimoPaso"
        type="button"
        @click="guardarYIrA('login')"
        class="w-full py-2.5 text-xs font-bold text-brand-primary-light hover:text-white transition cursor-pointer"
      >
        Ya tengo cuenta · Iniciar sesión
      </button>
    </div>
  </div>
</template>
