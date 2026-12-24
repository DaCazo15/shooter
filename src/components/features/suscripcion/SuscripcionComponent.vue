<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useSuscripcion } from '../../../composables/useSuscripcion'
import { useToast } from '../../../composables/useToast'
import { SUSCRIPCION_PLANES, getPlanById } from './suscripcionPlanes'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()
const { suscripcionActual, pagosRecientes, cargarEstadoSuscripcion } = useSuscripcion()

const ciclo = ref('mensual') // 'mensual' | 'anual'

const planActual = computed(() => {
  const activeId = suscripcionActual.value?.plan_id || authStore.user?.planId || 'basico'
  return getPlanById(activeId)
})

const pagoEnVerificacion = computed(() =>
  pagosRecientes.value.find((p) => p?.estado === 'en_verificacion') || null
)

const fechaVencimientoLabel = computed(() => {
  const vence = suscripcionActual.value?.vence_at || authStore.user?.planExpiresAt
  if (!vence) return ''
  try {
    return new Date(vence).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return ''
  }
})

onMounted(async () => {
  if (route.query?.pago === 'ok') {
    toast.success('Pago recibido. Tu suscripción se actualizará al confirmarse en el servidor.')
  } else if (route.query?.pago === 'cancelado') {
    toast.info('Pago cancelado. Tu plan actual sigue intacto.')
  }
  if (isOnline.value) {
    await cargarEstadoSuscripcion()
  }
})

const volverAtras = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: isOnline.value ? 'dashboard-calculadora' : 'dashboard-pedidos' })
  }
}

const precioPlan = (plan) => {
  return ciclo.value === 'anual' ? plan.precioAnual : plan.precioMensual
}

const seleccionarPlan = (plan) => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (plan.id === planActual.value.id) return
  if (precioPlan(plan) === 0) {
    toast.info('El Plan Básico es gratuito y no requiere pasarela de pago.')
    return
  }
  router.push({
    name: 'dashboard-suscripcion-pago',
    query: { plan: plan.id, ciclo: ciclo.value }
  })
}
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-4">
    <!-- Barra superior limpia sin contenedor pesado -->
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="suscripcion-back-btn"
          @click="volverAtras"
          class="px-3 py-1.5 rounded-xl border border-brand-border bg-white hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition inline-flex items-center justify-center cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>Volver</span>
        </button>

        <div class="inline-flex rounded-xl bg-white border border-brand-border p-0.5 text-[11px] font-bold">
          <button
            type="button"
            @click="ciclo = 'mensual'"
            class="px-2.5 py-1 rounded-lg transition cursor-pointer"
            :class="ciclo === 'mensual' ? 'bg-brand-ink text-white' : 'text-gray-600'"
          >
            Mensual
          </button>
          <button
            type="button"
            @click="ciclo = 'anual'"
            class="px-2.5 py-1 rounded-lg transition cursor-pointer"
            :class="ciclo === 'anual' ? 'bg-brand-ink text-white' : 'text-gray-600'"
          >
            Anual -20%
          </button>
        </div>
      </div>

      <div>
        <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink">Suscripción</h1>
        <p class="text-xs text-gray-500">Consulta tu plan activo o elige otro nivel para tu comercio</p>
      </div>
    </div>

    <div
      v-if="!isOnline"
      data-testid="suscripcion-offline-banner"
      class="p-3 bg-zinc-100 text-zinc-700 border border-zinc-300 rounded-2xl text-xs font-semibold flex items-center gap-2"
    >
      <i class="bi bi-wifi-off text-zinc-500 text-base shrink-0"></i>
      <span>Sin conexión a internet. La gestión de suscripción quedó inhabilitada hasta reconectarte.</span>
    </div>

    <div
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-55 grayscale select-none' : ''"
      class="space-y-4"
    >
      <!-- Resumen compacto del plan actual -->
      <div
        data-testid="current-plan-card"
        class="bg-brand-ink text-brand-surface p-4 rounded-2xl border border-brand-ink-soft shadow-xs space-y-2.5"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 mb-0.5">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                Activo
              </span>
              <span class="text-[11px] text-gray-400 truncate">{{ authStore.user?.businessName || 'Mi Negocio' }}</span>
            </div>
            <h2 class="text-base sm:text-lg font-extrabold font-serif-title">Plan {{ planActual.nombre }}</h2>
            <p v-if="fechaVencimientoLabel" class="text-[11px] text-emerald-300 mt-0.5">
              Vigente hasta {{ fechaVencimientoLabel }}
            </p>
          </div>

          <span class="text-lg font-extrabold shrink-0">
            {{ planActual.precioMensual === 0 ? 'Gratis' : `$${planActual.precioMensual}/mes` }}
          </span>
        </div>

        <ul class="flex flex-wrap gap-x-4 gap-y-1 pt-2 border-t border-brand-ink-soft text-[11px] text-gray-300">
          <li v-for="item in planActual.incluye" :key="item" class="inline-flex items-center gap-1.5">
            <i class="bi bi-check-circle-fill text-emerald-400 shrink-0"></i>
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>

      <!-- Aviso si hay pago esperando confirmación del número de referencia -->
      <div
        v-if="pagoEnVerificacion"
        data-testid="pago-en-verificacion-banner"
        class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2"
      >
        <div class="flex items-center gap-2 text-amber-900">
          <i class="bi bi-clock-history text-amber-700 shrink-0"></i>
          <span>
            Pago en verificación (Ref. <strong>{{ pagoEnVerificacion.numero_referencia || pagoEnVerificacion.referencia_externa }}</strong>). Espera la validación de tu referencia para activar el Plan {{ pagoEnVerificacion.plan_id }}.
          </span>
        </div>
        <span
          v-if="pagoEnVerificacion.datos_verificados_auto"
          class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0"
        >
          Datos validados
        </span>
      </div>

      <!-- Los 3 planes en línea horizontal (carrusel compacto en móvil, 3 columnas en escritorio) -->
      <div class="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:pb-0">
        <article
          v-for="plan in SUSCRIPCION_PLANES"
          :key="plan.id"
          :data-testid="`plan-card-${plan.id}`"
          class="w-[78%] min-w-[235px] max-w-[270px] shrink-0 snap-center md:w-auto md:min-w-0 md:max-w-none bg-white p-4 rounded-2xl border shadow-xs flex flex-col justify-between gap-3.5 transition"
          :class="plan.destacado ? 'border-brand-primary ring-1 ring-brand-primary/25' : 'border-brand-border'"
        >
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-base font-extrabold font-serif-title text-brand-ink">{{ plan.nombre }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                :class="plan.destacado ? 'bg-brand-primary text-white' : 'bg-brand-surface-alt text-gray-600'"
              >
                {{ plan.id === planActual.id ? 'Actual' : plan.badge }}
              </span>
            </div>

            <div class="flex items-baseline gap-1">
              <span class="text-2xl font-extrabold text-brand-ink">
                {{ precioPlan(plan) === 0 ? '$0' : `$${precioPlan(plan)}` }}
              </span>
              <span class="text-[11px] text-gray-500">
                {{ precioPlan(plan) === 0 ? '/ siempre' : ciclo === 'anual' ? 'USD / año' : 'USD / mes' }}
              </span>
            </div>

            <p class="text-[11px] text-gray-500 leading-snug">{{ plan.descripcion }}</p>

            <ul class="space-y-1.5 pt-2 border-t border-brand-surface text-[11px] text-gray-700">
              <li v-for="feat in plan.incluye" :key="feat" class="flex items-start gap-1.5">
                <i class="bi bi-check2 text-brand-primary font-bold mt-0.5 shrink-0"></i>
                <span>{{ feat }}</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            :data-testid="`select-plan-${plan.id}`"
            :disabled="plan.id === planActual.id"
            @click="seleccionarPlan(plan)"
            class="w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center"
            :class="plan.id === planActual.id
              ? 'bg-brand-surface-alt text-gray-500 border border-brand-border cursor-default'
              : plan.destacado
                ? 'bg-brand-primary hover:bg-brand-primary-hover text-white shadow-xs cursor-pointer'
                : 'bg-brand-ink hover:bg-zinc-800 text-white cursor-pointer'"
          >
            <span>
              {{
                plan.id === planActual.id
                  ? 'Plan Actual'
                  : precioPlan(plan) === 0
                    ? 'Plan Gratuito'
                    : `Elegir ${plan.nombre}`
              }}
            </span>
          </button>
        </article>
      </div>
    </div>
  </div>
</template>
