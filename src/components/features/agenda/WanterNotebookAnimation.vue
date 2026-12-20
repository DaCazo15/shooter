<script setup>
defineProps({
  estado: {
    type: String,
    default: 'inactivo' // 'inactivo' | 'grabando' | 'pausado' | 'procesando' | 'listo'
  }
})
</script>

<template>
  <div class="flex flex-col items-center justify-center select-none py-1">
    <div class="relative w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center">
      <!-- Halo ambiental suave -->
      <div
        class="absolute inset-4 rounded-full blur-2xl transition-all duration-500 pointer-events-none"
        :class="estado === 'grabando'
          ? 'bg-emerald-400/25 scale-105 animate-pulse'
          : estado === 'procesando'
            ? 'bg-brand-primary/30 scale-110 animate-pulse'
            : 'bg-brand-primary-light/20 scale-95'"
      ></div>

      <!-- Robot / Mascota Wanter anotando + burbuja holográfica -->
      <svg
        viewBox="0 0 220 220"
        class="w-full h-full relative z-10 drop-shadow-sm"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wanterBodyGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="100%" stop-color="#E5E7EB" />
          </linearGradient>
          <linearGradient id="wanterAccentGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3B7A67" />
            <stop offset="100%" stop-color="#2D5A4C" />
          </linearGradient>
          <linearGradient id="wanterHoloGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#EBF3F0" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#D1FAE5" stop-opacity="0.85" />
          </linearGradient>
        </defs>

        <!-- Burbuja holográfica flotante arriba (notas + ondas de audio) -->
        <g :class="estado === 'grabando' ? 'holo-float' : ''">
          <path
            d="M112 12 H198 A10 10 0 0 1 208 22 V66 A10 10 0 0 1 198 76 H142 L126 90 L129 76 H112 A10 10 0 0 1 102 66 V22 A10 10 0 0 1 112 12 Z"
            fill="url(#wanterHoloGrad)"
            stroke="#2D5A4C"
            stroke-width="2"
          />

          <!-- Línea título + ondas arriba derecha -->
          <rect x="114" y="24" width="38" height="5" rx="2.5" fill="#2D5A4C" opacity="0.85" />
          <g transform="translate(162, 22)" fill="#2D5A4C">
            <rect x="0" y="3" width="2.5" height="5" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-1' : ''" />
            <rect x="5" y="1" width="2.5" height="9" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-2' : ''" />
            <rect x="10" y="0" width="2.5" height="11" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-3' : ''" />
            <rect x="15" y="2" width="2.5" height="7" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-2' : ''" />
            <rect x="20" y="3.5" width="2.5" height="4" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-1' : ''" />
          </g>

          <!-- Líneas de minuta escribiéndose animadas -->
          <rect x="114" y="37" width="80" height="4.5" rx="2.2" fill="#2D5A4C" opacity="0.55" :class="estado === 'grabando' ? 'write-line-1' : ''" />
          <rect x="114" y="46" width="66" height="4.5" rx="2.2" fill="#2D5A4C" opacity="0.45" :class="estado === 'grabando' ? 'write-line-2' : ''" />

          <!-- Ondas de voz abajo izquierda + puntos -->
          <g transform="translate(114, 56)" fill="#2D5A4C" opacity="0.8">
            <rect x="0" y="4" width="2.5" height="4" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-2' : ''" />
            <rect x="5" y="1.5" width="2.5" height="9" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-3' : ''" />
            <rect x="10" y="0" width="2.5" height="12" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-1' : ''" />
            <rect x="15" y="2" width="2.5" height="8" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-2' : ''" />
            <rect x="20" y="3.5" width="2.5" height="5" rx="1.2" :class="estado === 'grabando' ? 'wave-bar-3' : ''" />
          </g>
          <circle cx="174" cy="62" r="2.6" fill="#2D5A4C" opacity="0.7" />
          <circle cx="183" cy="62" r="2.6" fill="#2D5A4C" opacity="0.7" />
          <circle cx="192" cy="62" r="2.6" fill="#2D5A4C" opacity="0.7" />
        </g>

        <!-- Cuerpo y hombros -->
        <g :class="estado === 'grabando' ? 'bot-breathe' : ''">
          <!-- Torso -->
          <path
            d="M48 205 C48 168, 66 154, 102 154 C138 154, 156 168, 156 205 Z"
            fill="url(#wanterBodyGrad)"
            stroke="#18181B"
            stroke-width="2.5"
          />
          <rect x="82" y="166" width="40" height="22" rx="11" fill="#18181B" />
          <circle cx="102" cy="177" r="6" fill="#34D399" :class="estado === 'grabando' ? 'animate-pulse' : ''" />

          <!-- Cuello -->
          <rect x="90" y="140" width="24" height="16" rx="6" fill="#27272A" />

          <!-- Cabeza -->
          <rect x="46" y="72" width="112" height="74" rx="34" fill="url(#wanterBodyGrad)" stroke="#18181B" stroke-width="2.5" />
          <!-- Detalle superior casco -->
          <path d="M84 72 H120 L114 82 H90 Z" fill="url(#wanterAccentGrad)" />

          <!-- Auriculares laterales -->
          <rect x="34" y="92" width="14" height="34" rx="7" fill="url(#wanterAccentGrad)" stroke="#18181B" stroke-width="2" />
          <rect x="156" y="92" width="14" height="34" rx="7" fill="url(#wanterAccentGrad)" stroke="#18181B" stroke-width="2" />
          <circle cx="163" cy="109" r="3.5" fill="#6EE7B7" :class="estado === 'grabando' ? 'animate-ping' : ''" />

          <!-- Visor oscuro con ojos expresivos -->
          <rect x="58" y="88" width="88" height="48" rx="20" fill="#18181B" />
          <!-- Cejas atentas -->
          <path d="M72 99 Q80 95 88 99" stroke="#6EE7B7" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <path d="M116 99 Q124 95 132 99" stroke="#6EE7B7" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <!-- Ojos -->
          <g class="bot-eyes">
            <ellipse cx="81" cy="113" rx="9" ry="10.5" fill="#34D399" />
            <circle cx="78" cy="109" r="3" fill="#ECFDF5" />
            <ellipse cx="123" cy="113" rx="9" ry="10.5" fill="#34D399" />
            <circle cx="120" cy="109" r="3" fill="#ECFDF5" />
          </g>

          <!-- Brazo derecho levantado escuchando auricular -->
          <path
            d="M150 172 C172 162, 180 138, 170 116"
            fill="none"
            stroke="#18181B"
            stroke-width="11"
            stroke-linecap="round"
          />
          <path
            d="M150 172 C172 162, 180 138, 170 116"
            fill="none"
            stroke="url(#wanterBodyGrad)"
            stroke-width="6.5"
            stroke-linecap="round"
          />
          <circle cx="169" cy="114" r="7" fill="url(#wanterAccentGrad)" stroke="#18181B" stroke-width="2" />

          <!-- Brazo izquierdo anotando con lápiz / stylus -->
          <g :class="estado === 'grabando' ? 'pen-write' : ''">
            <path
              d="M54 172 C40 182, 48 198, 72 194"
              fill="none"
              stroke="#18181B"
              stroke-width="11"
              stroke-linecap="round"
            />
            <path
              d="M54 172 C40 182, 48 198, 72 194"
              fill="none"
              stroke="url(#wanterBodyGrad)"
              stroke-width="6.5"
              stroke-linecap="round"
            />
            <!-- Lápiz / Stylus -->
            <line x1="66" y1="198" x2="86" y2="180" stroke="#2D5A4C" stroke-width="4.5" stroke-linecap="round" />
            <polygon points="84,178 91,175 88,182" fill="#34D399" />
          </g>
        </g>
      </svg>
    </div>

    <!-- Badge de estado -->
    <p class="text-xs font-extrabold tracking-wide text-brand-ink flex items-center gap-1.5 mt-1">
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
.bot-breathe {
  transform-origin: center bottom;
  animation: wanterBreathe 2.8s ease-in-out infinite;
}

.holo-float {
  animation: holoFloat 2.4s ease-in-out infinite;
}

.pen-write {
  transform-origin: 62px 186px;
  animation: penWrite 0.65s ease-in-out infinite alternate;
}

.bot-eyes {
  transform-origin: 102px 113px;
  animation: eyeBlink 4.2s ease-in-out infinite;
}

.wave-bar-1 {
  transform-origin: center bottom;
  animation: wavePulse 0.7s ease-in-out infinite alternate;
}
.wave-bar-2 {
  transform-origin: center bottom;
  animation: wavePulse 0.55s ease-in-out 0.15s infinite alternate;
}
.wave-bar-3 {
  transform-origin: center bottom;
  animation: wavePulse 0.8s ease-in-out 0.3s infinite alternate;
}

.write-line-1 {
  animation: lineShimmer 1.4s ease-in-out infinite alternate;
}
.write-line-2 {
  animation: lineShimmer 1.4s ease-in-out 0.5s infinite alternate;
}

@keyframes wanterBreathe {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

@keyframes holoFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

@keyframes penWrite {
  0% { transform: translate(0, 0) rotate(0deg); }
  100% { transform: translate(5px, -3px) rotate(-6deg); }
}

@keyframes eyeBlink {
  0%, 92%, 100% { transform: scaleY(1); }
  96% { transform: scaleY(0.12); }
}

@keyframes wavePulse {
  0% { transform: scaleY(0.55); opacity: 0.65; }
  100% { transform: scaleY(1.2); opacity: 1; }
}

@keyframes lineShimmer {
  0% { opacity: 0.35; }
  100% { opacity: 0.85; }
}
</style>
