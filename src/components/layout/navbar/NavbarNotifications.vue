<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useNotificaciones } from '../../../composables/useNotificaciones'
import { useToast } from '../../../composables/useToast'

const router = useRouter()
const toast = useToast()
const {
  notificaciones,
  noLeidasCount,
  alertasActivas,
  sincronizarEstadoAlertas,
  toggleAlertasDispositivo,
  iniciarEscuchaNotificaciones,
  detenerEscucha,
  marcarComoLeida,
  marcarTodasLeidas,
  eliminarNotificacion
} = useNotificaciones()

const abierto = ref(false)
const dropdownRef = ref(null)

const iconPorTipo = (tipo) => {
  const map = {
    stock_bajo: 'bi-exclamation-triangle-fill text-brand-accent',
    pedido_listo: 'bi-bag-check-fill text-emerald-600',
    entrega_hoy: 'bi-truck text-brand-primary',
    bienvenida: 'bi-stars text-brand-primary',
    recordatorio: 'bi-calendar-event-fill text-brand-primary',
    recordatorio_agenda: 'bi-alarm-fill text-brand-accent'
  }
  return map[tipo] || 'bi-bell-fill text-brand-primary'
}

const formatearFecha = (iso) => {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('es-VE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const abrirNotificacion = async (notif) => {
  await marcarComoLeida(notif.id)
  abierto.value = false
  if (notif.enlace) {
    router.push(notif.enlace)
  }
}

const activarAlertasDispositivo = async () => {
  const res = await toggleAlertasDispositivo()
  if (res.active) {
    toast.success('Notificaciones activadas en este dispositivo')
  } else if (res.reason === 'disabled') {
    toast.info('Notificaciones desactivadas en este dispositivo')
  } else {
    toast.info('Puedes habilitar los permisos en los ajustes del navegador o teléfono')
  }
}

const handleClickOutside = (event) => {
  if (abierto.value && dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    abierto.value = false
  }
}

const handlePushNavigate = (event) => {
  const enlace = event?.detail?.enlace
  if (enlace) {
    abierto.value = false
    router.push(enlace)
  }
}

onMounted(() => {
  sincronizarEstadoAlertas()
  iniciarEscuchaNotificaciones()
  document.addEventListener('click', handleClickOutside)
  window.addEventListener('wanter:navigate', handlePushNavigate)
})

onBeforeUnmount(() => {
  detenerEscucha()
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('wanter:navigate', handlePushNavigate)
})
</script>

<template>
  <div ref="dropdownRef" class="relative">
    <button
      type="button"
      @click="abierto = !abierto"
      :aria-expanded="abierto"
      aria-label="Notificaciones"
      title="Notificaciones"
      class="relative w-10 h-10 rounded-full flex items-center justify-center bg-brand-ink-soft hover:bg-brand-ink-border text-brand-surface border border-brand-ink-border transition focus:outline-none focus:ring-2 focus:ring-brand-primary cursor-pointer"
    >
      <i class="bi bi-bell-fill text-sm"></i>
      <span
        v-if="noLeidasCount > 0"
        class="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 px-1 rounded-full bg-brand-primary text-white text-[10px] font-black flex items-center justify-center shadow-xs border border-brand-ink"
      >
        {{ noLeidasCount > 9 ? '9+' : noLeidasCount }}
      </span>
    </button>

    <div
      v-if="abierto"
      class="fixed inset-x-3 top-18 sm:inset-x-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-88 bg-white rounded-2xl shadow-2xl border border-brand-border text-brand-ink z-50 overflow-hidden"
    >
      <div class="px-4 py-3 border-b border-brand-border bg-brand-surface flex items-center justify-between gap-2">
        <div>
          <h3 class="text-xs font-bold text-brand-ink">Notificaciones</h3>
          <p class="text-[10px] text-gray-500">
            {{ noLeidasCount > 0 ? `${noLeidasCount} sin leer` : 'Todo al día' }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            data-testid="notifications-toggle-switch"
            :aria-checked="alertasActivas"
            @click="activarAlertasDispositivo"
            :title="alertasActivas ? 'Desactivar notificaciones en este dispositivo' : 'Activar notificaciones en este dispositivo'"
            class="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full text-[11px] font-bold text-white transition cursor-pointer shadow-xs"
            :class="alertasActivas ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'"
          >
            <span
              class="relative inline-flex w-7 h-4 rounded-full bg-black/20 p-0.5 transition items-center"
            >
              <span
                class="w-3 h-3 rounded-full bg-white shadow-xs transition-transform"
                :class="alertasActivas ? 'translate-x-3' : 'translate-x-0'"
              ></span>
            </span>
            <span>{{ alertasActivas ? 'Activas' : 'Apagadas' }}</span>
          </button>
          <button
            v-if="noLeidasCount > 0"
            type="button"
            @click="marcarTodasLeidas"
            class="text-[11px] font-bold text-gray-500 hover:text-brand-ink cursor-pointer"
          >
            Leer todas
          </button>
        </div>
      </div>

      <div class="max-h-80 overflow-y-auto divide-y divide-brand-surface">
        <div v-if="!notificaciones.length" class="p-6 text-center text-xs text-gray-400">
          No tienes notificaciones todavía.
        </div>

        <div
          v-for="notif in notificaciones"
          :key="notif.id"
          class="p-3.5 hover:bg-brand-surface transition flex items-start gap-3 cursor-pointer"
          :class="!notif.leida ? 'bg-brand-primary-soft/35' : ''"
          @click="abrirNotificacion(notif)"
        >
          <div class="w-8 h-8 rounded-xl bg-white border border-brand-border flex items-center justify-center shrink-0 mt-0.5">
            <i :class="['bi text-sm', iconPorTipo(notif.tipo)]"></i>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <p class="text-xs font-bold text-brand-ink truncate">{{ notif.titulo }}</p>
              <span v-if="!notif.leida" class="w-2 h-2 rounded-full bg-brand-primary shrink-0"></span>
            </div>
            <p class="text-[11px] text-gray-600 leading-snug mt-0.5">{{ notif.mensaje }}</p>
            <p class="text-[10px] text-gray-400 mt-1">{{ formatearFecha(notif.created_at) }}</p>
          </div>

          <button
            type="button"
            @click.stop="eliminarNotificacion(notif.id)"
            title="Descartar"
            class="text-gray-300 hover:text-red-500 p-1 shrink-0"
          >
            <i class="bi bi-x"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
