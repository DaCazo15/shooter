import { ref, computed } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { useNotificaciones } from './useNotificaciones'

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

const mapRowToTarea = (row = {}) => ({
  id: row.id,
  titulo: row.titulo || '',
  descripcion: row.descripcion || '',
  fecha: row.fecha || '',
  hora: row.hora || '',
  estado: row.estado || 'pendiente',
  prioridad: row.prioridad || 'media',
  etiqueta: row.etiqueta || 'general',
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
            hora: '10:30',
            estado: 'pendiente',
            prioridad: 'alta',
            etiqueta: 'compra',
            recordatorioMinutos: 15,
            recordatorioAt: calcularRecordatorioAt(hoy, '10:30', 15),
            notificado: false,
            createdAt: new Date().toISOString()
          },
          {
            id: 'demo_ag_2',
            titulo: 'Publicar tarjeta de nueva colección en Instagram',
            descripcion: 'Crear pieza en Taller y enlazar el catálogo público.',
            fecha: manana,
            hora: '17:00',
            estado: 'en_curso',
            prioridad: 'media',
            etiqueta: 'contenido',
            recordatorioMinutos: 60,
            recordatorioAt: calcularRecordatorioAt(manana, '17:00', 60),
            notificado: false,
            createdAt: new Date().toISOString()
          },
          {
            id: 'demo_ag_3',
            titulo: 'Actualizar precios de envío en calculadora',
            descripcion: '',
            fecha: '',
            hora: '',
            estado: 'pendiente',
            prioridad: 'baja',
            etiqueta: 'general',
            recordatorioMinutos: null,
            recordatorioAt: null,
            notificado: false,
            createdAt: new Date().toISOString()
          }
        ]
      }
      cargando.value = false
      return
    }

    const { data, error } = await supabase
      .from('tareas_agenda')
      .select('*')
      .eq('user_id', uid)
      .order('fecha', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('Error cargando agenda:', error.message)
    } else {
      tareas.value = (data || []).map(mapRowToTarea)
    }
    cargando.value = false
  }

  const iniciarEscuchaAgenda = () => {
    detenerEscucha()
    const uid = getUid()
    if (!uid) return

    cargando.value = true
    cargarTareas(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(`tareas_agenda_${uid}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tareas_agenda', filter: `user_id=eq.${uid}` },
          () => cargarTareas(uid)
        )
        .subscribe()
    }
  }

  const detenerEscucha = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
  }

  const agregarTarea = async (payload) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')
    const titulo = String(payload?.titulo || '').trim()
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

    const { data, error } = await supabase
      .from('tareas_agenda')
      .insert({ user_id: uid, ...nueva })
      .select()
      .single()

    if (error) throw error
    const mapped = mapRowToTarea(data)
    if (!tareas.value.some(t => t.id === mapped.id)) {
      tareas.value.unshift(mapped)
    }

    await programarRecordatorioAgenda(mapped)

    if (mapped.recordatorioAt) {
      crearNotificacion({
        tipo: 'recordatorio',
        titulo: `Recordatorio agendado: ${mapped.titulo}`,
        mensaje: `Fecha: ${mapped.fecha}${mapped.hora ? ` · ${mapped.hora}` : ''}`,
        enlace: '/dashboard/agenda',
        metadata: { tarea_id: mapped.id }
      }).catch(() => {})
    }

    return mapped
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

    const { data, error } = await supabase
      .from('tareas_agenda')
      .update(patchDb)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    const mapped = mapRowToTarea(data)
    const idx = tareas.value.findIndex(t => t.id === id)
    if (idx !== -1) tareas.value[idx] = mapped

    if (mapped.recordatorioAt && mapped.estado !== 'completada') {
      await programarRecordatorioAgenda(mapped)
    } else {
      await cancelarRecordatorioAgenda(id)
    }
    return mapped
  }

  const cambiarEstadoTarea = async (id, estado) => {
    return actualizarTarea(id, { estado })
  }

  const quitarFechaTarea = async (id) => {
    return actualizarTarea(id, { fecha: '', hora: '', recordatorioMinutos: null })
  }

  const eliminarTarea = async (id) => {
    const uid = getUid()
    if (!uid || !id) return

    await cancelarRecordatorioAgenda(id)
    tareas.value = tareas.value.filter(t => t.id !== id)

    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('demo_')) {
      const { error } = await supabase.from('tareas_agenda').delete().eq('id', id)
      if (error) throw error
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
    quitarFechaTarea,
    eliminarTarea
  }
}
