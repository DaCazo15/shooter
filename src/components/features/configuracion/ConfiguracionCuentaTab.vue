<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../../stores/authStore'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { exportBlobFile } from '../../../utils/fileExport'
import { readCachedCollection } from '../../../utils/offlineSync'
import { resolverUid } from '../../../utils/resolverUid'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const exportando = ref(false)
const modalEliminarAbierto = ref(false)
const textoConfirmacion = ref('')
const eliminando = ref(false)

const handleExportarRespaldo = async () => {
  exportando.value = true
  try {
    const uid = resolverUid(authStore.user?.uid)
    const [catalogo, pedidos, clientes, inventario, proveedores, cuentas, movimientos, agenda] =
      uid
        ? await Promise.all([
            readCachedCollection(uid, 'catalogo'),
            readCachedCollection(uid, 'pedidos'),
            readCachedCollection(uid, 'clientes'),
            readCachedCollection(uid, 'inventario'),
            readCachedCollection(uid, 'proveedores'),
            readCachedCollection(uid, 'cuentas'),
            readCachedCollection(uid, 'movimientos_caja'),
            readCachedCollection(uid, 'tareas_agenda')
          ])
        : [[], [], [], [], [], [], [], []]

    const backup = {
      exportedAt: new Date().toISOString(),
      app: 'Wanter Business Studio v1.0',
      perfil: authStore.user,
      catalogo,
      pedidos,
      clientes,
      inventario,
      proveedores,
      cuentas,
      movimientos,
      agenda
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const fecha = new Date().toISOString().slice(0, 10)
    const res = await exportBlobFile(blob, `wanter-respaldo-${fecha}.json`, {
      mimeType: 'application/json',
      shareTitle: 'Respaldo Wanter'
    })
    toast.success(`Respaldo guardado (${res.location || 'Descargas'})`)
  } catch (err) {
    toast.error(err?.message || 'No se pudo exportar el respaldo')
  } finally {
    exportando.value = false
  }
}

const abrirModalEliminar = () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  textoConfirmacion.value = ''
  modalEliminarAbierto.value = true
}

const confirmarEliminacion = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (textoConfirmacion.value.trim().toUpperCase() !== 'ELIMINAR') {
    toast.warning('Escribe ELIMINAR en mayúsculas para confirmar')
    return
  }
  eliminando.value = true
  try {
    await authStore.deleteAccount(textoConfirmacion.value)
    modalEliminarAbierto.value = false
    toast.info('Tu cuenta y tus datos fueron eliminados permanentemente')
    router.push({ name: 'login' })
  } catch (err) {
    toast.error(err?.message || 'No se pudo eliminar la cuenta')
  } finally {
    eliminando.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- Respaldo previo -->
    <div class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-sm font-bold text-brand-ink flex items-center gap-2">
          <i class="bi bi-download text-brand-primary"></i>
          <span>Exportar Respaldo de Datos</span>
        </h2>
        <p class="text-xs text-gray-500 mt-1">
          Descarga una copia JSON con tu catálogo, pedidos, clientes, inventario, caja y agenda.
        </p>
      </div>

      <button
        type="button"
        :disabled="exportando"
        @click="handleExportarRespaldo"
        class="px-4 py-2 rounded-xl bg-brand-surface-alt hover:bg-brand-border text-brand-ink text-xs font-bold transition shrink-0 cursor-pointer disabled:opacity-50"
      >
        <i class="bi bi-filetype-json mr-1.5"></i>
        <span>{{ exportando ? 'Generando...' : 'Descargar respaldo JSON' }}</span>
      </button>
    </div>

    <!-- Zona de peligro -->
    <div class="bg-rose-50/70 p-5 rounded-2xl border border-rose-200 space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-sm font-bold text-rose-900 flex items-center gap-2">
            <i class="bi bi-exclamation-octagon-fill text-rose-600"></i>
            <span>Eliminar Cuenta Permanentemente</span>
          </h2>
          <p class="text-xs text-rose-800/90 mt-1 leading-relaxed">
            Esta acción es irreversible: eliminará tu perfil, catálogo, pedidos, movimientos de caja, clientes, agenda, imágenes almacenadas y liberará tu subdominio web.
          </p>
        </div>

        <button
          type="button"
          data-testid="settings-delete-account-open-btn"
          @click="abrirModalEliminar"
          class="px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 cursor-pointer"
          :class="!isOnline
            ? 'bg-zinc-200 text-zinc-500 border border-zinc-300 grayscale'
            : 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'"
        >
          <i :class="!isOnline ? 'bi bi-wifi-off' : 'bi bi-trash3-fill'"></i>
          <span>Eliminar mi cuenta</span>
        </button>
      </div>
    </div>

    <!-- Modal de confirmación doble -->
    <div
      v-if="modalEliminarAbierto"
      class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      @click.self="modalEliminarAbierto = false"
    >
      <div class="w-full max-w-md bg-white rounded-3xl border border-brand-border shadow-2xl p-5 space-y-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center text-base shrink-0">
              <i class="bi bi-exclamation-triangle-fill"></i>
            </span>
            <div>
              <h3 class="text-sm font-extrabold text-brand-ink">Confirmar eliminación</h3>
              <p class="text-[11px] text-gray-500">Se borrarán todos tus datos de Wanter</p>
            </div>
          </div>
          <button
            type="button"
            @click="modalEliminarAbierto = false"
            class="p-1.5 rounded-lg text-gray-400 hover:text-brand-ink cursor-pointer"
          >
            <i class="bi bi-x-lg text-xs"></i>
          </button>
        </div>

        <div
          v-if="!isOnline"
          class="px-3 py-2 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-700 text-[11px] font-semibold flex items-center gap-2"
        >
          <i class="bi bi-wifi-off text-zinc-500"></i>
          <span>Sin conexión a internet. No puedes eliminar la cuenta offline.</span>
        </div>

        <div class="space-y-2">
          <label class="block text-xs font-semibold text-gray-700">
            Escribe <strong class="text-rose-700">ELIMINAR</strong> para confirmar:
          </label>
          <input
            v-model="textoConfirmacion"
            type="text"
            :disabled="!isOnline || eliminando"
            data-testid="settings-delete-confirm-input"
            placeholder="ELIMINAR"
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-xs font-bold uppercase focus:ring-2 focus:ring-rose-500 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div class="flex justify-end gap-2 pt-1">
          <button
            type="button"
            @click="modalEliminarAbierto = false"
            class="px-4 py-2 rounded-xl border border-brand-border text-xs font-bold text-gray-600 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            :disabled="!isOnline || eliminando || textoConfirmacion.trim().toUpperCase() !== 'ELIMINAR'"
            data-testid="settings-delete-confirm-btn"
            @click="confirmarEliminacion"
            class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed"
          >
            {{ eliminando ? 'Eliminando...' : 'Eliminar definitivamente' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
