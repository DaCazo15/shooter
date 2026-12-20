<script setup>
import Model3DViewer from '../../ui/Model3DViewer.vue'

defineProps({
  estado: {
    type: String,
    default: 'inactivo' // 'inactivo' | 'grabando' | 'pausado' | 'procesando' | 'listo'
  }
})
</script>

<template>
  <div class="flex flex-col items-center justify-center select-none py-1">
    <div class="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center">
      <!-- Halo ambiental suave -->
      <div
        class="absolute -inset-2 rounded-3xl blur-xl transition-all duration-500 pointer-events-none"
        :class="estado === 'grabando'
          ? 'bg-emerald-400/30 scale-105 animate-pulse'
          : estado === 'procesando'
            ? 'bg-brand-primary/35 scale-105 animate-pulse'
            : 'bg-brand-primary-light/20 scale-95'"
      ></div>

      <!-- Contenedor 3D Wanter anotando -->
      <div
        class="relative z-10 w-full h-full rounded-3xl bg-brand-ink-soft p-1.5 border border-zinc-700/80 shadow-xl overflow-hidden transition-transform duration-300"
        :class="estado === 'grabando' ? 'bot-float' : ''"
      >
        <Model3DViewer
          src="/models/mascot-recorder.glb"
          alt="Wanter 3D anotando reunión"
          camera-orbit="0deg 80deg 108%"
          :auto-rotate="estado === 'grabando' || estado === 'procesando'"
        />

        <!-- Ondas de voz en vivo cuando graba -->
        <div
          v-if="estado === 'grabando'"
          class="absolute top-2.5 right-2.5 z-20 flex items-end gap-0.5 px-2 py-1.5 rounded-xl bg-black/55 backdrop-blur-sm border border-emerald-400/40 pointer-events-none"
          aria-hidden="true"
        >
          <span class="w-1 h-2 bg-emerald-400 rounded-full wave-bar-1"></span>
          <span class="w-1 h-3.5 bg-emerald-300 rounded-full wave-bar-2"></span>
          <span class="w-1 h-4 bg-emerald-400 rounded-full wave-bar-3"></span>
          <span class="w-1 h-2.5 bg-emerald-300 rounded-full wave-bar-2"></span>
          <span class="w-1 h-1.5 bg-emerald-400 rounded-full wave-bar-1"></span>
        </div>

        <!-- Overlay sutil de redactando minuta -->
        <div
          v-else-if="estado === 'procesando'"
          class="absolute bottom-2.5 inset-x-2.5 z-20 flex items-center justify-center gap-1.5 py-1 px-2.5 rounded-xl bg-black/65 backdrop-blur-sm border border-brand-primary/40 text-[10px] font-bold text-emerald-200 pointer-events-none"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span>Procesando audio...</span>
        </div>
      </div>
    </div>

    <!-- Indicador de estado -->
    <p class="text-xs font-extrabold tracking-wide text-brand-ink flex items-center gap-1.5 mt-2.5">
      <span
        class="w-2 h-2 rounded-full"
        :class="estado === 'grabando'
          ? 'bg-rose-500 animate-ping'
          : estado === 'pausado'
            ? 'bg-amber-500'
            : estado === 'procesando'
              ? 'bg-brand-primary animate-pulse'
              : 'bg-emerald-500'"
      ></span>
      <span>
        {{
          estado === 'grabando'
            ? 'Wanter está escuchando y anotando...'
            : estado === 'pausado'
              ? 'Grabación en pausa'
              : estado === 'procesando'
                ? 'Wanter está redactando tu minuta...'
                : estado === 'listo'
                  ? '¡Minuta lista y agregada al To-Do!'
                  : 'Listo para grabar tu reunión (máx. 5 min)'
        }}
      </span>
    </p>
  </div>
</template>

<style scoped>
.bot-float {
  animation: wanterFloat 2.6s ease-in-out infinite;
}

.wave-bar-1 {
  transform-origin: center bottom;
  animation: wavePulse 0.65s ease-in-out infinite alternate;
}
.wave-bar-2 {
  transform-origin: center bottom;
  animation: wavePulse 0.5s ease-in-out 0.15s infinite alternate;
}
.wave-bar-3 {
  transform-origin: center bottom;
  animation: wavePulse 0.75s ease-in-out 0.25s infinite alternate;
}

@keyframes wanterFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

@keyframes wavePulse {
  0% { transform: scaleY(0.45); opacity: 0.65; }
  100% { transform: scaleY(1.25); opacity: 1; }
}
</style>
