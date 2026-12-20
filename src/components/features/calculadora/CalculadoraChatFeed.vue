<script setup>
import { getTipoProductoMeta } from '../../../utils/calculadoraChatEngine'
import { MAX_CALC_CHATS } from '../../../composables/useCalculadoraChats'

defineProps({
  chats: { type: Array, default: () => [] },
  symbol: { type: String, default: '$' },
  limiteAlcanzado: { type: Boolean, default: false }
})

const emit = defineEmits(['nuevo-chat', 'abrir-chat', 'duplicar-chat', 'eliminar-chat'])

const formatearFechaCorta = (iso) => {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const ahora = new Date()
  const esHoy = date.toDateString() === ahora.toDateString()
  if (esHoy) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString([], { day: '2-digit', month: 'short' })
}
</script>

<template>
  <div class="space-y-4">
    <!-- Header tipo app de chats -->
    <div class="flex items-center justify-between gap-3 bg-white px-4 py-3.5 sm:px-5 sm:py-4 rounded-2xl border border-brand-border shadow-xs">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <h1 class="text-lg sm:text-xl font-bold font-serif-title text-brand-ink truncate">
            Calculadora Wanter
          </h1>
          <span
            class="px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0"
            :class="limiteAlcanzado
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-brand-surface-alt text-brand-primary border-brand-border'"
          >
            {{ chats.length }}/{{ MAX_CALC_CHATS }}
          </span>
        </div>
        <p class="text-[11px] text-gray-500 truncate">
          Calcula costos conversando; borradores guardados en JSON local
        </p>
      </div>

      <button
        type="button"
        data-testid="calc-new-chat-btn"
        @click="emit('nuevo-chat')"
        class="w-10 h-10 sm:w-auto sm:px-4 sm:py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        title="Iniciar nuevo chat de cálculo"
        aria-label="Nuevo chat de cálculo"
      >
        <i class="bi bi-plus-lg text-base sm:text-sm"></i>
        <span class="hidden sm:inline">Nuevo cálculo</span>
      </button>
    </div>

    <!-- Aviso si llegó al límite de 10 chats -->
    <div
      v-if="limiteAlcanzado"
      data-testid="calc-limit-banner"
      class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 font-medium flex items-center gap-2"
    >
      <i class="bi bi-exclamation-triangle-fill text-amber-600 shrink-0"></i>
      <span>
        Llegaste al máximo de {{ MAX_CALC_CHATS }} chats. Borra uno de la lista o guárdalo en el Catálogo para iniciar uno nuevo.
      </span>
    </div>

    <!-- Estado vacío -->
    <div
      v-if="chats.length === 0"
      class="bg-white rounded-2xl border border-dashed border-brand-border p-8 text-center space-y-3"
    >
      <div class="w-14 h-14 mx-auto rounded-2xl bg-brand-primary-soft text-brand-primary flex items-center justify-center text-2xl">
        <i class="bi bi-chat-square-dots-fill"></i>
      </div>
      <div class="space-y-1">
        <h2 class="text-sm font-bold text-brand-ink">Aún no tienes cálculos abiertos</h2>
        <p class="text-xs text-gray-500 max-w-sm mx-auto">
          Pulsa <strong>+</strong> para chatear con Wanter: te preguntará el tipo de producto, costos y margen, y dejará lista tu cotización.
        </p>
      </div>
      <button
        type="button"
        @click="emit('nuevo-chat')"
        class="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
      >
        <i class="bi bi-plus-lg"></i>
        <span>Iniciar primer chat</span>
      </button>
    </div>

    <!-- Feed cronológico de chats -->
    <div
      v-else
      data-testid="calc-chat-feed"
      class="bg-white rounded-2xl border border-brand-border shadow-xs divide-y divide-brand-surface overflow-hidden"
    >
      <div
        v-for="chat in chats"
        :key="chat.id"
        :data-testid="`calc-chat-row-${chat.id}`"
        @click="emit('abrir-chat', chat.id)"
        class="p-3.5 sm:px-5 sm:py-4 hover:bg-brand-surface/70 transition flex items-center gap-3 cursor-pointer group"
      >
        <!-- Avatar según tipo de producto -->
        <div
          class="w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0"
          :class="chat.status === 'finalizado'
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-brand-surface-alt text-brand-primary'"
        >
          <i :class="['bi', getTipoProductoMeta(chat.productType).icono]"></i>
        </div>

        <!-- Información del chat -->
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-xs sm:text-sm font-bold text-brand-ink truncate group-hover:text-brand-primary transition">
              {{ chat.title || 'Borrador sin nombre' }}
            </h3>
            <span class="text-[10px] text-gray-400 font-medium shrink-0">
              {{ formatearFechaCorta(chat.updatedAt || chat.createdAt) }}
            </span>
          </div>

          <div class="flex items-center flex-wrap gap-1.5 mt-1">
            <span
              class="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
              :class="chat.status === 'finalizado'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-zinc-100 text-zinc-600'"
            >
              {{ chat.status === 'finalizado' ? 'Finalizado' : 'Borrador' }}
            </span>

            <span class="text-[11px] text-gray-500 truncate">
              <template v-if="chat.summary && chat.summary.pvp > 0">
                PVP {{ symbol }}{{ Number(chat.summary.pvp).toFixed(2) }} · Costo {{ symbol }}{{ Number(chat.summary.costo).toFixed(2) }}
              </template>
              <template v-else>
                {{ getTipoProductoMeta(chat.productType).corto }} · Paso {{ (chat.turnos?.length || 0) + 1 }}
              </template>
            </span>
          </div>
        </div>

        <!-- Acciones rápidas: duplicar / borrar -->
        <div class="flex items-center gap-1 shrink-0" @click.stop>
          <button
            type="button"
            @click="emit('duplicar-chat', chat)"
            class="w-8 h-8 rounded-lg text-gray-400 hover:text-brand-primary hover:bg-brand-surface-alt transition flex items-center justify-center cursor-pointer"
            title="Duplicar cálculo"
            aria-label="Duplicar cálculo"
          >
            <i class="bi bi-copy text-xs"></i>
          </button>
          <button
            type="button"
            :data-testid="`calc-delete-chat-${chat.id}`"
            @click="emit('eliminar-chat', chat.id)"
            class="w-8 h-8 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition flex items-center justify-center cursor-pointer"
            title="Borrar chat"
            aria-label="Borrar chat"
          >
            <i class="bi bi-trash text-xs"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
