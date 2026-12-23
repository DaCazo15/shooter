import {
  readCachedCollection,
  writeCachedCollection,
  enqueueOutboxOperation,
  mergeServerRowsWithOutbox,
  isDeviceOffline,
  isNetworkError
} from './offlineSync'
import { useOfflineSync } from '../composables/useOfflineSync'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Carga una colección hidratando caché local inmediatamente y sincronizando
 * con el servidor si hay conexión (preservando cambios en Outbox).
 */
export async function loadCollectionOfflineAware({
  uid,
  collection,
  fetchFn,
  applyRows,
  idField = 'id'
}) {
  if (!uid || !UUID_REGEX.test(uid)) return { fromCache: false, synced: false }

  const cached = await readCachedCollection(uid, collection)
  if (cached.length > 0) {
    applyRows(cached)
  }

  if (isDeviceOffline()) {
    return { fromCache: true, synced: false }
  }

  try {
    const serverRows = await fetchFn()
    const merged = await mergeServerRowsWithOutbox(uid, collection, serverRows, idField)
    applyRows(merged)
    await writeCachedCollection(uid, collection, merged)
    return { fromCache: false, synced: true }
  } catch (err) {
    if (isNetworkError(err)) {
      return { fromCache: true, synced: false }
    }
    throw err
  }
}

/**
 * Ejecuta una mutación en línea o la encola en el Outbox offline si no hay red,
 * persistiendo siempre la caché local optimista.
 */
export async function mutateOfflineAware({
  uid,
  collection,
  op,
  recordId,
  payload = null,
  localRow = null,
  getSnapshot,
  onlineFn
}) {
  const { refreshPendingCount } = useOfflineSync()

  const saveSnapshot = async () => {
    if (typeof getSnapshot === 'function') {
      await writeCachedCollection(uid, collection, getSnapshot())
    }
  }

  if (!uid || !UUID_REGEX.test(uid)) {
    return { queued: false, result: null }
  }

  if (isDeviceOffline()) {
    await enqueueOutboxOperation({ uid, collection, op, recordId, payload, localRow })
    await saveSnapshot()
    await refreshPendingCount(uid)
    return { queued: true, result: localRow }
  }

  try {
    const result = await onlineFn()
    await saveSnapshot()
    return { queued: false, result }
  } catch (err) {
    if (isNetworkError(err)) {
      await enqueueOutboxOperation({ uid, collection, op, recordId, payload, localRow })
      await saveSnapshot()
      await refreshPendingCount(uid)
      return { queued: true, result: localRow }
    }
    throw err
  }
}
