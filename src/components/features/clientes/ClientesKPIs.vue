<script setup>
defineProps({
  totalClientes: { type: Number, default: 0 },
  clientesFrecuentes: { type: Number, default: 0 },
  clientesConSaldo: { type: Number, default: 0 }
})
</script>

<template>
  <div class="grid grid-cols-3 gap-2 sm:gap-3">
    <div class="bg-white px-3 py-2.5 sm:p-3.5 rounded-2xl border border-brand-border shadow-xs">
      <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">Registrados</p>
      <p class="text-base sm:text-xl font-extrabold text-brand-ink tabular-nums mt-0.5">
        {{ totalClientes }}
      </p>
    </div>

    <div class="bg-white px-3 py-2.5 sm:p-3.5 rounded-2xl border border-brand-border shadow-xs">
      <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">Frecuentes</p>
      <p class="text-base sm:text-xl font-extrabold text-brand-primary tabular-nums mt-0.5">
        {{ clientesFrecuentes }}
      </p>
    </div>

    <div class="bg-white px-3 py-2.5 sm:p-3.5 rounded-2xl border border-brand-border shadow-xs">
      <p class="text-[10px] text-gray-400 font-bold uppercase tracking-wider truncate">Con Saldo</p>
      <p
        class="text-base sm:text-xl font-extrabold tabular-nums mt-0.5"
        :class="clientesConSaldo > 0 ? 'text-amber-600' : 'text-gray-600'"
      >
        {{ clientesConSaldo }}
      </p>
    </div>
  </div>
</template>
