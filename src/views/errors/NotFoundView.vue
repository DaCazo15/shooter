<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'

const router = useRouter()
const authStore = useAuthStore()

const volver = () => {
  if (authStore.isAuthenticated) {
    router.push({ name: 'dashboard-calculadora' })
  } else {
    router.push({ name: 'login' })
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-brand-surface p-6 text-brand-ink">
    <div class="max-w-md w-full text-center space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-brand-border shadow-xl">
      <!-- Icono de Error -->
      <div class="w-20 h-20 mx-auto rounded-2xl bg-brand-surface-alt border border-brand-border flex items-center justify-center text-brand-primary text-4xl shadow-sm">
        <i class="bi bi-compass"></i>
      </div>

      <div class="space-y-2">
        <span class="px-3 py-1 bg-rose-50 text-brand-primary text-xs font-bold uppercase tracking-wider rounded-full border border-rose-100">
          Error 404 — Página no encontrada
        </span>
        <h1 class="text-2xl sm:text-3xl font-bold font-serif-title text-brand-ink pt-2">
          Ups, parece que te has perdido
        </h1>
        <p class="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto">
          La dirección a la que intentas acceder no existe, ha sido trasladada o se encuentra temporalmente inaccesible.
        </p>
      </div>

      <div class="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
        <button
          @click="volver"
          class="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2"
        >
          <i class="bi bi-house-door-fill"></i>
          <span>{{ authStore.isAuthenticated ? 'Ir al Panel Principal' : 'Iniciar Sesión' }}</span>
        </button>

        <button
          @click="router.go(-1)"
          class="px-6 py-2.5 bg-brand-surface hover:bg-brand-surface-alt text-gray-700 text-xs font-semibold rounded-xl border border-brand-border transition flex items-center justify-center gap-2"
        >
          <i class="bi bi-arrow-left"></i>
          <span>Volver Atrás</span>
        </button>
      </div>

      <div class="pt-4 border-t border-brand-surface text-[11px] text-gray-400">
        Wanter Business Suite
      </div>
    </div>
  </div>
</template>
