import { ref, onMounted, onUnmounted } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const mapRowToCliente = (row) => ({
  id: row.id,
  nombre: row.nombre,
  apellido: row.apellido || '',
  telefono: row.telefono || '',
  correo: row.correo || '',
  direccion: row.direccion || '',
  cantidadPedidos: Number(row.cantidad_pedidos ?? row.cantidadPedidos) || 0
})

export function useClientes(initialUid = null) {
  const clientes = ref([])
  const cargando = ref(false)
  const errorGuardado = ref(null)
  const clienteSeleccionado = ref(null)
  const esModalAbierta = ref(false)
  let realtimeChannel = null

  const getUid = (customUid = null) => resolverUid(customUid, initialUid)

  const cargarClientes = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      cargando.value = false
      return
    }
    await loadCollectionOfflineAware({
      uid,
      collection: 'clientes',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('clientes')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
        if (error) throw error
        return (data || []).map(mapRowToCliente)
      },
      applyRows: (rows) => {
        clientes.value = rows.map(mapRowToCliente)
      }
    })
    cargando.value = false
  }

  let syncHandler = null

  const obtenerClientes = (customUid = null) => {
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

    cargarClientes(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('clientes', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'clientes', filter: `user_id=eq.${uid}` },
          () => cargarClientes(uid)
        )
        .subscribe()
      if (typeof window !== 'undefined') {
        syncHandler = () => cargarClientes(uid)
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

  const guardarCliente = async (datos, customUid = null) => {
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid(customUid)

    const payload = {
      nombre: datos.nombre,
      apellido: datos.apellido || '',
      telefono: datos.telefono || '',
      correo: datos.correo || '',
      direccion: datos.direccion || '',
      cantidad_pedidos: Number(datos.cantidadPedidos) || 0
    }

    try {
      if (supabase && UUID_REGEX.test(uid)) {
        if (clienteSeleccionado.value?.id && !String(clienteSeleccionado.value.id).startsWith('local_')) {
          const targetId = clienteSeleccionado.value.id
          const optimistic = mapRowToCliente({ id: targetId, ...payload })
          const idx = clientes.value.findIndex(c => c.id === targetId)
          if (idx !== -1) clientes.value[idx] = optimistic

          await mutateOfflineAware({
            uid,
            collection: 'clientes',
            op: 'update',
            recordId: targetId,
            payload,
            localRow: optimistic,
            getSnapshot: () => clientes.value,
            onlineFn: async () => {
              const { data, error } = await supabase
                .from('clientes')
                .update(payload)
                .eq('id', targetId)
                .eq('user_id', uid)
                .select()
                .single()
              if (error) throw error
              const cIdx = clientes.value.findIndex(c => c.id === targetId)
              if (cIdx !== -1 && data) clientes.value[cIdx] = mapRowToCliente(data)
              return data
            }
          })
        } else {
          const newId = generateOfflineUuid()
          const optimistic = mapRowToCliente({ id: newId, ...payload })
          clientes.value.unshift(optimistic)

          await mutateOfflineAware({
            uid,
            collection: 'clientes',
            op: 'insert',
            recordId: newId,
            payload,
            localRow: optimistic,
            getSnapshot: () => clientes.value,
            onlineFn: async () => {
              const { data, error } = await supabase
                .from('clientes')
                .insert({ id: newId, user_id: uid, ...payload })
                .select()
                .single()
              if (error) throw error
              const cIdx = clientes.value.findIndex(c => c.id === newId)
              if (cIdx !== -1 && data) clientes.value[cIdx] = mapRowToCliente(data)
              return data
            }
          })
        }
      } else {
        const localItem = mapRowToCliente({
          id: clienteSeleccionado.value?.id || `local_${Date.now()}`,
          ...payload
        })
        if (clienteSeleccionado.value?.id) {
          const idx = clientes.value.findIndex(c => c.id === clienteSeleccionado.value.id)
          if (idx !== -1) clientes.value[idx] = localItem
        } else {
          clientes.value.unshift(localItem)
        }
      }
      cerrarModal()
    } catch (error) {
      errorGuardado.value = error.message || 'Error al guardar cliente'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const eliminarCliente = async (id, customUid = null) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este cliente?')) return
    errorGuardado.value = null
    cargando.value = true
    const uid = getUid(customUid)

    try {
      clientes.value = clientes.value.filter(c => c.id !== id)
      if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('local_')) {
        await mutateOfflineAware({
          uid,
          collection: 'clientes',
          op: 'delete',
          recordId: id,
          getSnapshot: () => clientes.value,
          onlineFn: async () => {
            const { error } = await supabase.from('clientes').delete().eq('id', id).eq('user_id', uid)
            if (error) throw error
          }
        })
      }
    } catch (error) {
      errorGuardado.value = error.message || 'Error al eliminar cliente'
      throw error
    } finally {
      cargando.value = false
    }
  }

  const abrirWhatsApp = (telefono, mensaje = '') => {
    if (!telefono) return
    const numeroLimpio = String(telefono).replace(/\D/g, '')
    if (!numeroLimpio) return
    const query = mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''
    window.open(`https://wa.me/${numeroLimpio}${query}`, '_blank', 'noopener,noreferrer')
  }

  const abrirModalCrear = () => {
    clienteSeleccionado.value = null
    esModalAbierta.value = true
  }

  const abrirModalEditar = (cliente) => {
    clienteSeleccionado.value = cliente
    esModalAbierta.value = true
  }

  const cerrarModal = () => {
    clienteSeleccionado.value = null
    esModalAbierta.value = false
  }

  onMounted(() => {
    obtenerClientes()
  })

  onUnmounted(() => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
    if (syncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', syncHandler)
      syncHandler = null
    }
  })

  return {
    clientes,
    cargando,
    errorGuardado,
    esModalAbierta,
    clienteSeleccionado,
    abrirModalCrear,
    abrirModalEditar,
    cerrarModal,
    guardarCliente,
    eliminarCliente,
    abrirWhatsApp,
    obtenerClientes
  }
}
