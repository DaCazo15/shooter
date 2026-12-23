import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

import {
  generateOfflineUuid,
  readCachedCollection,
  writeCachedCollection,
  readOutboxItems,
  enqueueOutboxOperation,
  mergeServerRowsWithOutbox,
  clearOfflineDataForTests
} from '../src/utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../src/utils/offlineCollection'

const UID_A = '11111111-1111-4111-8111-111111111111'
const UID_B = '22222222-2222-4222-8222-222222222222'

describe('offlineSync & offlineCollection', () => {
  const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine')

  function setNavigatorOnline(online) {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => online
    })
  }

  beforeEach(async () => {
    if (typeof localStorage !== 'undefined') localStorage.clear()
    await clearOfflineDataForTests()
    setNavigatorOnline(true)
  })

  afterEach(() => {
    if (originalOnLineDescriptor) {
      Object.defineProperty(Navigator.prototype, 'onLine', originalOnLineDescriptor)
    } else {
      delete navigator.onLine
    }
  })

  it('aisla correctamente la caché por UID de usuario', async () => {
    await writeCachedCollection(UID_A, 'catalogo', [{ id: 'p1', nombre: 'Producto A' }])
    await writeCachedCollection(UID_B, 'catalogo', [{ id: 'p2', nombre: 'Producto B' }])

    const rowsA = await readCachedCollection(UID_A, 'catalogo')
    const rowsB = await readCachedCollection(UID_B, 'catalogo')

    expect(rowsA).toEqual([{ id: 'p1', nombre: 'Producto A' }])
    expect(rowsB).toEqual([{ id: 'p2', nombre: 'Producto B' }])
  })

  it('preserva inserciones, actualizaciones y eliminaciones optimistas al fusionar con servidor', async () => {
    const idInsert = generateOfflineUuid()
    const idUpdate = generateOfflineUuid()
    const idDelete = generateOfflineUuid()

    await enqueueOutboxOperation({
      uid: UID_A,
      collection: 'clientes',
      op: 'insert',
      recordId: idInsert,
      payload: { id: idInsert, user_id: UID_A, nombre: 'Cliente Nuevo Offline' },
      localRow: { id: idInsert, nombre: 'Cliente Nuevo Offline' }
    })

    await enqueueOutboxOperation({
      uid: UID_A,
      collection: 'clientes',
      op: 'update',
      recordId: idUpdate,
      payload: { nombre: 'Cliente Editado Offline' },
      localRow: { id: idUpdate, nombre: 'Cliente Editado Offline', telefono: '0414-000' }
    })

    await enqueueOutboxOperation({
      uid: UID_A,
      collection: 'clientes',
      op: 'delete',
      recordId: idDelete
    })

    const serverRows = [
      { id: idUpdate, nombre: 'Cliente Viejo', telefono: '0414-000' },
      { id: idDelete, nombre: 'Cliente Eliminado' }
    ]

    const merged = await mergeServerRowsWithOutbox(UID_A, 'clientes', serverRows)

    expect(merged.map((r) => r.id)).toEqual([idInsert, idUpdate])
    expect(merged[0].nombre).toBe('Cliente Nuevo Offline')
    expect(merged[1].nombre).toBe('Cliente Editado Offline')
  })

  it('sirve datos desde la caché local sin llamar al servidor cuando navigator.onLine es false', async () => {
    await writeCachedCollection(UID_A, 'pedidos', [
      { id: 'ped-1', cliente: 'María', total: 25 }
    ])

    setNavigatorOnline(false)
    const fetchFn = vi.fn()
    let applied = []

    const res = await loadCollectionOfflineAware({
      uid: UID_A,
      collection: 'pedidos',
      fetchFn,
      applyRows: (rows) => {
        applied = rows
      }
    })

    expect(res).toEqual({ fromCache: true, synced: false })
    expect(fetchFn).not.toHaveBeenCalled()
    expect(applied).toHaveLength(1)
    expect(applied[0].cliente).toBe('María')
  })

  it('encola mutaciones en orden FIFO y guarda caché optimista cuando está sin conexión', async () => {
    setNavigatorOnline(false)
    const onlineFn = vi.fn()
    const id1 = generateOfflineUuid()
    const id2 = generateOfflineUuid()
    const snapshot = [
      { id: id1, nombre: 'Camisa' },
      { id: id2, nombre: 'Gorra' }
    ]

    const r1 = await mutateOfflineAware({
      uid: UID_A,
      collection: 'catalogo',
      op: 'insert',
      recordId: id1,
      payload: { id: id1, nombre: 'Camisa' },
      localRow: { id: id1, nombre: 'Camisa' },
      getSnapshot: () => snapshot,
      onlineFn
    })

    const r2 = await mutateOfflineAware({
      uid: UID_A,
      collection: 'catalogo',
      op: 'update',
      recordId: id2,
      payload: { nombre: 'Gorra Azul' },
      localRow: { id: id2, nombre: 'Gorra Azul' },
      getSnapshot: () => snapshot,
      onlineFn
    })

    expect(r1.queued).toBe(true)
    expect(r2.queued).toBe(true)
    expect(onlineFn).not.toHaveBeenCalled()

    const outbox = await readOutboxItems(UID_A)
    expect(outbox).toHaveLength(2)
    expect(outbox[0].recordId).toBe(id1)
    expect(outbox[0].op).toBe('insert')
    expect(outbox[1].recordId).toBe(id2)
    expect(outbox[1].op).toBe('update')

    const cached = await readCachedCollection(UID_A, 'catalogo')
    expect(cached).toHaveLength(2)
  })
})
