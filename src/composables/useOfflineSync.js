import { ref } from 'vue'
import { resolverUid } from '../utils/resolverUid'
import { clearUserOfflineData, isDeviceOffline, processOutboxQueue, readOutboxItems } from '../utils/offlineSync'
import { useToast } from './useToast'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const OFFLINE_INTERNET_REQUIRED_MSG =
  'El dispositivo actualmente no tiene conexión a internet. Por favor, revisa las conexiones de Wi-Fi.'

export const ONLINE_ONLY_ROUTE_NAMES = new Set([
  'dashboard-calculadora',
  'dashboard-builder',
  'dashboard-suscripcion',
  'dashboard-suscripcion-pago'
])

const isOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine !== false : true)
const pendingCount = ref(0)
const isSyncing = ref(false)
const lastSyncAt = ref('')

let listenersInitialized = false
let syncPromise = null

export function useOfflineSync() {
  const toast = useToast()

  const refreshPendingCount = async (customUid = null) => {
    const uid = resolverUid(customUid)
    if (!uid || !UUID_REGEX.test(uid)) {
      pendingCount.value = 0
      return 0
    }
    const items = await readOutboxItems(uid)
    pendingCount.value = items.length
    return items.length
  }

  const syncNow = async ({ silent = false, customUid = null } = {}) => {
    isOnline.value = !isDeviceOffline()
    const uid = resolverUid(customUid)
    if (!uid || !UUID_REGEX.test(uid) || !isOnline.value) {
      await refreshPendingCount(uid)
      return { synced: 0, failed: 0, remaining: pendingCount.value }
    }

    if (syncPromise) return syncPromise

    syncPromise = (async () => {
      isSyncing.value = true
      try {
        const res = await processOutboxQueue(uid)
        pendingCount.value = res.remaining
        if (res.synced > 0) {
          lastSyncAt.value = new Date().toISOString()
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('wanter:offline-synced', { detail: res }))
          }
          if (!silent) {
            toast.success(
              res.synced === 1
                ? '1 cambio offline sincronizado con la nube'
                : `${res.synced} cambios offline sincronizados con la nube`
            )
          }
        }
        return res
      } finally {
        isSyncing.value = false
        syncPromise = null
      }
    })()

    return syncPromise
  }

  const initOfflineListeners = () => {
    if (listenersInitialized || typeof window === 'undefined') return
    listenersInitialized = true
    isOnline.value = !isDeviceOffline()

    window.addEventListener('online', () => {
      isOnline.value = true
      window.dispatchEvent(new CustomEvent('wanter:network-restored'))
      syncNow({ silent: false })
    })

    window.addEventListener('offline', () => {
      isOnline.value = false
    })

    refreshPendingCount()
  }

  const notifyOfflineRequired = (customMessage = '') => {
    toast.warning(customMessage || OFFLINE_INTERNET_REQUIRED_MSG)
  }

  const clearLocalCache = async ({ includeOutbox = false, customUid = null } = {}) => {
    const uid = resolverUid(customUid)
    if (!uid || !UUID_REGEX.test(uid)) return { ok: false, reason: 'invalid_uid' }
    await refreshPendingCount(uid)
    if (!includeOutbox && pendingCount.value > 0) {
      return { ok: false, reason: 'pending_outbox' }
    }
    await clearUserOfflineData(uid, { includeOutbox })
    await refreshPendingCount(uid)
    return { ok: true }
  }

  return {
    isOnline,
    pendingCount,
    isSyncing,
    lastSyncAt,
    refreshPendingCount,
    syncNow,
    initOfflineListeners,
    notifyOfflineRequired,
    clearLocalCache
  }
}
