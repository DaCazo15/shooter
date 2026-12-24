<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { PASARELA_METODOS, getPlanById } from './suscripcionPlanes'
import PaymentBrandLogo from './PaymentBrandLogo.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const plan = computed(() => getPlanById(String(route.query?.plan || 'medio')))
const ciclo = computed(() => (String(route.query?.ciclo) === 'anual' ? 'anual' : 'mensual'))
const montoUsd = computed(() => (ciclo.value === 'anual' ? plan.value.precioAnual : plan.value.precioMensual))

const metodoSeleccionado = ref('binance_pay')

const metodoActual = computed(
  () => PASARELA_METODOS.find((m) => m.id === metodoSeleccionado.value) || PASARELA_METODOS[0]
)

const volverAPlanes = () => {
  router.push({ name: 'dashboard-suscripcion' })
}

const procesarPasoPasarela = () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  toast.info(
    `Pasarela lista para conectar con ${metodoActual.value.nombre}. Falta configurar las credenciales de comercio en el servidor para completar el cobro.`
  )
}
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-4">
    <!-- Cabecera limpia: botón volver arriba sin comprimir el título -->
    <div class="flex flex-col gap-2.5">
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="pasarela-back-btn"
          @click="volverAPlanes"
          class="px-3 py-1.5 rounded-xl border border-brand-border bg-white hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <i class="bi bi-arrow-left"></i>
          <span>Volver a planes</span>
        </button>

        <span class="px-2.5 py-1 rounded-full bg-white border border-brand-border text-[11px] font-bold text-brand-ink whitespace-nowrap">
          Plan {{ plan.nombre }} · {{ ciclo === 'anual' ? 'Anual' : 'Mensual' }}
        </span>
      </div>

      <div class="flex items-baseline justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink">Pasarela de Pago</h1>
          <p class="text-xs text-gray-500">Elige tu método preferido para continuar</p>
        </div>

        <span class="text-lg sm:text-xl font-extrabold text-brand-ink shrink-0">
          {{ montoUsd === 0 ? 'Gratis' : `$${montoUsd} USD` }}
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

    <div
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-55 grayscale select-none' : ''"
      class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
    >
      <!-- Opciones directas (sin contenedores dentro de contenedores) -->
      <div class="lg:col-span-7 space-y-2.5">
        <button
          v-for="metodo in PASARELA_METODOS"
          :key="metodo.id"
          type="button"
          :data-testid="`payment-method-${metodo.id}`"
          @click="metodoSeleccionado = metodo.id"
          class="w-full text-left p-3.5 rounded-2xl border bg-white transition flex items-center gap-3 cursor-pointer"
          :class="metodoSeleccionado === metodo.id
            ? 'border-brand-primary ring-2 ring-brand-primary/20'
            : 'border-brand-border hover:bg-brand-surface-alt'"
        >
          <PaymentBrandLogo :brand="metodo.brand" />

          <div class="flex-1 min-w-0">
            <span class="block text-sm font-extrabold text-brand-ink">{{ metodo.nombre }}</span>
            <span class="block text-[11px] text-gray-500 truncate">{{ metodo.subtitulo }}</span>
          </div>

          <span
            class="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition"
            :class="metodoSeleccionado === metodo.id
              ? 'bg-brand-primary border-brand-primary text-white'
              : 'border-gray-300 bg-brand-surface'"
          >
            <i v-if="metodoSeleccionado === metodo.id" class="bi bi-check text-xs font-bold"></i>
          </span>
        </button>
      </div>

      <!-- Resumen plano en 1 solo bloque -->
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
            <span class="text-xl font-extrabold text-brand-ink">
              {{ montoUsd === 0 ? 'Gratis' : `$${montoUsd}` }}
            </span>
            <span v-if="montoUsd > 0" class="block text-[10px] text-gray-400">USD / USDT</span>
          </div>
        </div>

        <button
          type="button"
          data-testid="pasarela-submit-btn"
          @click="procesarPasoPasarela"
          class="w-full py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-xs transition cursor-pointer"
        >
          {{ montoUsd === 0 ? 'Mantener Plan Básico' : `Pagar con ${metodoActual.nombre}` }}
        </button>
      </aside>
    </div>
  </div>
</template>
