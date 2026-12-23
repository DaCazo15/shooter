<script setup>
import { useToast } from '../../composables/useToast'

const { toasts, dismissToast } = useToast()

const iconClass = {
  success: 'bi-check-circle-fill text-emerald-500',
  error: 'bi-exclamation-circle-fill text-red-500',
  warning: 'bi-wifi-off text-amber-500',
  info: 'bi-info-circle-fill text-brand-primary'
}
</script>

<template>
  <div
    aria-live="polite"
    class="fixed top-safe-4 right-4 left-4 sm:left-auto sm:w-96 z-50 space-y-2 pointer-events-none"
  >
    <transition-group name="toast-slide">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto bg-white border border-brand-border shadow-xl rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-brand-ink"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <i :class="['bi text-base shrink-0', iconClass[toast.type] || iconClass.info]"></i>
          <span class="font-semibold leading-snug">{{ toast.message }}</span>
        </div>
        <button
          type="button"
          @click="dismissToast(toast.id)"
          class="text-gray-400 hover:text-gray-700 shrink-0 p-1"
          aria-label="Cerrar notificación"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    </transition-group>
  </div>
</template>

<style scoped>
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.25s ease;
}
.toast-slide-enter-from,
.toast-slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
