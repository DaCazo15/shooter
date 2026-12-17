<script setup>
defineProps({
  guardadoExitoso: {
    type: Boolean,
    default: false
  }
})
</script>

<template>
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-brand-border shadow-xs">
    <div>
      <h1 class="text-2xl font-bold font-serif-title text-brand-ink">Perfil de Negocio & Usuario</h1>
      <p class="text-xs text-gray-500 mt-1">Configura los datos oficiales de tu marca, canales de contacto y preferencias monetarias</p>
    </div>
    <div v-if="guardadoExitoso" class="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-2">
      <i class="bi bi-check-circle-fill"></i> ¡Datos guardados correctamente!
    </div>
  </div>
</template>
