<script setup>
defineProps({
  brand: {
    type: String,
    required: true
  }
})
</script>

<template>
  <!-- Logo Binance -->
  <span
    v-if="brand === 'binance'"
    class="w-11 h-8 rounded-xl bg-[#181A20] flex items-center justify-center shrink-0 shadow-xs"
    aria-hidden="true"
  >
    <svg viewBox="0 0 32 32" class="w-4.5 h-4.5" fill="none">
      <path d="M16 4L9.2 10.8L11.7 13.3L16 9L20.3 13.3L22.8 10.8L16 4Z" fill="#F3BA2F" />
      <path d="M6.5 13.5L4 16L6.5 18.5L9 16L6.5 13.5Z" fill="#F3BA2F" />
      <path d="M16 13.1L13.1 16L16 18.9L18.9 16L16 13.1Z" fill="#F3BA2F" />
      <path d="M25.5 13.5L23 16L25.5 18.5L28 16L25.5 13.5Z" fill="#F3BA2F" />
      <path d="M16 23L11.7 18.7L9.2 21.2L16 28L22.8 21.2L20.3 18.7L16 23Z" fill="#F3BA2F" />
    </svg>
  </span>

  <!-- Logo OKX -->
  <span
    v-else-if="brand === 'okx'"
    class="w-11 h-8 rounded-xl bg-black flex items-center justify-center shrink-0 shadow-xs"
    aria-hidden="true"
  >
    <svg viewBox="0 0 32 32" class="w-4.5 h-4.5" fill="none">
      <rect x="5" y="5" width="7" height="7" rx="1" fill="#FFFFFF" />
      <rect x="20" y="5" width="7" height="7" rx="1" fill="#FFFFFF" />
      <rect x="12.5" y="12.5" width="7" height="7" rx="1" fill="#FFFFFF" />
      <rect x="5" y="20" width="7" height="7" rx="1" fill="#FFFFFF" />
      <rect x="20" y="20" width="7" height="7" rx="1" fill="#FFFFFF" />
    </svg>
  </span>

  <!-- Logo Pago Móvil -->
  <span
    v-else-if="brand === 'pago_movil'"
    class="w-11 h-8 rounded-xl bg-brand-primary flex items-center justify-center shrink-0 shadow-xs text-white"
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" class="w-4.5 h-4.5" fill="none" stroke="currentColor" stroke-width="2">
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M10 18h4" stroke-linecap="round" />
      <path d="M9.5 9.5h5M12 7v5" stroke-linecap="round" />
    </svg>
  </span>

  <!-- Logo Transferencia Bancaria -->
  <span
    v-else-if="brand === 'transferencia'"
    class="w-11 h-8 rounded-xl bg-brand-ink flex items-center justify-center shrink-0 shadow-xs text-white"
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" class="w-4.5 h-4.5" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M3 10h18M5 10v7M10 10v7M14 10v7M19 10v7M3 20h18M12 4l9 6H3l9-6Z" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </span>

  <!-- Logo Visa -->
  <span
    v-else
    class="w-11 h-8 rounded-xl bg-white border border-brand-border flex items-center justify-center shrink-0 shadow-xs px-1.5"
    aria-hidden="true"
  >
    <svg viewBox="0 0 64 22" class="w-full h-3.5" fill="none">
      <path
        d="M25.2 2.2L20.3 19.8H16.2L21.1 2.2H25.2ZM42.8 13.5L45 7.4L46.3 13.5H42.8ZM47.4 19.8H51.2L47.9 2.2H44.4C43.6 2.2 42.9 2.7 42.6 3.4L35.9 19.8H40.2L41.1 17.4H46.9L47.4 19.8ZM36.7 14C36.7 9.4 30.3 9.1 30.4 7C30.4 6.4 31 5.7 32.3 5.5C33.4 5.4 35.1 5.6 36.4 6.2L37.1 2.8C35.8 2.3 34.1 2 32.1 2C27.9 2 25 4.2 25 7.4C24.9 9.8 27.1 11.1 28.7 11.9C30.4 12.7 31 13.3 31 14C31 15.1 29.6 15.6 28.3 15.7C26.3 15.7 25.1 15.1 23.7 14.5L22.9 18C24.4 18.7 26.7 19.2 28.9 19.2C33.4 19.2 36.7 17 36.7 14ZM18.4 2.2L11.7 19.8H7.3L4 5.7C3.8 4.9 3.6 4.6 3 4.2C2 3.7 0.8 3.2 0 3L0.2 2.2H7.2C8.1 2.2 8.9 2.8 9.1 3.9L10.8 13.2L15.1 2.2H18.4Z"
        fill="#1434CB"
      />
    </svg>
  </span>
</template>
