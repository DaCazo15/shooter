<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { PASARELA_METODOS, getPlanById } from './suscripcionPlanes'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const plan = computed(() => getPlanById(String(route.query?.plan || 'medio')))
const ciclo = computed(() => (String(route.query?.ciclo) === 'anual' ? 'anual' : 'mensual'))
const montoUsd = computed(() => (ciclo.value === 'anual' ? plan.value.precioAnual : plan.value.precioMensual))

const metodoSeleccionado = ref('binance_pay')
const referenciaTx = ref('')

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
    `Pasarela lista para conectar con ${metodoActual.value.nombre}. Falta configurar las llaves de comercio en servidor para activar el cobro automático.`
  )
}
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-5">
    <!-- Cabecera con botón volver -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          data-testid="pasarela-back-btn"
          @click="volverAPlanes"
          class="px-3.5 py-2 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <i class="bi bi-arrow-left"></i>
          <span>Volver a planes</span>
        </button>

        <div>
          <h1 class="text-xl sm:text-2xl font-bold font-serif-title text-brand-ink">Pasarela de Pago</h1>
          <p class="text-xs text-gray-500">Estructura lista para Binance, OKX y tarjetas vinculadas</p>
        </div>
      </div>

      <span class="px-3 py-1 rounded-full bg-brand-surface-alt border border-brand-border text-[11px] font-bold text-brand-ink">
        Plan {{ plan.nombre }} · {{ ciclo === 'anual' ? 'Anual' : 'Mensual' }}
      </span>
    </div>

    <div
      v-if="!isOnline"
      data-testid="pasarela-offline-banner"
      class="p-3.5 bg-zinc-100 text-zinc-700 border border-zinc-300 rounded-2xl text-xs font-semibold flex items-center gap-2.5"
    >
      <i class="bi bi-wifi-off text-zinc-500 text-base shrink-0"></i>
      <span>
        Sin conexión a internet. La pasarela de pago quedó inhabilitada hasta reconectarte.
      </span>
    </div>

    <div
      :inert="!isOnline"
      :class="!isOnline ? 'pointer-events-none opacity-55 grayscale select-none' : ''"
      class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start"
    >
      <!-- Columna izquierda: Métodos de pago Binance / OKX -->
      <div class="lg:col-span-2 bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-4">
        <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-wallet2 text-brand-primary"></i>
          <span>Elige tu método de pago</span>
        </h2>

        <div class="space-y-2.5">
          <button
            v-for="metodo in PASARELA_METODOS"
            :key="metodo.id"
            type="button"
            :data-testid="`payment-method-${metodo.id}`"
            @click="metodoSeleccionado = metodo.id"
            class="w-full text-left p-4 rounded-2xl border transition flex items-start gap-3 cursor-pointer"
            :class="metodoSeleccionado === metodo.id
              ? 'border-brand-primary bg-brand-primary-soft/35 ring-1 ring-brand-primary'
              : 'border-brand-border bg-brand-surface hover:bg-brand-surface-alt'"
          >
            <span
              class="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0"
              :class="metodoSeleccionado === metodo.id ? 'bg-brand-primary text-white' : 'bg-white border border-brand-border text-brand-ink'"
            >
              <i :class="['bi', metodo.icono]"></i>
            </span>

            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs sm:text-sm font-extrabold text-brand-ink">{{ metodo.nombre }}</span>
                <span class="px-2 py-0.5 rounded-full bg-white border border-brand-border text-[10px] font-bold text-gray-600 shrink-0">
                  {{ metodo.proveedor }}
                </span>
              </div>
              <p class="text-[11px] text-gray-500 mt-0.5">{{ metodo.subtitulo }}</p>
            </div>
          </button>
        </div>

        <!-- Detalle dinámico del flujo según el método elegido -->
        <div class="p-4 rounded-2xl bg-brand-surface border border-brand-border space-y-3 text-xs">
          <div v-if="metodoSeleccionado === 'binance_pay'" class="space-y-2">
            <p class="font-bold text-brand-ink flex items-center gap-1.5">
              <i class="bi bi-qr-code-scan text-brand-primary"></i>
              <span>Flujo Binance Pay Merchant (USDT)</span>
            </p>
            <p class="text-gray-600 leading-relaxed">
              Al conectar tu API Key y Secret de Binance Pay en el servidor, aquí se generará el QR oficial de pago (<code class="px-1 py-0.5 rounded bg-white">qrcodeLink</code>) y el botón directo a la app Binance, activando el plan automáticamente vía webhook verificado.
            </p>
          </div>

          <div v-else-if="metodoSeleccionado === 'okx_pay'" class="space-y-2">
            <p class="font-bold text-brand-ink flex items-center gap-1.5">
              <i class="bi bi-shield-check text-brand-primary"></i>
              <span>Flujo OKX Pay / Transferencia USDT verificada</span>
            </p>
            <p class="text-gray-600 leading-relaxed">
              Puedes operar con OKX Pay para cobros directos en USDT/USDC o mediante orden con red verificada (TRC20 / BEP20 / Arbitrum) validando el hash TXID en servidor antes de activar la suscripción.
            </p>
            <input
              v-model="referenciaTx"
              type="text"
              placeholder="Referencia / TXID (cuando aplique verificación directa)"
              class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs focus:ring-2 focus:ring-brand-primary focus:outline-none"
            />
          </div>

          <div v-else class="space-y-2">
            <p class="font-bold text-brand-ink flex items-center gap-1.5">
              <i class="bi bi-credit-card-fill text-brand-primary"></i>
              <span>Tarjetas Binance Card &amp; OKX Card (Visa / Mastercard)</span>
            </p>
            <p class="text-gray-600 leading-relaxed">
              Las tarjetas físicas o virtuales de Binance y OKX operan sobre rieles estándar Visa o Mastercard (convirtiendo el saldo crypto del cliente a fiat al instante). Al conectar un procesador de tarjetas (Stripe, Paddle o dLocal/MercadoPago), los clientes pagan con su tarjeta Binance u OKX sin pasos adicionales.
            </p>
          </div>
        </div>
      </div>

      <!-- Columna derecha: Resumen del pedido -->
      <aside class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-4">
        <h2 class="text-sm font-bold text-brand-ink border-b border-brand-surface pb-2.5">
          Resumen de Suscripción
        </h2>

        <div class="space-y-2 text-xs">
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Comercio</span>
            <span class="font-bold text-brand-ink truncate max-w-44">{{ authStore.user?.businessName || 'Mi Negocio' }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Plan seleccionado</span>
            <span class="font-bold text-brand-ink">{{ plan.nombre }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Ciclo</span>
            <span class="font-bold text-brand-ink capitalize">{{ ciclo }}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="text-gray-500">Método</span>
            <span class="font-bold text-brand-primary text-right">{{ metodoActual.proveedor }}</span>
          </div>
        </div>

        <div class="border-t border-brand-border pt-3 flex items-baseline justify-between">
          <span class="text-xs font-bold text-gray-600">Total estimado</span>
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
          {{ montoUsd === 0 ? 'Mantener Plan Básico' : `Continuar con ${metodoActual.proveedor}` }}
        </button>

        <p class="text-[10px] text-gray-400 text-center leading-snug">
          Estructura de pasarela lista para activar cobros y webhooks verificados en servidor.
        </p>
      </aside>
    </div>
  </div>
</template>
