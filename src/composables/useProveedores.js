import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function useProveedores(initialUid = null) {
  const proveedores = ref([])
  const cargando = ref(false)
  const errorGuardado = ref(null)
  const modalAbierto = ref(false)
  const proveedorEditar = ref(null)
  let realtimeChannel = null

  const getUid = (customUid = null) => resolverUid(customUid, initialUid)

  const cargarProveedores = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      cargando.value = false
      return
    }
    await loadCollectionOfflineAware({
      uid,
      collection: 'proveedores',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('proveedores')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
        if (error) throw error
        return data || []
      },
      applyRows: (rows) => {
        proveedores.value = rows
      }
    })
    cargando.value = false
  }

  let syncHandler = null

  const obtenerProveedores = (customUid = null) => {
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

    cargarProveedores(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('proveedores', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'proveedores', filter: `user_id=eq.${uid}` },
          () => cargarProveedores(uid)
        )
        .subscribe()
      if (typeof window !== 'undefined') {
        syncHandler = () => cargarProveedores(uid)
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
    proveedorEditar.value = null
    modalAbierto.value = true
  }

  const abrirModalEditar = (proveedor) => {
    proveedorEditar.value = { ...proveedor }
    modalAbierto.value = true
  }

  const cerrarModal = () => {
    modalAbierto.value = false
    proveedorEditar.value = null
  }

  const guardarProveedor = async (datos, customUid = null) => {
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid(customUid)

    const payload = {
      nombre: datos.nombre,
      apellido: datos.apellido || '',
      telefono: datos.telefono || '',
      correo: datos.correo || '',
      mercancia: datos.mercancia || ''
    }

    try {
      if (supabase && UUID_REGEX.test(uid)) {
        if (proveedorEditar.value?.id && !String(proveedorEditar.value.id).startsWith('local_')) {
          const targetId = proveedorEditar.value.id
          const optimistic = { ...proveedorEditar.value, ...payload }
          const idx = proveedores.value.findIndex(p => p.id === targetId)
          if (idx !== -1) proveedores.value[idx] = optimistic

          await mutateOfflineAware({
            uid,
            collection: 'proveedores',
            op: 'update',
            recordId: targetId,
            payload,
            localRow: optimistic,
            getSnapshot: () => proveedores.value,
            onlineFn: async () => {
              const { data, error } = await supabase
                .from('proveedores')
                .update(payload)
                .eq('id', targetId)
                .eq('user_id', uid)
                .select()
                .single()
              if (error) throw error
              const pIdx = proveedores.value.findIndex(p => p.id === targetId)
              if (pIdx !== -1 && data) proveedores.value[pIdx] = data
              return data
            }
          })
        } else {
          const newId = generateOfflineUuid()
          const optimistic = { id: newId, ...payload }
          proveedores.value.unshift(optimistic)

          await mutateOfflineAware({
            uid,
            collection: 'proveedores',
            op: 'insert',
            recordId: newId,
            payload,
            localRow: optimistic,
            getSnapshot: () => proveedores.value,
            onlineFn: async () => {
              const { data, error } = await supabase
                .from('proveedores')
                .insert({ id: newId, user_id: uid, ...payload })
                .select()
                .single()
              if (error) throw error
              const pIdx = proveedores.value.findIndex(p => p.id === newId)
              if (pIdx !== -1 && data) proveedores.value[pIdx] = data
              return data
            }
          })
        }
      } else {
        if (proveedorEditar.value?.id) {
          const idx = proveedores.value.findIndex(p => p.id === proveedorEditar.value.id)
          if (idx !== -1) proveedores.value[idx] = { ...proveedorEditar.value, ...payload }
        } else {
          proveedores.value.unshift({ id: `local_${Date.now()}`, ...payload })
        }
      }
      cerrarModal()
    } catch (error) {
      errorGuardado.value = error.message || 'Error al guardar proveedor'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const eliminarProveedor = async (id, customUid = null) => {
    if (!confirm('¿Estás seguro de eliminar este proveedor?')) return
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid(customUid)

    try {
      proveedores.value = proveedores.value.filter(p => p.id !== id)
      if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
        await mutateOfflineAware({
          uid,
          collection: 'proveedores',
          op: 'delete',
          recordId: id,
          getSnapshot: () => proveedores.value,
          onlineFn: async () => {
            const { error } = await supabase.from('proveedores').delete().eq('id', id).eq('user_id', uid)
            if (error) throw error
          }
        })
      }
    } catch (error) {
      errorGuardado.value = error.message || 'Error al eliminar proveedor'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const generarLinkWhatsApp = (telefono, nombre) => {
    const numeroLimpio = (telefono || '').replace(/\D/g, '')
    const mensaje = encodeURIComponent(`Hola ${nombre || ''}, me contacto desde Wanter.`)
    return `https://wa.me/${numeroLimpio}?text=${mensaje}`
  }

  return {
    proveedores,
    cargando,
    errorGuardado,
    modalAbierto,
    proveedorEditar,
    obtenerProveedores,
    abrirModalCrear,
    abrirModalEditar,
    cerrarModal,
    guardarProveedor,
    eliminarProveedor,
    generarLinkWhatsApp
  }
}
