<script setup>
import { onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import gsap from 'gsap'
import Tilt3DCard from '../../components/ui/Tilt3DCard.vue'
import Model3DViewer from '../../components/ui/Model3DViewer.vue'

const router = useRouter()
let floatTween = null

const irAOnboarding = () => {
  router.push({ name: 'onboarding' })
}

const irALogin = () => {
  router.push({ name: 'login' })
}

onMounted(() => {
  nextTick(() => {
    gsap.from('.intro-fade', {
      y: 20,
      opacity: 0,
      duration: 0.65,
      stagger: 0.1,
      ease: 'power3.out'
    })
    floatTween = gsap.to('.mascot-float', {
      y: -6,
      duration: 2.2,
      repeat: -1,
      yoyo: true,
      stagger: 0.35,
      ease: 'sine.inOut'
    })
  })
})

onBeforeUnmount(() => {
  if (floatTween) floatTween.kill()
})
</script>

<template>
  <div class="min-h-screen bg-white text-brand-ink flex flex-col justify-between p-5 sm:p-6 pt-safe pb-safe relative overflow-hidden">
    <!-- Header superior limpio -->
    <div class="max-w-md mx-auto w-full flex items-center justify-between relative z-10 intro-fade">
      <div class="flex items-center gap-2.5">
        <div class="w-11 h-11 rounded-2xl bg-brand-ink p-1.5 flex items-center justify-center shadow-sm">
          <img src="/logo.png" alt="Wanter Logo" class="w-full h-full object-contain rounded-lg" />
        </div>
        <div>
          <span class="font-serif-title text-lg font-extrabold tracking-tight text-brand-ink block leading-none">Wanter</span>
          <span class="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Business Studio</span>
        </div>
      </div>

      <span class="px-2.5 py-1 rounded-full bg-zinc-100 border border-zinc-200 text-[10px] font-bold text-zinc-600">
        Edición 3D
      </span>
    </div>

    <!-- Tarjeta oscura principal sobre fondo blanco -->
    <div class="max-w-md mx-auto w-full my-auto py-5 relative z-10 intro-fade">
      <div class="bg-brand-ink text-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-zinc-800 space-y-6 text-center relative overflow-hidden">
        <!-- Halo terracota exclusivo de la animación de las mascotas -->
        <div class="absolute top-10 left-1/2 -translate-x-1/2 w-56 h-28 bg-brand-accent/25 rounded-full blur-3xl animate-pulse pointer-events-none"></div>

        <!-- Dúo integrado: Emprendedor (Propuesta A) + Asistente Calculadora (Propuesta B) -->
        <div class="grid grid-cols-2 gap-3 relative z-10">
          <Tilt3DCard :max-tilt="8" :scale="1.02" class="rounded-2xl">
            <div class="bg-brand-ink-soft border border-zinc-700/80 rounded-2xl p-2.5 space-y-2 mascot-float">
              <div class="aspect-square rounded-xl bg-brand-surface overflow-hidden flex items-center justify-center shadow-md">
                <Model3DViewer
                  src="/models/mascot-maker.glb"
                  poster="/images/3d/mascot-maker.jpg"
                  alt="Mascota 3D Tu Marca & Taller"
                  animated
                />
              </div>
              <p class="text-[11px] font-bold text-zinc-200 leading-tight">Tu Marca &amp; Taller</p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard :max-tilt="8" :scale="1.02" class="rounded-2xl">
            <div class="bg-brand-ink-soft border border-zinc-700/80 rounded-2xl p-2.5 space-y-2 mascot-float">
              <div class="aspect-square rounded-xl bg-brand-surface overflow-hidden flex items-center justify-center shadow-md">
                <Model3DViewer
                  src="/models/mascot-copilot.glb"
                  poster="/images/3d/mascot-copilot.jpg"
                  alt="Mascota 3D Copiloto & Costos"
                  animated
                />
              </div>
              <p class="text-[11px] font-bold text-zinc-200 leading-tight">Copiloto &amp; Costos</p>
            </div>
          </Tilt3DCard>
        </div>

        <div class="space-y-2.5 relative z-10">
          <h1 class="text-2xl sm:text-3xl font-serif-title font-bold leading-tight text-white">
            Tu taller ordenado, tus ganancias claras.
          </h1>
          <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-sm mx-auto">
            Calcula costos reales, controla anticipos, diseña tarjetas y vende por WhatsApp en un solo lugar.
          </p>
        </div>

        <!-- Puntos clave en verde y gris -->
        <div class="flex flex-wrap justify-center gap-2 pt-1 text-[11px] font-semibold relative z-10">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 text-brand-primary-light border border-zinc-700">
            <i class="bi bi-calculator"></i> Costos reales
          </span>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 text-brand-primary-light border border-zinc-700">
            <i class="bi bi-clipboard2-check"></i> Abonos 50%
          </span>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 text-brand-primary-light border border-zinc-700">
            <i class="bi bi-whatsapp"></i> Recibos 1-clic
          </span>
        </div>
      </div>
    </div>

    <!-- Acciones inferiores: botones verde y gris -->
    <div class="max-w-md mx-auto w-full space-y-2.5 relative z-10 intro-fade pb-2">
      <button
        type="button"
        @click="irAOnboarding"
        class="w-full py-3.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>Comenzar</span>
        <i class="bi bi-arrow-right"></i>
      </button>

      <button
        type="button"
        @click="irALogin"
        class="w-full py-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 font-bold text-xs rounded-2xl border border-zinc-300 transition cursor-pointer"
      >
        Ya tengo cuenta · Iniciar sesión
      </button>
    </div>
  </div>
</template>
