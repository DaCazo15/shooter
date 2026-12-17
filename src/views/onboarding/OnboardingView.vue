<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'

const router = useRouter()
const authStore = useAuthStore()

const pasoActual = ref(0)
const nombreMarca = ref(authStore.user.businessName !== 'Mi Negocio' ? authStore.user.businessName : '')
const monedaSeleccionada = ref(authStore.user.currency || 'USD')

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
    descripcion: 'Fracciona insumos por paquete o rollo, suma tus horas de taller y define tu margen de ganancia real.',
    destacado: 'Calculadora + Catálogo en 1 clic'
  },
  {
    icono: 'bi-clipboard2-check-fill',
    titulo: 'Cobra anticipos y controla tu taller',
    descripcion: 'Registra pedidos con abono del 50%, controla el saldo pendiente por cobrar y envía comprobantes por WhatsApp.',
    destacado: 'Pedidos, Abonos & Caja Multimoneda'
  },
  {
    icono: 'bi-shop-window',
    titulo: 'Configura tu taller en segundos',
    descripcion: 'Personaliza el nombre de tu marca y tu moneda principal antes de crear tu cuenta.',
    destacado: 'Paso final de configuración'
  }
]

const slideActual = computed(() => slides[pasoActual.value])
const esUltimoPaso = computed(() => pasoActual.value === slides.length - 1)

const guardarYIrA = (routeName) => {
  const monedaObj = monedas.find(m => m.codigo === monedaSeleccionada.value) || monedas[0]
  authStore.completarOnboarding({
    businessName: nombreMarca.value.trim() || undefined,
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
  <div class="min-h-screen bg-brand-surface text-brand-ink flex flex-col justify-between p-6 pt-safe pb-safe">
    <!-- Barra superior -->
    <div class="max-w-md mx-auto w-full flex items-center justify-between">
      <button
        v-if="pasoActual > 0"
        type="button"
        @click="pasoActual--"
        class="p-2 rounded-xl text-gray-500 hover:bg-brand-surface-alt transition text-xs font-bold flex items-center gap-1"
      >
        <i class="bi bi-arrow-left"></i> Atrás
      </button>
      <div v-else class="w-14"></div>

      <!-- Indicadores -->
      <div class="flex items-center gap-1.5">
        <span
          v-for="(_, idx) in slides"
          :key="idx"
          class="h-2 rounded-full transition-all duration-300"
          :class="idx === pasoActual ? 'w-7 bg-brand-primary' : 'w-2 bg-brand-border'"
        ></span>
      </div>

      <button
        type="button"
        @click="guardarYIrA('login')"
        class="text-xs font-bold text-gray-500 hover:text-brand-primary transition px-2 py-1"
      >
        Omitir
      </button>
    </div>

    <!-- Contenido central -->
    <div class="max-w-md mx-auto w-full my-auto py-8 space-y-6 text-center">
      <div class="w-20 h-20 mx-auto rounded-3xl bg-brand-primary-soft border border-brand-border text-brand-primary flex items-center justify-center text-4xl shadow-sm">
        <i :class="['bi', slideActual.icono]"></i>
      </div>

      <div class="space-y-2.5">
        <span class="inline-block px-3 py-1 rounded-full bg-brand-surface-alt text-brand-primary text-[11px] font-bold uppercase tracking-wider">
          {{ slideActual.destacado }}
        </span>
        <h1 class="text-2xl sm:text-3xl font-serif-title font-bold text-brand-ink leading-tight">
          {{ slideActual.titulo }}
        </h1>
        <p class="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-sm mx-auto">
          {{ slideActual.descripcion }}
        </p>
      </div>

      <!-- Formulario rápido en el último paso -->
      <div v-if="esUltimoPaso" class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-4 text-left">
        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
            Nombre de tu taller o marca
          </label>
          <input
            v-model="nombreMarca"
            type="text"
            placeholder="Ej. Taller Luna Artesanal"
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

    <!-- Pie de navegación -->
    <div class="max-w-md mx-auto w-full space-y-2.5 pb-2">
      <button
        type="button"
        @click="siguiente"
        class="w-full py-3.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>{{ esUltimoPaso ? 'Crear mi cuenta' : 'Continuar' }}</span>
        <i :class="esUltimoPaso ? 'bi bi-person-plus-fill' : 'bi bi-arrow-right'"></i>
      </button>

      <button
        v-if="esUltimoPaso"
        type="button"
        @click="guardarYIrA('login')"
        class="w-full py-2.5 text-xs font-bold text-brand-primary hover:underline cursor-pointer"
      >
        Ya tengo cuenta · Iniciar sesión
      </button>
    </div>
  </div>
</template>
