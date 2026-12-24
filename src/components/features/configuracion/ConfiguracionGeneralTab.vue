<script setup>
import { computed, onMounted, ref } from 'vue'
import { useNotificaciones } from '../../../composables/useNotificaciones'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { getPlatformName } from '../../../utils/platform'

const toast = useToast()
const {
  alertasActivas,
  sincronizarEstadoAlertas,
  toggleAlertasDispositivo
} = useNotificaciones()
const {
  isOnline,
  pendingCount,
  isSyncing,
  lastSyncAt,
  refreshPendingCount,
  syncNow,
  notifyOfflineRequired,
  clearLocalCache
} = useOfflineSync()

const limpiandoCache = ref(false)
const platform = getPlatformName()

const ultimaSyncTexto = computed(() => {
  if (!lastSyncAt.value) return 'Sin sincronizaciones en esta sesión'
  try {
    return new Date(lastSyncAt.value).toLocaleTimeString('es-VE', {
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return lastSyncAt.value
  }
})

onMounted(() => {
  sincronizarEstadoAlertas()
  refreshPendingCount()
})

const handleToggleAlertas = async () => {
  const res = await toggleAlertasDispositivo()
  if (res.active) {
    toast.success('Notificaciones activadas en este dispositivo')
  } else if (res.reason === 'disabled') {
    toast.info('Notificaciones desactivadas en este dispositivo')
  } else {
    toast.info('Activa el permiso de notificaciones en los ajustes de tu navegador o teléfono')
  }
}

const handleSyncNow = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  const res = await syncNow({ silent: false })
  if (res.synced === 0 && res.remaining === 0) {
    toast.info('Todo está al día con Wanter Cloud')
  }
}

const handleClearCache = async () => {
  if (pendingCount.value > 0) {
    toast.warning('Sincroniza primero tus cambios pendientes antes de limpiar la caché local')
    return
  }
  limpiandoCache.value = true
  try {
    const res = await clearLocalCache({ includeOutbox: false })
    if (res.ok) {
      toast.success('Caché local limpia. Los datos se actualizarán al consultar cada módulo')
    } else if (res.reason === 'pending_outbox') {
      toast.warning('Hay cambios pendientes por subir; sincronízalos primero')
    }
  } finally {
    limpiandoCache.value = false
  }
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <!-- Notificaciones del dispositivo -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
            <i class="bi bi-bell-fill text-brand-primary"></i>
            <span>Notificaciones del Dispositivo</span>
          </h2>
          <p class="text-xs text-gray-500 mt-1">
            Recibe avisos de entregas para hoy, stock bajo y recordatorios de tu agenda.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          :aria-checked="alertasActivas"
          data-testid="settings-alerts-switch"
          @click="handleToggleAlertas"
          class="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer"
          :class="alertasActivas ? 'bg-emerald-500' : 'bg-rose-500'"
          :title="alertasActivas ? 'Notificaciones activas (toca para apagar)' : 'Notificaciones apagadas (toca para activar)'"
        >
          <span
            class="inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform"
            :class="alertasActivas ? 'translate-x-6' : 'translate-x-1'"
          ></span>
        </button>
      </div>

      <div
        class="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
        :class="alertasActivas ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'"
      >
        <span
          class="w-2 h-2 rounded-full shrink-0"
          :class="alertasActivas ? 'bg-emerald-500' : 'bg-rose-500'"
        ></span>
        <span>
          {{ alertasActivas ? 'Alertas activas en este dispositivo' : 'Alertas desactivadas en este dispositivo' }}
        </span>
      </div>
    </div>

    <!-- Estado Offline y Sincronización -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
            <i class="bi bi-cloud-check-fill text-brand-primary"></i>
            <span>Datos Offline &amp; Sincronización</span>
          </h2>
          <p class="text-xs text-gray-500 mt-1">
            Cambios en cola pendientes: <strong class="text-brand-ink">{{ pendingCount }}</strong>
          </p>
          <p class="text-[11px] text-gray-400 mt-0.5">
            Última sincronización: {{ ultimaSyncTexto }}
          </p>
        </div>

        <span
          class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0"
          :class="isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
        >
          {{ isOnline ? 'En línea' : 'Sin conexión' }}
        </span>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          :disabled="isSyncing"
          @click="handleSyncNow"
          class="px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          :class="!isOnline
            ? 'bg-zinc-200 text-zinc-500 grayscale'
            : 'bg-brand-primary hover:bg-brand-primary-hover text-white disabled:opacity-50'"
        >
          <i :class="!isOnline ? 'bi bi-wifi-off' : isSyncing ? 'bi bi-arrow-repeat animate-spin' : 'bi bi-arrow-repeat'"></i>
          <span>{{ isSyncing ? 'Sincronizando...' : 'Sincronizar ahora' }}</span>
        </button>

        <button
          type="button"
          :disabled="limpiandoCache || pendingCount > 0"
          @click="handleClearCache"
          class="px-3.5 py-2 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          :title="pendingCount > 0 ? 'Sincroniza los cambios pendientes primero' : 'Liberar datos cacheados en el dispositivo'"
        >
          <i class="bi bi-trash3 mr-1"></i>
          <span>{{ limpiandoCache ? 'Limpiando...' : 'Limpiar caché local' }}</span>
        </button>
      </div>
    </div>

    <!-- Pie discreto de versión -->
    <div class="md:col-span-2 px-4 py-3 rounded-2xl bg-white border border-brand-border flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
      <div class="flex items-center gap-2 font-semibold text-brand-ink">
        <i class="bi bi-app-indicator text-brand-primary"></i>
        <span>Wanter Business Studio · v1.0</span>
      </div>
      <span class="text-[11px] uppercase tracking-wider font-semibold text-gray-400">
        Entorno: {{ platform }}
      </span>
    </div>
  </div>
</template>
