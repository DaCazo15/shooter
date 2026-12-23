import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const mapRowToMaterial = (row) => ({
  id: row.id,
  nombre: row.nombre,
  categoria: row.categoria,
  cantidad: Number(row.cantidad) || 0,
  unidad: row.unidad,
  costoUnitario: Number(row.costo_unitario ?? row.costoUnitario) || 0,
  stockMinimo: Number(row.stock_minimo ?? row.stockMinimo) || 0,
  proveedor: row.proveedor || '',
  notas: row.notas || ''
})

export function useInventario(initialUid = null) {
  const materiales = ref([])
  const cargando = ref(false)
  const errorGuardado = ref(null)
  const modalAbierto = ref(false)
  const materialEditar = ref(null)
  let realtimeChannel = null

  const getUid = (customUid = null) => resolverUid(customUid, initialUid)

  const cargarMateriales = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      cargando.value = false
      return
    }
    await loadCollectionOfflineAware({
      uid,
      collection: 'inventario',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('inventario')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
        if (error) throw error
        return (data || []).map(mapRowToMaterial)
      },
      applyRows: (rows) => {
        materiales.value = rows.map(mapRowToMaterial)
      }
    })
    cargando.value = false
  }

  let syncHandler = null

  const obtenerMateriales = (customUid = null) => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
    if (syncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', syncHandler)
      syncHandler = null
    }
    cargando.value = true
    const uid = getUid(customUid)
    if (!uid) {
      cargando.value = false
      return () => {}
    }

    cargarMateriales(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('inventario', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'inventario', filter: `user_id=eq.${uid}` },
          () => cargarMateriales(uid)
        )
        .subscribe()
      if (typeof window !== 'undefined') {
        syncHandler = () => cargarMateriales(uid)
        window.addEventListener('wanter:offline-synced', syncHandler)
      }
    }

    return () => {
      if (realtimeChannel && supabase) {
        supabase.removeChannel(realtimeChannel)
        realtimeChannel = null
      }
      if (syncHandler && typeof window !== 'undefined') {
        window.removeEventListener('wanter:offline-synced', syncHandler)
        syncHandler = null
      }
    }
  }

  const abrirModalCrear = () => {
    materialEditar.value = null
    modalAbierto.value = true
  }

  const abrirModalEditar = (material) => {
    materialEditar.value = { ...material }
    modalAbierto.value = true
  }

  const cerrarModal = () => {
    modalAbierto.value = false
    materialEditar.value = null
  }

  const guardarMaterial = async (datos, customUid = null) => {
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid(customUid)

    const payload = {
      nombre: datos.nombre,
      categoria: datos.categoria || 'General',
      cantidad: Number(datos.cantidad) || 0,
      unidad: datos.unidad || 'unidad',
      costo_unitario: Number(datos.costoUnitario) || 0,
      stock_minimo: Number(datos.stockMinimo) || 0,
      proveedor: datos.proveedor || '',
      notas: datos.notas || ''
    }

    try {
      if (supabase && UUID_REGEX.test(uid)) {
        if (materialEditar.value?.id && !String(materialEditar.value.id).startsWith('local_')) {
          const targetId = materialEditar.value.id
          const optimistic = mapRowToMaterial({ id: targetId, ...payload })
          const idx = materiales.value.findIndex(m => m.id === targetId)
          if (idx !== -1) materiales.value[idx] = optimistic

          await mutateOfflineAware({
            uid,
            collection: 'inventario',
            op: 'update',
            recordId: targetId,
            payload: { ...payload, updated_at: new Date().toISOString() },
            localRow: optimistic,
            getSnapshot: () => materiales.value,
            onlineFn: async () => {
              const { data, error } = await supabase
                .from('inventario')
                .update({ ...payload, updated_at: new Date().toISOString() })
                .eq('id', targetId)
                .eq('user_id', uid)
                .select()
                .single()
              if (error) throw error
              const mIdx = materiales.value.findIndex(m => m.id === targetId)
              if (mIdx !== -1 && data) materiales.value[mIdx] = mapRowToMaterial(data)
              return data
            }
          })
        } else {
          const newId = generateOfflineUuid()
          const optimistic = mapRowToMaterial({ id: newId, ...payload })
          materiales.value.unshift(optimistic)

          await mutateOfflineAware({
            uid,
            collection: 'inventario',
            op: 'insert',
            recordId: newId,
            payload,
            localRow: optimistic,
            getSnapshot: () => materiales.value,
            onlineFn: async () => {
              const { data, error } = await supabase
                .from('inventario')
                .insert({ id: newId, user_id: uid, ...payload })
                .select()
                .single()
              if (error) throw error
              const mIdx = materiales.value.findIndex(m => m.id === newId)
              if (mIdx !== -1 && data) materiales.value[mIdx] = mapRowToMaterial(data)
              return data
            }
          })
        }
      } else {
        const localItem = mapRowToMaterial({
          id: materialEditar.value?.id || `local_${Date.now()}`,
          ...payload
        })
        if (materialEditar.value?.id) {
          const idx = materiales.value.findIndex(m => m.id === materialEditar.value.id)
          if (idx !== -1) materiales.value[idx] = localItem
        } else {
          materiales.value.unshift(localItem)
        }
      }
      cerrarModal()
    } catch (error) {
      errorGuardado.value = error.message || 'Error al guardar el material'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const eliminarMaterial = async (id, customUid = null) => {
    if (!confirm('¿Estás seguro de eliminar este material del inventario?')) return
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid(customUid)

    try {
      materiales.value = materiales.value.filter(m => m.id !== id)
      if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
        await mutateOfflineAware({
          uid,
          collection: 'inventario',
          op: 'delete',
          recordId: id,
          getSnapshot: () => materiales.value,
          onlineFn: async () => {
            const { error } = await supabase.from('inventario').delete().eq('id', id).eq('user_id', uid)
            if (error) throw error
          }
        })
      }
    } catch (error) {
      errorGuardado.value = error.message || 'Error al eliminar el material'
      throw error
    } finally {
      cargando.value = false
    }
  }

  return {
    materiales,
    cargando,
    errorGuardado,
    modalAbierto,
    materialEditar,
    obtenerMateriales,
    abrirModalCrear,
    abrirModalEditar,
    cerrarModal,
    guardarMaterial,
    eliminarMaterial
  }
}
