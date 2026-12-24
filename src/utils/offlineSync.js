import { supabase } from '../config/supabase'
import { dataUrlToBlob } from './fileExport'

const DB_NAME = 'wanter_offline_v1'
const DB_VERSION = 1
const CACHE_STORE = 'caches'
const OUTBOX_STORE = 'outbox'

const LS_CACHE_PREFIX = 'wanter_off_cache_'
const LS_OUTBOX_KEY = 'wanter_off_outbox_v1'
const STORAGE_BUCKET = 'wanter-media'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

let dbPromise = null

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null
}

function openDb() {
  if (!hasIndexedDb()) return Promise.resolve(null)
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(CACHE_STORE)) {
          db.createObjectStore(CACHE_STORE, { keyPath: 'key' })
        }
        if (!db.objectStoreNames.contains(OUTBOX_STORE)) {
          const store = db.createObjectStore(OUTBOX_STORE, { keyPath: 'id' })
          store.createIndex('by_uid', 'uid', { unique: false })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })

  return dbPromise
}

export function generateOfflineUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0
    const v = ch === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function isDeviceOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

export function isNetworkError(err) {
  if (isDeviceOffline()) return true
  if (!err) return false
  const msg = String(err.message || err.details || err).toLowerCase()
  return (
    err.name === 'TypeError' ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('fetcherror') ||
    msg.includes('err_internet_disconnected') ||
    msg.includes('timeout')
  )
}

function readLsJson(key, fallback) {
  if (typeof localStorage === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeLsJson(key, value) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Cuota de almacenamiento llena o restringida
  }
}

export async function readCachedCollection(uid, collection) {
  if (!uid || !collection) return []
  const key = `${uid}:${collection}`
  const db = await openDb()

  if (db) {
    try {
      const result = await new Promise((resolve) => {
        const tx = db.transaction(CACHE_STORE, 'readonly')
        const req = tx.objectStore(CACHE_STORE).get(key)
        req.onsuccess = () => resolve(Array.isArray(req.result?.items) ? req.result.items : null)
        req.onerror = () => resolve(null)
      })
      if (result) return result
    } catch {
      // Fallback a localStorage
    }
  }

  const ls = readLsJson(`${LS_CACHE_PREFIX}${key}`, [])
  return Array.isArray(ls) ? ls : []
}

export async function writeCachedCollection(uid, collection, items = []) {
  if (!uid || !collection) return
  const key = `${uid}:${collection}`
  const safeItems = Array.isArray(items) ? items : []
  const db = await openDb()

  if (db) {
    try {
      await new Promise((resolve) => {
        const tx = db.transaction(CACHE_STORE, 'readwrite')
        tx.objectStore(CACHE_STORE).put({
          key,
          uid,
          collection,
          items: safeItems,
          updatedAt: Date.now()
        })
        tx.oncomplete = () => resolve(true)
        tx.onerror = () => resolve(false)
      })
      return
    } catch {
      // Fallback a localStorage
    }
  }

  writeLsJson(`${LS_CACHE_PREFIX}${key}`, safeItems)
}

export async function readOutboxItems(uid = '') {
  const db = await openDb()
  let all

  if (db) {
    try {
      all = await new Promise((resolve) => {
        const tx = db.transaction(OUTBOX_STORE, 'readonly')
        const req = tx.objectStore(OUTBOX_STORE).getAll()
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : [])
        req.onerror = () => resolve([])
      })
    } catch {
      all = readLsJson(LS_OUTBOX_KEY, [])
    }
  } else {
    all = readLsJson(LS_OUTBOX_KEY, [])
  }

  const sorted = (Array.isArray(all) ? all : []).sort((a, b) => (a.seq || 0) - (b.seq || 0))
  return uid ? sorted.filter((item) => item.uid === uid) : sorted
}

export async function enqueueOutboxOperation({
  uid,
  collection,
  op,
  recordId,
  payload = null,
  localRow = null
}) {
  if (!uid || !collection || !op) return null

  const item = {
    id: generateOfflineUuid(),
    seq: Date.now() * 1000 + Math.floor(Math.random() * 1000),
    uid,
    collection,
    op,
    recordId: String(recordId || ''),
    payload,
    localRow,
    createdAt: new Date().toISOString()
  }

  const db = await openDb()
  if (db) {
    try {
      await new Promise((resolve) => {
        const tx = db.transaction(OUTBOX_STORE, 'readwrite')
        tx.objectStore(OUTBOX_STORE).put(item)
        tx.oncomplete = () => resolve(true)
        tx.onerror = () => resolve(false)
      })
      return item
    } catch {
      // Fallback a localStorage
    }
  }

  const list = readLsJson(LS_OUTBOX_KEY, [])
  list.push(item)
  writeLsJson(LS_OUTBOX_KEY, list)
  return item
}

async function removeOutboxItem(id) {
  const db = await openDb()
  if (db) {
    try {
      await new Promise((resolve) => {
        const tx = db.transaction(OUTBOX_STORE, 'readwrite')
        tx.objectStore(OUTBOX_STORE).delete(id)
        tx.oncomplete = () => resolve(true)
        tx.onerror = () => resolve(false)
      })
      return
    } catch {
      // Fallback a localStorage
    }
  }

  const list = readLsJson(LS_OUTBOX_KEY, [])
  writeLsJson(
    LS_OUTBOX_KEY,
    (Array.isArray(list) ? list : []).filter((entry) => entry.id !== id)
  )
}

export async function clearUserOfflineData(uid, { includeOutbox = false } = {}) {
  if (!uid) return
  if (typeof localStorage !== 'undefined') {
    const prefix = `${LS_CACHE_PREFIX}${uid}:`
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(prefix)) {
        localStorage.removeItem(k)
      }
    }
    if (includeOutbox) {
      const remaining = readLsJson(LS_OUTBOX_KEY, []).filter((item) => item?.uid !== uid)
      writeLsJson(LS_OUTBOX_KEY, remaining)
    }
  }
  const db = await openDb()
  if (db) {
    await new Promise((resolve) => {
      const stores = includeOutbox ? [CACHE_STORE, OUTBOX_STORE] : [CACHE_STORE]
      const tx = db.transaction(stores, 'readwrite')
      const cacheStore = tx.objectStore(CACHE_STORE)
      const cacheCursorReq = cacheStore.openCursor()
      cacheCursorReq.onsuccess = (ev) => {
        const cursor = ev.target.result
        if (!cursor) return
        if (String(cursor.key || '').startsWith(`${uid}:`)) {
          cursor.delete()
        }
        cursor.continue()
      }
      if (includeOutbox) {
        const outboxStore = tx.objectStore(OUTBOX_STORE)
        const outboxCursorReq = outboxStore.openCursor()
        outboxCursorReq.onsuccess = (ev) => {
          const cursor = ev.target.result
          if (!cursor) return
          if (cursor.value?.uid === uid) {
            cursor.delete()
          }
          cursor.continue()
        }
      }
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    })
  }
}

export async function clearOfflineDataForTests() {
  if (typeof localStorage !== 'undefined') {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(LS_CACHE_PREFIX) || k === LS_OUTBOX_KEY) {
        localStorage.removeItem(k)
      }
    }
  }
  const db = await openDb()
  if (db) {
    await new Promise((resolve) => {
      const tx = db.transaction([CACHE_STORE, OUTBOX_STORE], 'readwrite')
      tx.objectStore(CACHE_STORE).clear()
      tx.objectStore(OUTBOX_STORE).clear()
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    })
  }
}

/**
 * Fusiona filas descargadas del servidor con operaciones locales pendientes en Outbox,
 * evitando que una recarga borre cambios creados offline antes de sincronizar.
 */
export async function mergeServerRowsWithOutbox(uid, collection, serverRows = [], idField = 'id') {
  const queue = (await readOutboxItems(uid)).filter((q) => q.collection === collection)
  let rows = Array.isArray(serverRows) ? [...serverRows] : []

  for (const item of queue) {
    if (item.op === 'insert' && item.localRow) {
      const rowId = String(item.localRow[idField] || item.recordId)
      if (!rows.some((r) => String(r?.[idField]) === rowId)) {
        rows.unshift(item.localRow)
      }
    } else if (item.op === 'update' && item.localRow) {
      const idx = rows.findIndex((r) => String(r?.[idField]) === item.recordId)
      if (idx !== -1) {
        rows[idx] = { ...rows[idx], ...item.localRow }
      }
    } else if (item.op === 'delete') {
      rows = rows.filter((r) => String(r?.[idField]) !== item.recordId)
    }
  }

  return rows
}

async function resolveDeferredImageIfNeeded(uid, payload = {}) {
  if (!payload || typeof payload !== 'object') return payload
  const img = payload.imagen
  if (typeof img !== 'string' || !img.startsWith('data:image/')) {
    return payload
  }
  if (!supabase || !UUID_REGEX.test(uid)) return payload

  const blob = dataUrlToBlob(img)
  const mime = String(blob.type || 'image/jpeg').toLowerCase()
  const extMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
  }
  const safeExt = extMap[mime]
  if (!safeExt || blob.size <= 0 || blob.size > 5 * 1024 * 1024) {
    return { ...payload, imagen: '' }
  }

  const filePath = `${uid}/catalogo/${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${safeExt}`
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, blob, { upsert: true, contentType: mime })

  if (uploadError) throw uploadError

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath)
  return { ...payload, imagen: data?.publicUrl || '' }
}

async function executeOutboxItem(item) {
  if (!supabase || !UUID_REGEX.test(item.uid)) {
    throw new Error('Supabase no disponible para sincronizar')
  }

  const { uid, collection, op, recordId } = item
  let payload = item.payload ? { ...item.payload } : {}

  if (collection === 'catalogo' && (op === 'insert' || op === 'update')) {
    payload = await resolveDeferredImageIfNeeded(uid, payload)
  }

  if (op === 'insert') {
    const insertRow = { ...payload, user_id: uid }
    if (recordId && UUID_REGEX.test(recordId)) {
      insertRow.id = recordId
    }
    let { error } = await supabase.from(collection).insert(insertRow)
    if (
      error &&
      collection === 'catalogo' &&
      (String(error.message || '').includes('calculo_chat') || String(error.message || '').includes('subcategoria'))
    ) {
      const fallback = { ...insertRow }
      delete fallback.calculo_chat
      if (String(error.message || '').includes('subcategoria')) delete fallback.subcategoria
      ;({ error } = await supabase.from(collection).insert(fallback))
    }
    if (error && collection === 'cuentas' && String(error.message || '').includes('tipo_cuenta')) {
      const fallback = { ...insertRow }
      delete fallback.tipo_cuenta
      ;({ error } = await supabase.from(collection).insert(fallback))
    }
    if (error && error.code !== '23505') {
      throw error
    }
    return
  }

  if (op === 'update') {
    let { error } = await supabase
      .from(collection)
      .update(payload)
      .eq('id', recordId)
      .eq('user_id', uid)
    if (
      error &&
      collection === 'catalogo' &&
      (String(error.message || '').includes('calculo_chat') || String(error.message || '').includes('subcategoria'))
    ) {
      const fallback = { ...payload }
      delete fallback.calculo_chat
      if (String(error.message || '').includes('subcategoria')) delete fallback.subcategoria
      ;({ error } = await supabase
        .from(collection)
        .update(fallback)
        .eq('id', recordId)
        .eq('user_id', uid))
    }
    if (error && collection === 'cuentas' && String(error.message || '').includes('tipo_cuenta')) {
      const fallback = { ...payload }
      delete fallback.tipo_cuenta
      ;({ error } = await supabase
        .from(collection)
        .update(fallback)
        .eq('id', recordId)
        .eq('user_id', uid))
    }
    if (error) throw error
    return
  }

  if (op === 'delete') {
    const { error } = await supabase
      .from(collection)
      .delete()
      .eq('id', recordId)
      .eq('user_id', uid)
    if (error) throw error
  }
}

export async function processOutboxQueue(uid) {
  if (!uid || !UUID_REGEX.test(uid) || !supabase || isDeviceOffline()) {
    return { synced: 0, failed: 0, remaining: (await readOutboxItems(uid)).length }
  }

  const queue = await readOutboxItems(uid)
  let synced = 0
  let failed = 0

  for (const item of queue) {
    try {
      await executeOutboxItem(item)
      await removeOutboxItem(item.id)
      synced += 1
    } catch (err) {
      if (isNetworkError(err)) {
        break
      }
      // Error de validación / esquema permanente: descartar elemento corrupto para no trancar la cola
      console.warn(`Operación offline descartada (${item.collection}/${item.op}):`, err?.message || err)
      await removeOutboxItem(item.id)
      failed += 1
    }
  }

  const remaining = (await readOutboxItems(uid)).length
  return { synced, failed, remaining }
}
