import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { useNotificaciones } from './useNotificaciones'
import { generateOfflineUuid } from '../utils/offlineSync'
import { loadCollectionOfflineAware, mutateOfflineAware } from '../utils/offlineCollection'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function calcularRecordatorioAt(fecha, hora, minutosAntes) {
  if (!fecha || minutosAntes === null || minutosAntes === undefined || minutosAntes === '') {
    return null
  }
  const horaSegura = hora && /^\d{2}:\d{2}$/.test(hora) ? hora : '09:00'
  const baseDate = new Date(`${fecha}T${horaSegura}:00`)
  if (Number.isNaN(baseDate.getTime())) return null
  const ms = baseDate.getTime() - Number(minutosAntes) * 60 * 1000
  return new Date(ms).toISOString()
}

export function expandirTareasEnRango(tareasList, startIso, endIso) {
  const map = {}
  const addToDate = (iso, item) => {
    if (!map[iso]) map[iso] = []
    map[iso].push(item)
  }

  const startMs = new Date(`${startIso}T00:00:00`).getTime()
  const endMs = new Date(`${endIso}T00:00:00`).getTime()
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return map

  for (const t of tareasList || []) {
    if (!t.fecha) continue
    const rec = t.recurrencia || 'ninguna'
    const baseDate = new Date(`${t.fecha}T00:00:00`)
    if (Number.isNaN(baseDate.getTime())) continue

    if (rec === 'ninguna') {
      if (baseDate.getTime() >= startMs && baseDate.getTime() <= endMs) {
        addToDate(t.fecha, t)
      }
      continue
    }

    const finMs = t.recurrenciaFin
      ? Math.min(endMs, new Date(`${t.recurrenciaFin}T00:00:00`).getTime())
      : endMs

    const cursor = new Date(baseDate)
    let safety = 0
    while (cursor.getTime() <= finMs && safety < 400) {
      safety += 1
      if (cursor.getTime() >= startMs) {
        const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
        addToDate(iso, {
          ...t,
          fechaOcurrencia: iso,
          esOcurrenciaVirtual: iso !== t.fecha
        })
      }
      if (rec === 'diaria') {
        cursor.setDate(cursor.getDate() + 1)
      } else if (rec === 'semanal') {
        cursor.setDate(cursor.getDate() + 7)
      } else if (rec === 'mensual') {
        cursor.setMonth(cursor.getMonth() + 1)
      } else {
        break
      }
    }
  }

  return map
}

const mapRowToTarea = (row = {}) => ({
  id: row.id,
  titulo: row.titulo || '',
  descripcion: row.descripcion || '',
  fecha: row.fecha || '',
  hora: row.hora || '',
  estado: row.estado || 'pendiente',
  prioridad: row.prioridad || 'media',
  etiqueta: row.etiqueta || 'general',
  recurrencia: row.recurrencia || 'ninguna',
  recurrenciaFin: row.recurrencia_fin ?? row.recurrenciaFin ?? '',
  checklists: Array.isArray(row.checklists) ? row.checklists : [],
  recordatorioMinutos:
    row.recordatorio_minutos === null || row.recordatorio_minutos === undefined
      ? null
      : Number(row.recordatorio_minutos),
  recordatorioAt: row.recordatorio_at || null,
  notificado: Boolean(row.notificado),
  createdAt: row.created_at || ''
})

export function useAgenda() {
  const tareas = ref([])
  const cargando = ref(false)
  const {
    programarRecordatorioAgenda,
    cancelarRecordatorioAgenda,
    crearNotificacion
  } = useNotificaciones()
  let realtimeChannel = null

  const getUid = () => resolverUid()

  const cargarTareas = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && tareas.value.length === 0) {
        const hoy = new Date().toISOString().slice(0, 10)
        const manana = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
        tareas.value = [
          {
            id: 'demo_ag_1',
            titulo: 'Comprar perlas y broches dorados',
            descripcion: 'Revisar cotización en proveedor centro antes del mediodía.',
            fecha: hoy,
            hora: '10:00',
            estado: 'pendiente',
            prioridad: 'alta',
            etiqueta: 'compra',
            recurrencia: 'semanal',
            recurrenciaFin: '',
            checklists: [
              {
                id: 'chk_1',
                titulo: 'Materiales prioritarios',
                items: [
                  { id: 'i_1', texto: 'Perlas 6mm', hecho: true },
                  { id: 'i_2', texto: 'Broches acero dorado', hecho: false }
                ]
              }
            ],
            recordatorioMinutos: 15,
            recordatorioAt: calcularRecordatorioAt(hoy, '10:00', 15),
            notificado: false,
            createdAt: new Date().toISOString()
          },
          {
            id: 'demo_ag_2',
            titulo: 'Publicar tarjeta en Instagram',
            descripcion: 'Crear pieza en Taller y enlazar el catálogo público.',
            fecha: manana,
            hora: '17:00',
            estado: 'en_curso',
            prioridad: 'media',
            etiqueta: 'contenido',
            recurrencia: 'ninguna',
            recurrenciaFin: '',
            checklists: [],
            recordatorioMinutos: 60,
            recordatorioAt: calcularRecordatorioAt(manana, '17:00', 60),
            notificado: false,
            createdAt: new Date().toISOString()
          }
        ]
      }
      cargando.value = false
      return
    }

    await loadCollectionOfflineAware({
      uid,
      collection: 'tareas_agenda',
      fetchFn: async () => {
        const { data, error } = await supabase
          .from('tareas_agenda')
          .select('*')
          .eq('user_id', uid)
          .order('fecha', { ascending: true, nullsFirst: false })
          .order('created_at', { ascending: false })
        if (error) throw error
        return (data || []).map(mapRowToTarea)
      },
      applyRows: (rows) => {
        tareas.value = rows.map(mapRowToTarea)
      }
    })
    cargando.value = false
  }

  let syncHandler = null

  const iniciarEscuchaAgenda = () => {
    detenerEscucha()
    const uid = getUid()
    if (!uid) return

    cargando.value = true
    cargarTareas(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('tareas_agenda', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tareas_agenda', filter: `user_id=eq.${uid}` },
          () => cargarTareas(uid)
        )
        .subscribe()
      if (typeof window !== 'undefined') {
        syncHandler = () => cargarTareas(uid)
        window.addEventListener('wanter:offline-synced', syncHandler)
      }
    }
  }

  const detenerEscucha = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
    if (syncHandler && typeof window !== 'undefined') {
      window.removeEventListener('wanter:offline-synced', syncHandler)
      syncHandler = null
    }
  }

  const agregarTarea = async (payload) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')
    const titulo = String(payload?.titulo || '').trim().slice(0, 160)
    if (!titulo) throw new Error('El título de la tarea es obligatorio')

    const fecha = payload?.fecha || ''
    const hora = fecha ? (payload?.hora || '') : ''
    const recordatorioMinutos =
      fecha && payload?.recordatorioMinutos !== null && payload?.recordatorioMinutos !== undefined && payload?.recordatorioMinutos !== ''
        ? Number(payload.recordatorioMinutos)
        : null
    const recordatorioAt = calcularRecordatorioAt(fecha, hora, recordatorioMinutos)

    const nueva = {
      titulo,
      descripcion: String(payload?.descripcion || '').trim(),
      fecha: fecha || null,
      hora,
      estado: payload?.estado || 'pendiente',
      prioridad: payload?.prioridad || 'media',
      etiqueta: payload?.etiqueta || 'general',
      recurrencia: fecha ? (payload?.recurrencia || 'ninguna') : 'ninguna',
      recurrencia_fin: fecha && payload?.recurrenciaFin ? payload.recurrenciaFin : null,
      checklists: Array.isArray(payload?.checklists) ? payload.checklists : [],
      recordatorio_minutos: recordatorioMinutos,
      recordatorio_at: recordatorioAt
    }

    if (!supabase || !UUID_REGEX.test(uid)) {
      const localItem = mapRowToTarea({
        id: `demo_ag_${Date.now()}`,
        ...nueva,
        created_at: new Date().toISOString()
      })
      tareas.value.unshift(localItem)
      await programarRecordatorioAgenda(localItem)
      return localItem
    }

    const newId = generateOfflineUuid()
    const optimistic = mapRowToTarea({
      id: newId,
      ...nueva,
      created_at: new Date().toISOString()
    })
    tareas.value.unshift(optimistic)

    await mutateOfflineAware({
      uid,
      collection: 'tareas_agenda',
      op: 'insert',
      recordId: newId,
      payload: nueva,
      localRow: optimistic,
      getSnapshot: () => tareas.value,
      onlineFn: async () => {
        const { data, error } = await supabase
          .from('tareas_agenda')
          .insert({ id: newId, user_id: uid, ...nueva })
          .select()
          .single()
        if (error) throw error
        const mapped = mapRowToTarea(data)
        const idx = tareas.value.findIndex(t => t.id === newId)
        if (idx !== -1) tareas.value[idx] = mapped
        return mapped
      }
    })

    const saved = tareas.value.find(t => t.id === newId) || optimistic
    await programarRecordatorioAgenda(saved)

    if (saved.recordatorioAt) {
      crearNotificacion({
        tipo: 'recordatorio',
        titulo: `Recordatorio agendado: ${saved.titulo}`,
        mensaje: `Fecha: ${saved.fecha}${saved.hora ? ` · ${saved.hora}` : ''}`,
        enlace: '/dashboard/agenda',
        metadata: { tarea_id: saved.id }
      }).catch(() => {})
    }

    return saved
  }

  const actualizarTarea = async (id, cambios = {}) => {
    const uid = getUid()
    if (!uid || !id) return null

    const actual = tareas.value.find(t => t.id === id)
    if (!actual) return null

    const fecha = cambios.fecha !== undefined ? cambios.fecha : actual.fecha
    const hora = fecha ? (cambios.hora !== undefined ? cambios.hora : actual.hora) : ''
    const recordatorioMinutos =
      !fecha
        ? null
        : cambios.recordatorioMinutos !== undefined
          ? (cambios.recordatorioMinutos === '' || cambios.recordatorioMinutos === null ? null : Number(cambios.recordatorioMinutos))
          : actual.recordatorioMinutos
    const recordatorioAt = calcularRecordatorioAt(fecha, hora, recordatorioMinutos)

    const patchDb = {
      ...(cambios.titulo !== undefined ? { titulo: String(cambios.titulo).trim() } : {}),
      ...(cambios.descripcion !== undefined ? { descripcion: String(cambios.descripcion).trim() } : {}),
      fecha: fecha || null,
      hora,
      ...(cambios.estado !== undefined ? { estado: cambios.estado } : {}),
      ...(cambios.prioridad !== undefined ? { prioridad: cambios.prioridad } : {}),
      ...(cambios.etiqueta !== undefined ? { etiqueta: cambios.etiqueta } : {}),
      recurrencia: !fecha ? 'ninguna' : (cambios.recurrencia !== undefined ? cambios.recurrencia : actual.recurrencia),
      recurrencia_fin: !fecha ? null : ((cambios.recurrenciaFin !== undefined ? cambios.recurrenciaFin : actual.recurrenciaFin) || null),
      ...(cambios.checklists !== undefined ? { checklists: cambios.checklists } : {}),
      recordatorio_minutos: recordatorioMinutos,
      recordatorio_at: recordatorioAt
    }

    if (!supabase || !UUID_REGEX.test(uid) || String(id).startsWith('demo_')) {
      const idx = tareas.value.findIndex(t => t.id === id)
      const actualizado = mapRowToTarea({ ...actual, ...patchDb, id })
      if (idx !== -1) tareas.value[idx] = actualizado
      if (actualizado.recordatorioAt && actualizado.estado !== 'completada') {
        await programarRecordatorioAgenda(actualizado)
      } else {
        await cancelarRecordatorioAgenda(id)
      }
      return actualizado
    }

    const idx = tareas.value.findIndex(t => t.id === id)
    const optimistic = mapRowToTarea({ ...actual, ...patchDb, id })
    if (idx !== -1) tareas.value[idx] = optimistic

    await mutateOfflineAware({
      uid,
      collection: 'tareas_agenda',
      op: 'update',
      recordId: id,
      payload: patchDb,
      localRow: optimistic,
      getSnapshot: () => tareas.value,
      onlineFn: async () => {
        const { data, error } = await supabase
          .from('tareas_agenda')
          .update(patchDb)
          .eq('id', id)
          .select()
          .single()
        if (error) throw error
        const mapped = mapRowToTarea(data)
        const tIdx = tareas.value.findIndex(t => t.id === id)
        if (tIdx !== -1) tareas.value[tIdx] = mapped
        return mapped
      }
    })

    const saved = tareas.value.find(t => t.id === id) || optimistic
    if (saved.recordatorioAt && saved.estado !== 'completada') {
      await programarRecordatorioAgenda(saved)
    } else {
      await cancelarRecordatorioAgenda(id)
    }
    return saved
  }

  const cambiarEstadoTarea = async (id, estado) => {
    return actualizarTarea(id, { estado })
  }

  const toggleChecklistItem = async (tareaId, checklistId, itemId) => {
    const tarea = tareas.value.find(t => t.id === tareaId)
    if (!tarea) return
    const nextChecklists = (tarea.checklists || []).map(chk => {
      if (chk.id !== checklistId) return chk
      return {
        ...chk,
        items: (chk.items || []).map(it => (it.id === itemId ? { ...it, hecho: !it.hecho } : it))
      }
    })
    return actualizarTarea(tareaId, { checklists: nextChecklists })
  }

  const quitarFechaTarea = async (id) => {
    return actualizarTarea(id, {
      fecha: '',
      hora: '',
      recurrencia: 'ninguna',
      recurrenciaFin: '',
      recordatorioMinutos: null
    })
  }

  const eliminarTarea = async (id) => {
    const uid = getUid()
    if (!uid || !id) return

    await cancelarRecordatorioAgenda(id)
    tareas.value = tareas.value.filter(t => t.id !== id)

    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('demo_')) {
      await mutateOfflineAware({
        uid,
        collection: 'tareas_agenda',
        op: 'delete',
        recordId: id,
        getSnapshot: () => tareas.value,
        onlineFn: async () => {
          const { error } = await supabase.from('tareas_agenda').delete().eq('id', id)
          if (error) throw error
        }
      })
    }
  }

  const tareasPorFecha = computed(() => {
    const map = {}
    for (const tarea of tareas.value) {
      if (!tarea.fecha) continue
      if (!map[tarea.fecha]) map[tarea.fecha] = []
      map[tarea.fecha].push(tarea)
    }
    return map
  })

  const stats = computed(() => ({
    total: tareas.value.length,
    pendientes: tareas.value.filter(t => t.estado === 'pendiente').length,
    enCurso: tareas.value.filter(t => t.estado === 'en_curso').length,
    completadas: tareas.value.filter(t => t.estado === 'completada').length,
    conRecordatorio: tareas.value.filter(t => Boolean(t.recordatorioAt) && t.estado !== 'completada').length
  }))

  return {
    tareas,
    cargando,
    tareasPorFecha,
    stats,
    iniciarEscuchaAgenda,
    detenerEscucha,
    agregarTarea,
    actualizarTarea,
    cambiarEstadoTarea,
    toggleChecklistItem,
    quitarFechaTarea,
    eliminarTarea
  }
}
