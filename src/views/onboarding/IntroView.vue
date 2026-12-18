<script setup>
import { onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import gsap from 'gsap'

const router = useRouter()
const authStore = useAuthStore()

const irAOnboarding = () => {
  router.push({ name: 'onboarding' })
}

const irALogin = () => {
  authStore.completarOnboarding()
  router.push({ name: 'login' })
}

onMounted(() => {
  nextTick(() => {
    gsap.from('.intro-fade', {
      y: 24,
      opacity: 0,
      duration: 0.7,
      stagger: 0.12,
      ease: 'power3.out'
    })
  })
})
</script>

<template>
  <div class="min-h-screen bg-brand-ink text-white flex flex-col justify-between p-6 pt-safe pb-safe relative overflow-hidden">
    <!-- Brillos sutiles de fondo -->
    <div class="absolute -top-28 -right-28 w-80 h-80 bg-brand-primary/30 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-28 -left-28 w-80 h-80 bg-brand-accent/20 rounded-full blur-3xl pointer-events-none"></div>

    <!-- Header superior -->
    <div class="flex items-center justify-between relative z-10 intro-fade">
      <div class="flex items-center gap-3">
        <div class="w-13 h-13 rounded-2xl bg-brand-surface p-0.5 flex items-center justify-center shadow-md">
          <img src="/logo.png" alt="Wanter Logo" class="w-full h-full object-contain rounded-xl" />
        </div>
        <span class="font-serif-title text-xl font-extrabold tracking-tight text-brand-surface">Wanter</span>
      </div>
      <span class="text-[11px] font-semibold uppercase tracking-widest text-brand-primary-light bg-white/10 px-2.5 py-1 rounded-full border border-white/10">
        App Taller
      </span>
    </div>

    <!-- Contenido central -->
    <div class="max-w-md mx-auto w-full space-y-6 my-auto py-8 relative z-10 text-center">
      <div class="intro-fade w-28 h-28 mx-auto rounded-3xl bg-brand-surface p-1 shadow-2xl border border-white/20 flex items-center justify-center">
        <img src="/logo.png" alt="Wanter" class="w-full h-full object-contain rounded-2xl" />
      </div>

      <div class="space-y-3 intro-fade">
        <h1 class="text-3xl sm:text-4xl font-serif-title font-bold leading-tight text-brand-surface">
          Tu taller ordenado, tus ganancias claras.
        </h1>
        <p class="text-sm text-gray-300 leading-relaxed max-w-sm mx-auto">
          Calcula costos reales, controla anticipos del 50%, envía comprobantes por WhatsApp y administra tus cuentas en un solo lugar.
        </p>
      </div>

      <!-- Chips de valor -->
      <div class="intro-fade flex flex-wrap justify-center gap-2 pt-1">
        <span class="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-brand-primary-light flex items-center gap-1.5">
          <i class="bi bi-calculator"></i> Costos reales
        </span>
        <span class="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-brand-primary-light flex items-center gap-1.5">
          <i class="bi bi-clipboard2-check"></i> Abonos 50%
        </span>
        <span class="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-brand-primary-light flex items-center gap-1.5">
          <i class="bi bi-whatsapp"></i> Recibos 1-clic
        </span>
      </div>
    </div>

    <!-- Acciones inferiores -->
    <div class="max-w-md mx-auto w-full space-y-3 relative z-10 intro-fade pb-2">
      <button
        type="button"
        @click="irAOnboarding"
        class="w-full py-3.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-2xl shadow-xl transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>Comenzar</span>
        <i class="bi bi-arrow-right"></i>
      </button>

      <button
        type="button"
        @click="irALogin"
        class="w-full py-3 bg-white/10 hover:bg-white/15 text-brand-surface font-semibold text-xs rounded-2xl border border-white/15 transition cursor-pointer"
      >
        Ya tengo cuenta · Iniciar sesión
      </button>
    </div>
  </div>
</template>
