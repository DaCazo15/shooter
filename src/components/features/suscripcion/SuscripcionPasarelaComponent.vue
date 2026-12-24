<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { mapMetodoToBackendProvider, useSuscripcion } from '../../../composables/useSuscripcion'
import { useToast } from '../../../composables/useToast'
import { PASARELA_METODOS, getPlanById } from './suscripcionPlanes'
import PaymentMethodSelect from './PaymentMethodSelect.vue'
import ComprobantePagoForm from './ComprobantePagoForm.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()
const {
  procesando,
  statusLoaded,
  configCobro,
  providersConfigured,
  cargarEstadoSuscripcion,
  enviarComprobantePago,
  iniciarPago
} = useSuscripcion()

const plan = computed(() => getPlanById(String(route.query?.plan || 'medio')))
const ciclo = computed(() => (String(route.query?.ciclo) === 'anual' ? 'anual' : 'mensual'))
const montoUsd = computed(() => (ciclo.value === 'anual' ? plan.value.precioAnual : plan.value.precioMensual))

watch(
  montoUsd,
  (monto) => {
    if (monto <= 0) {
      router.replace({ name: 'dashboard-suscripcion' })
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (isOnline.value && montoUsd.value > 0) {
    cargarEstadoSuscripcion()
  }
})

const metodoSeleccionado = ref('pago_movil')
const numeroReferencia = ref('')
const archivoComprobante = ref(null)
const envioResultado = ref(null)

const metodoActual = computed(
  () => PASARELA_METODOS.find((m) => m.id === metodoSeleccionado.value) || PASARELA_METODOS[0]
)

const backendProveedor = computed(() => mapMetodoToBackendProvider(metodoSeleccionado.value))

const datosReceptorActual = computed(() => configCobro.value?.[backendProveedor.value] || {})

const tieneApiDirectaActiva = computed(() => {
  if (metodoSeleccionado.value === 'visa') return Boolean(providersConfigured.value?.stripe)
  if (metodoSeleccionado.value === 'okx_pay') return Boolean(providersConfigured.value?.okx_pay)
  if (metodoSeleccionado.value === 'binance_pay') return Boolean(providersConfigured.value?.binance_pay)
  return false
})

const esFlujoComprobante = computed(
  () => metodoActual.value.modo === 'manual' && !tieneApiDirectaActiva.value
)

const volverAPlanes = () => {
  router.push({ name: 'dashboard-suscripcion' })
}

const procesarPasoPasarela = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (procesando.value) return

  if (esFlujoComprobante.value) {
    const res = await enviarComprobantePago({
      planId: plan.value.id,
      ciclo: ciclo.value,
      metodoId: metodoSeleccionado.value,
      numeroReferencia: numeroReferencia.value,
      archivo: archivoComprobante.value
    })

    if (res?.ok && res.payment) {
      envioResultado.value = res.payment
      toast.success('Comprobante enviado. Espera la confirmación de tu referencia.')
      return
    }

    toast.error(res?.message || 'No se pudo enviar el comprobante.')
    return
  }

  const res = await iniciarPago({
    planId: plan.value.id,
    ciclo: ciclo.value,
    metodoId: metodoSeleccionado.value
  })

  if (res?.ok && res.order?.checkoutUrl) {
    window.location.assign(res.order.checkoutUrl)
    return
  }

  if (res?.error === 'PROVIDER_NOT_CONFIGURED') {
    toast.info(
      `Stripe Visa requiere activar las credenciales (${(res.missingSecrets || []).join(', ')}) en Supabase.`
    )
    return
  }

  toast.error(res?.message || 'No se pudo generar la orden de pago.')
}
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-4">
    <!-- Cabecera limpia -->
    <div class="flex flex-col gap-2.5">
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="pasarela-back-btn"
          @click="volverAPlanes"
          class="px-3 py-1.5 rounded-xl border border-brand-border bg-white hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
        >
          <span>Volver a planes</span>
        </button>

        <span class="px-2.5 py-1 rounded-full bg-white border border-brand-border text-[11px] font-bold text-brand-ink whitespace-nowrap">
          Plan {{ plan.nombre }} · {{ ciclo === 'anual' ? 'Anual' : 'Mensual' }}
        </span>
      </div>

      <div class="flex items-baseline justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink">Pasarela de Pago</h1>
          <p class="text-xs text-gray-500">Elige cómo pagar y reporta tu comprobante</p>
        </div>

        <span class="text-lg sm:text-xl font-extrabold text-brand-ink shrink-0">
          ${{ montoUsd }} USD
        </span>
      </div>
    </div>

    <div
      v-if="!isOnline"
      data-testid="pasarela-offline-banner"
      class="p-3 bg-zinc-100 text-zinc-700 border border-zinc-300 rounded-2xl text-xs font-semibold flex items-center gap-2"
    >
      <i class="bi bi-wifi-off text-zinc-500 text-base shrink-0"></i>
      <span>Sin conexión a internet. La pasarela quedó inhabilitada hasta reconectarte.</span>
    </div>

    <!-- Estado tras enviar comprobante -->
    <div
      v-if="envioResultado"
      data-testid="pasarela-envio-confirmacion"
      class="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
          <i class="bi bi-clock-history"></i>
          En verificación de referencia
        </span>

        <span
          v-if="envioResultado.datosVerificadosAuto"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold"
        >
          <i class="bi bi-check-circle-fill"></i>
          Datos y fecha verificados
        </span>
      </div>

      <div>
        <h2 class="text-base font-extrabold text-brand-ink">
          Comprobante recibido · Ref. {{ envioResultado.numeroReferencia }}
        </h2>
        <p class="text-xs text-gray-600 mt-1 leading-relaxed">
          Registramos tu comprobante del Plan {{ plan.nombre }}. Por favor espera un tiempo mientras nuestro equipo confirma el número de referencia y activa tu suscripción.
        </p>
      </div>

      <button
        type="button"
        @click="volverAPlanes"
        class="px-4 py-2 rounded-xl bg-brand-ink hover:bg-zinc-800 text-white text-xs font-bold transition cursor-pointer"
      >
        Volver a Suscripción
      </button>
    </div>

    <div
      v-else
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-55 grayscale select-none' : ''"
      class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
    >
      <!-- Columna izquierda: Select personalizado + Formulario de comprobante cuando aplique -->
      <div class="lg:col-span-7 space-y-3">
        <PaymentMethodSelect
          v-model="metodoSeleccionado"
          :options="PASARELA_METODOS"
        />

        <ComprobantePagoForm
          v-if="esFlujoComprobante"
          :metodo="metodoActual"
          :datos-receptor="datosReceptorActual"
          :monto-usd="montoUsd"
          v-model:referencia="numeroReferencia"
          v-model:archivo="archivoComprobante"
        />
      </div>

      <!-- Columna derecha: Resumen plano en 1 solo bloque -->
      <aside class="lg:col-span-5 bg-white p-4 rounded-2xl border border-brand-border shadow-xs space-y-3.5">
        <h2 class="text-sm font-bold text-brand-ink border-b border-brand-surface pb-2">
          Resumen
        </h2>

        <div class="space-y-1.5 text-xs">
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Comercio</span>
            <span class="font-bold text-brand-ink truncate max-w-44">{{ authStore.user?.businessName || 'Mi Negocio' }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Plan</span>
            <span class="font-bold text-brand-ink">{{ plan.nombre }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Ciclo</span>
            <span class="font-bold text-brand-ink capitalize">{{ ciclo }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Método</span>
            <span class="font-bold text-brand-primary">{{ metodoActual.nombre }}</span>
          </div>
        </div>

        <div class="border-t border-brand-border pt-2.5 flex items-baseline justify-between">
          <span class="text-xs font-bold text-gray-600">Total</span>
          <div class="text-right">
            <span class="text-xl font-extrabold text-brand-ink">${{ montoUsd }}</span>
            <span class="block text-[10px] text-gray-400">USD / equivalente</span>
          </div>
        </div>

        <button
          type="button"
          data-testid="pasarela-submit-btn"
          :disabled="procesando"
          @click="procesarPasoPasarela"
          class="w-full py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          {{
            procesando
              ? 'Verificando y enviando...'
              : esFlujoComprobante
                ? 'Enviar comprobante'
                : `Pagar con ${metodoActual.nombre}`
          }}
        </button>

        <p
          v-if="!esFlujoComprobante && statusLoaded && !tieneApiDirectaActiva"
          class="text-[11px] text-amber-700 text-center"
        >
          Stripe Visa requiere llaves activas de comercio internacional.
        </p>
      </aside>
    </div>
  </div>
</template>
