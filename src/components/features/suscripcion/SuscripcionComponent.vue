<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { SUSCRIPCION_PLANES, getPlanById } from './suscripcionPlanes'

const router = useRouter()
const authStore = useAuthStore()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const ciclo = ref('mensual') // 'mensual' | 'anual'

const planActual = computed(() => {
  return getPlanById(authStore.user?.planId || 'basico')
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
  router.push({
    name: 'dashboard-suscripcion-pago',
    query: { plan: plan.id, ciclo: ciclo.value }
  })
}
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-5">
    <!-- Cabecera con botón volver -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          data-testid="suscripcion-back-btn"
          @click="volverAtras"
          class="px-3.5 py-2 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <i class="bi bi-arrow-left"></i>
          <span>Volver</span>
        </button>

        <div>
          <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink">Suscripción &amp; Planes</h1>
          <p class="text-xs text-gray-500">Consulta tu plan actual o selecciona un nivel para tu negocio</p>
        </div>
      </div>

      <!-- Selector de ciclo -->
      <div class="inline-flex rounded-xl bg-brand-surface border border-brand-border p-1 text-xs font-bold">
        <button
          type="button"
          @click="ciclo = 'mensual'"
          class="px-3 py-1.5 rounded-lg transition cursor-pointer"
          :class="ciclo === 'mensual' ? 'bg-brand-ink text-white' : 'text-gray-600'"
        >
          Mensual
        </button>
        <button
          type="button"
          @click="ciclo = 'anual'"
          class="px-3 py-1.5 rounded-lg transition cursor-pointer"
          :class="ciclo === 'anual' ? 'bg-brand-ink text-white' : 'text-gray-600'"
        >
          Anual (-20%)
        </button>
      </div>
    </div>

    <div
      v-if="!isOnline"
      data-testid="suscripcion-offline-banner"
      class="p-3.5 bg-zinc-100 text-zinc-700 border border-zinc-300 rounded-2xl text-xs font-semibold flex items-center gap-2.5"
    >
      <i class="bi bi-wifi-off text-zinc-500 text-base shrink-0"></i>
      <span>
        Sin conexión a internet. La gestión de suscripción quedó inhabilitada; si sales de aquí quedará clausurada hasta reconectarte.
      </span>
    </div>

    <div
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-55 grayscale select-none' : ''"
      class="space-y-5"
    >
      <!-- Plan actual del comercio -->
      <div
        data-testid="current-plan-card"
        class="bg-brand-ink text-brand-surface p-5 sm:p-6 rounded-2xl border border-brand-ink-soft shadow-sm space-y-4"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold mb-2">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Plan Actual Activo
            </span>
            <h2 class="text-lg sm:text-xl font-extrabold font-serif-title">
              Plan {{ planActual.nombre }}
            </h2>
            <p class="text-xs text-gray-300 mt-0.5">{{ planActual.descripcion }}</p>
          </div>

          <div class="text-left sm:text-right">
            <p class="text-2xl font-extrabold">
              {{ planActual.precioMensual === 0 ? 'Gratis' : `$${planActual.precioMensual}/mes` }}
            </p>
            <p class="text-[11px] text-gray-400">Comercio: {{ authStore.user?.businessName || 'Mi Negocio' }}</p>
          </div>
        </div>

        <div class="border-t border-brand-ink-soft pt-3">
          <p class="text-[11px] font-bold uppercase tracking-wider text-brand-primary-light mb-2">
            Lo que incluye tu plan actual
          </p>
          <ul class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-gray-200">
            <li v-for="item in planActual.incluye" :key="item" class="flex items-start gap-2">
              <i class="bi bi-check-circle-fill text-emerald-400 mt-0.5 shrink-0"></i>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- 3 planes en línea: Básico, Medio, Personalizado -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <article
          v-for="plan in SUSCRIPCION_PLANES"
          :key="plan.id"
          :data-testid="`plan-card-${plan.id}`"
          class="bg-white p-5 rounded-2xl border shadow-xs flex flex-col justify-between gap-4 transition"
          :class="plan.destacado ? 'border-brand-primary ring-2 ring-brand-primary/15' : 'border-brand-border'"
        >
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-base font-extrabold font-serif-title text-brand-ink">{{ plan.nombre }}</span>
              <span
                class="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                :class="plan.destacado ? 'bg-brand-primary text-white' : 'bg-brand-surface-alt text-gray-600'"
              >
                {{ plan.id === planActual.id ? 'Activo' : plan.badge }}
              </span>
            </div>

            <div>
              <div class="flex items-baseline gap-1">
                <span class="text-2xl font-extrabold text-brand-ink">
                  {{ precioPlan(plan) === 0 ? '$0' : `$${precioPlan(plan)}` }}
                </span>
                <span class="text-xs text-gray-500">
                  {{ precioPlan(plan) === 0 ? '/ siempre' : ciclo === 'anual' ? 'USD / año' : 'USD / mes' }}
                </span>
              </div>
              <p class="text-xs text-gray-500 mt-1 leading-relaxed">{{ plan.descripcion }}</p>
            </div>

            <ul class="space-y-2 pt-2 border-t border-brand-surface text-xs text-gray-700">
              <li v-for="feat in plan.incluye" :key="feat" class="flex items-start gap-2">
                <i class="bi bi-check2 text-brand-primary font-bold mt-0.5 shrink-0"></i>
                <span>{{ feat }}</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            :data-testid="`select-plan-${plan.id}`"
            @click="seleccionarPlan(plan)"
            class="w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
            :class="plan.destacado
              ? 'bg-brand-primary hover:bg-brand-primary-hover text-white shadow-xs'
              : 'bg-brand-ink hover:bg-zinc-800 text-white'"
          >
            <span>{{ plan.id === planActual.id ? 'Gestionar plan' : `Elegir ${plan.nombre}` }}</span>
            <i class="bi bi-arrow-right"></i>
          </button>
        </article>
      </div>
    </div>
  </div>
</template>
