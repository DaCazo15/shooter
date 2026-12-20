<script setup>
defineProps({
  clientes: { type: Array, default: () => [] }
})

defineEmits(['whatsapp', 'ver-historial', 'editar', 'eliminar'])
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
    <article
      v-for="cliente in clientes"
      :key="cliente.id"
      class="bg-white rounded-2xl border border-brand-border shadow-xs p-4 flex flex-col justify-between gap-3 hover:border-brand-primary/40 transition"
    >
      <div class="flex items-start justify-between gap-3">
        <button
          type="button"
          @click="$emit('ver-historial', cliente)"
          class="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
        >
          <div class="w-10 h-10 rounded-xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-sm font-extrabold shrink-0">
            {{ (cliente.nombre || '?')[0].toUpperCase() }}
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold text-brand-ink truncate">
              {{ cliente.nombre }} {{ cliente.apellido }}
            </h3>
            <p class="text-[11px] text-gray-500 truncate">
              {{ cliente.telefono || 'Sin teléfono' }}
              <span v-if="cliente.direccion"> · {{ cliente.direccion }}</span>
            </p>
          </div>
        </button>

        <button
          type="button"
          @click="$emit('whatsapp', cliente)"
          :title="cliente.saldoPendiente > 0 ? 'Enviar recordatorio por WhatsApp' : 'Chat por WhatsApp'"
          class="px-2.5 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-[11px] font-bold rounded-xl flex items-center gap-1.5 transition shrink-0 cursor-pointer"
        >
          <i class="bi bi-whatsapp"></i>
          <span>Chat</span>
        </button>
      </div>

      <!-- Resumen comercial -->
      <div class="grid grid-cols-3 gap-2 pt-2.5 border-t border-brand-surface text-xs">
        <div class="bg-brand-surface px-2.5 py-1.5 rounded-xl">
          <span class="block text-[10px] text-gray-400 font-bold uppercase">Pedidos</span>
          <span class="font-extrabold text-brand-ink tabular-nums">{{ cliente.totalPedidosReales }}</span>
        </div>

        <div class="bg-brand-surface px-2.5 py-1.5 rounded-xl">
          <span class="block text-[10px] text-gray-400 font-bold uppercase">Comprado</span>
          <span class="font-extrabold text-emerald-700 tabular-nums">${{ cliente.totalGastado.toFixed(2) }}</span>
        </div>

        <div class="bg-brand-surface px-2.5 py-1.5 rounded-xl">
          <span class="block text-[10px] text-gray-400 font-bold uppercase">Saldo</span>
          <span
            class="font-extrabold tabular-nums"
            :class="cliente.saldoPendiente > 0 ? 'text-amber-600' : 'text-gray-500'"
          >
            ${{ cliente.saldoPendiente.toFixed(2) }}
          </span>
        </div>
      </div>

      <!-- Acciones -->
      <div class="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          @click="$emit('ver-historial', cliente)"
          class="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1 cursor-pointer"
        >
          <i class="bi bi-receipt"></i>
          <span>Ver historial</span>
        </button>

        <div class="flex items-center gap-1">
          <button
            type="button"
            @click="$emit('editar', cliente)"
            class="px-2.5 py-1.5 text-brand-primary hover:bg-brand-surface-alt text-xs font-bold rounded-xl transition cursor-pointer"
            title="Editar datos"
            aria-label="Editar cliente"
          >
            <i class="bi bi-pencil"></i>
          </button>
          <button
            type="button"
            @click="$emit('eliminar', cliente.id)"
            class="px-2.5 py-1.5 text-rose-500 hover:bg-rose-50 text-xs font-bold rounded-xl transition cursor-pointer"
            title="Eliminar cliente"
            aria-label="Eliminar cliente"
          >
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>
    </article>
  </div>
</template>
