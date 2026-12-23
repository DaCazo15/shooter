import { ref, computed } from 'vue'
import { LocalNotifications } from '@capacitor/local-notifications'
import { PushNotifications } from '@capacitor/push-notifications'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { isNativeMobile, getPlatformName } from '../utils/platform'
import { useToast } from './useToast'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ALERTAS_PREF_KEY = 'wanter_alertas_dispositivo'

export function getLocalDateIso(dateObj = new Date()) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const notificaciones = ref([])
const cargando = ref(false)
const pushTokenActual = ref('')
const alertasActivas = ref(false)
let realtimeChannel = null
let activeUid = ''
let pushListenersAttached = false

const leerPreferenciaAlertas = () => {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(ALERTAS_PREF_KEY)
}

const guardarPreferenciaAlertas = (activo) => {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(ALERTAS_PREF_KEY, activo ? 'true' : 'false')
}

export function useNotificaciones() {
  const toast = useToast()

  const noLeidasCount = computed(() =>
    notificaciones.value.filter(n => !n.leida).length
  )

  const guardarTokenPush = async (uid, token) => {
    if (!token || !supabase || !UUID_REGEX.test(uid)) return
    pushTokenActual.value = token
    try {
      await supabase.from('device_tokens').upsert(
        {
          user_id: uid,
          token,
          plataforma: getPlatformName(),
          dispositivo: typeof navigator !== 'undefined' ? (navigator.userAgent || '').slice(0, 120) : '',
          activo: true,
          ultimo_uso_at: new Date().toISOString()
        },
        { onConflict: 'user_id,token' }
      )
    } catch (err) {
      console.warn('No se pudo guardar token FCM:', err.message)
    }
  }

  const adjuntarListenersPush = () => {
    if (pushListenersAttached || !isNativeMobile()) return
    pushListenersAttached = true

    PushNotifications.createChannel?.({
      id: 'wanter_alerts',
      name: 'Alertas Wanter',
      description: 'Alertas de pedidos listos, stock bajo y recordatorios',
      importance: 4,
      visibility: 1
    }).catch(() => {})

    PushNotifications.addListener('registration', async (token) => {
      const uid = activeUid || resolverUid()
      await guardarTokenPush(uid, token?.value)
    })

    PushNotifications.addListener('registrationError', (err) => {
      console.warn('Error registrando push FCM (verifica google-services.json):', err?.error || err)
    })

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      const titulo = notification?.title || 'Wanter'
      const mensaje = notification?.body || ''
      if (mensaje) {
        toast.info(`${titulo}: ${mensaje}`)
      }
      if (activeUid) {
        cargarNotificaciones(activeUid)
      }
    })

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const enlace = action?.notification?.data?.enlace
      if (enlace && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('wanter:navigate', { detail: { enlace } }))
      }
    })
  }

  const verificarPermisoConcedido = async () => {
    try {
      if (isNativeMobile()) {
        const localPerm = await LocalNotifications.checkPermissions()
        let pushGranted = false
        try {
          const pushPerm = await PushNotifications.checkPermissions()
          pushGranted = pushPerm.receive === 'granted'
        } catch {
          pushGranted = false
        }
        return localPerm.display === 'granted' || pushGranted
      }
      return typeof Notification !== 'undefined' && Notification.permission === 'granted'
    } catch {
      return false
    }
  }

  const actualizarEstadoTokenPush = async (activo) => {
    if (!pushTokenActual.value || !supabase || !UUID_REGEX.test(activeUid)) return
    try {
      await supabase
        .from('device_tokens')
        .update({ activo, ultimo_uso_at: new Date().toISOString() })
        .eq('user_id', activeUid)
        .eq('token', pushTokenActual.value)
    } catch (err) {
      console.warn('No se pudo actualizar estado de alertas:', err.message)
    }
  }

  const sincronizarEstadoAlertas = async () => {
    const pref = leerPreferenciaAlertas()
    const granted = await verificarPermisoConcedido()
    alertasActivas.value = granted && pref !== 'false'
    return alertasActivas.value
  }

  const registrarPushSiAutorizado = async () => {
    if (!isNativeMobile()) return false
    if (leerPreferenciaAlertas() === 'false') return false
    try {
      adjuntarListenersPush()
      const perm = await PushNotifications.checkPermissions()
      if (perm.receive === 'granted') {
        await PushNotifications.register()
        return true
      }
      return false
    } catch (err) {
      console.warn('Push FCM no disponible todavía:', err.message)
      return false
    }
  }

  const solicitarPermisoNotificaciones = async () => {
    try {
      if (isNativeMobile()) {
        const localPerm = await LocalNotifications.requestPermissions()
        let pushGranted = false
        try {
          adjuntarListenersPush()
          const pushPerm = await PushNotifications.requestPermissions()
          pushGranted = pushPerm.receive === 'granted'
          if (pushGranted) {
            await PushNotifications.register()
          }
        } catch (err) {
          console.warn('No se pudo activar registro FCM:', err.message)
        }
        const ok = localPerm.display === 'granted' || pushGranted
        if (ok) {
          guardarPreferenciaAlertas(true)
          alertasActivas.value = true
        }
        return ok
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        const res = await Notification.requestPermission()
        const ok = res === 'granted'
        if (ok) {
          guardarPreferenciaAlertas(true)
          alertasActivas.value = true
        }
        return ok
      }
      const ok = typeof Notification !== 'undefined' && Notification.permission === 'granted'
      if (ok) {
        guardarPreferenciaAlertas(true)
        alertasActivas.value = true
      }
      return ok
    } catch (err) {
      console.warn('Error solicitando permisos de notificación:', err.message)
      return false
    }
  }

  const toggleAlertasDispositivo = async () => {
    if (alertasActivas.value) {
      guardarPreferenciaAlertas(false)
      alertasActivas.value = false
      await actualizarEstadoTokenPush(false)
      return { active: false, reason: 'disabled' }
    }

    const granted = await solicitarPermisoNotificaciones()
    if (granted) {
      guardarPreferenciaAlertas(true)
      alertasActivas.value = true
      await actualizarEstadoTokenPush(true)
      return { active: true, reason: 'enabled' }
    }

    alertasActivas.value = false
    return { active: false, reason: 'denied' }
  }

  const dispararNotificacionDispositivo = async ({ titulo, mensaje, idNum }) => {
    if (!alertasActivas.value || leerPreferenciaAlertas() === 'false') return
    try {
      if (isNativeMobile()) {
        const perm = await LocalNotifications.checkPermissions()
        if (perm.display === 'granted') {
          await LocalNotifications.schedule({
            notifications: [
              {
                id: idNum || Math.floor(Date.now() % 2147483647),
                title: titulo,
                body: mensaje,
                schedule: { at: new Date(Date.now() + 300) }
              }
            ]
          })
        }
      } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(titulo, { body: mensaje, icon: '/logo.png' })
      }
    } catch (err) {
      console.warn('No se pudo emitir notificación local:', err.message)
    }
  }

  const hashNumericId = (raw) =>
    Math.abs(
      String(raw || 'wanter')
        .split('')
        .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
    ) % 2147483647 || 1

  const programarRecordatorioEntrega = async (pedido) => {
    if (!pedido?.fechaEntrega || pedido?.estadoTaller === 'entregado') return

    const hoyIso = getLocalDateIso()
    if (pedido.fechaEntrega === hoyIso) {
      await verificarRecordatoriosHoy({ pedidosList: [pedido] })
    }

    if (!alertasActivas.value || leerPreferenciaAlertas() === 'false') return
    try {
      const targetDate = new Date(`${pedido.fechaEntrega}T09:00:00`)
      if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() <= Date.now()) return

      if (isNativeMobile()) {
        const perm = await LocalNotifications.checkPermissions()
        if (perm.display !== 'granted') return
        await LocalNotifications.schedule({
          notifications: [
            {
              id: hashNumericId(`pedido_${pedido.id || pedido.clienteNombre}`),
              title: `Entrega hoy: ${pedido.clienteNombre}`,
              body: pedido.descripcion || 'Tienes un pedido agendado para entrega hoy en Wanter.',
              schedule: { at: targetDate, allowWhileIdle: true }
            }
          ]
        })
      }
    } catch (err) {
      console.warn('No se pudo programar recordatorio de entrega:', err.message)
    }
  }

  const sincronizarRecordatoriosPedidos = async (pedidosList = []) => {
    if (!Array.isArray(pedidosList) || pedidosList.length === 0) return
    if (!isNativeMobile() || !alertasActivas.value || leerPreferenciaAlertas() === 'false') return
    try {
      const perm = await LocalNotifications.checkPermissions()
      if (perm.display !== 'granted') return

      const now = Date.now()
      const pendientes = pedidosList
        .filter(p => p?.fechaEntrega && p?.estadoTaller !== 'entregado')
        .map(p => {
          const targetDate = new Date(`${p.fechaEntrega}T09:00:00`)
          if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() <= now) return null
          return {
            id: hashNumericId(`pedido_${p.id || p.clienteNombre}`),
            title: `Entrega hoy: ${p.clienteNombre || 'Cliente'}`,
            body: p.descripcion || 'Tienes un pedido agendado para entrega hoy en Wanter.',
            schedule: { at: targetDate, allowWhileIdle: true }
          }
        })
        .filter(Boolean)

      if (pendientes.length > 0) {
        await LocalNotifications.schedule({ notifications: pendientes })
      }
    } catch (err) {
      console.warn('No se pudieron sincronizar recordatorios de pedidos:', err.message)
    }
  }

  const programarRecordatorioAgenda = async (tarea) => {
    if (!tarea?.recordatorioAt || !alertasActivas.value || leerPreferenciaAlertas() === 'false') return
    try {
      const targetDate = new Date(tarea.recordatorioAt)
      if (Number.isNaN(targetDate.getTime()) || targetDate.getTime() <= Date.now()) return

      if (isNativeMobile()) {
        const perm = await LocalNotifications.checkPermissions()
        if (perm.display !== 'granted') return
        await LocalNotifications.schedule({
          notifications: [
            {
              id: hashNumericId(`agenda_${tarea.id || tarea.titulo}`),
              title: `Recordatorio: ${tarea.titulo}`,
              body: tarea.descripcion || `Programado para ${tarea.fecha || 'hoy'}${tarea.hora ? ` a las ${tarea.hora}` : ''}.`,
              schedule: { at: targetDate, allowWhileIdle: true }
            }
          ]
        })
      }
    } catch (err) {
      console.warn('No se pudo programar recordatorio de agenda:', err.message)
    }
  }

  const cancelarRecordatorioAgenda = async (tareaId) => {
    if (!tareaId || !isNativeMobile()) return
    try {
      await LocalNotifications.cancel?.({
        notifications: [{ id: hashNumericId(`agenda_${tareaId}`) }]
      })
    } catch (err) {
      console.warn('No se pudo cancelar recordatorio de agenda:', err.message)
    }
  }

  const cargarNotificaciones = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && notificaciones.value.length === 0) {
        notificaciones.value = [
          {
            id: 'demo_notif_1',
            tipo: 'bienvenida',
            titulo: '¡Bienvenido a Wanter!',
            mensaje: 'Aquí recibirás alertas de stock bajo, pedidos listos y recordatorios de entrega.',
            leida: false,
            enlace: '/dashboard/pedidos',
            created_at: new Date().toISOString()
          }
        ]
      }
      return
    }

    cargando.value = true
    try {
      const { data, error } = await supabase
        .from('notificaciones')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(40)

      if (error) throw error
      notificaciones.value = data || []
    } catch (err) {
      console.warn('Error cargando notificaciones:', err.message)
    } finally {
      cargando.value = false
    }
  }

  const iniciarEscuchaNotificaciones = async (customUid = null) => {
    const uid = resolverUid(customUid)
    if (!uid) return
    if (activeUid === uid && realtimeChannel) return

    detenerEscucha()
    activeUid = uid
    await cargarNotificaciones(uid)
    await sincronizarEstadoAlertas()
    registrarPushSiAutorizado()

    if (!supabase || !UUID_REGEX.test(uid)) return

    realtimeChannel = supabase
      .channel(uniqueChannelName('notificaciones', uid))
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificaciones',
          filter: `user_id=eq.${uid}`
        },
        (payload) => {
          const nueva = payload.new
          if (!nueva || notificaciones.value.some(n => n.id === nueva.id)) return
          notificaciones.value.unshift(nueva)
          toast.info(`${nueva.titulo}: ${nueva.mensaje}`)
          dispararNotificacionDispositivo({
            titulo: nueva.titulo,
            mensaje: nueva.mensaje
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notificaciones',
          filter: `user_id=eq.${uid}`
        },
        (payload) => {
          const idx = notificaciones.value.findIndex(n => n.id === payload.new?.id)
          if (idx !== -1) notificaciones.value[idx] = payload.new
        }
      )
      .subscribe()

    verificarRecordatoriosHoy()
  }

  const verificarRecordatoriosHoy = async ({ pedidosList = [] } = {}) => {
    const uid = activeUid || resolverUid()
    if (!uid) return 0
    const hoyIso = getLocalDateIso()

    if (supabase && UUID_REGEX.test(uid)) {
      try {
        const { data: count, error } = await supabase.rpc('verificar_recordatorios_hoy', {
          p_fecha_local: hoyIso
        })
        if (!error && Number(count) > 0) {
          await cargarNotificaciones(uid)
        }
        return Number(count) || 0
      } catch (err) {
        console.warn('No se pudo verificar recordatorios del día:', err?.message || err)
        return 0
      }
    }

    let generadas = 0
    for (const pedido of pedidosList || []) {
      if (!pedido?.fechaEntrega || pedido.fechaEntrega !== hoyIso || pedido.estadoTaller === 'entregado') {
        continue
      }
      const pedidoId = String(pedido.id || pedido.clienteNombre || '')
      const dedupeKey = `wanter_entrega_notificada_${hoyIso}_${pedidoId}`
      const yaEnLista = notificaciones.value.some(
        n => n.tipo === 'entrega_hoy' && String(n.metadata?.pedido_id || '') === pedidoId && n.metadata?.fecha_entrega === hoyIso
      )
      const yaGuardada = typeof localStorage !== 'undefined' && localStorage.getItem(dedupeKey) === '1'
      if (yaEnLista || yaGuardada) continue

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(dedupeKey, '1')
      }

      const titulo = `Entrega hoy: ${pedido.clienteNombre || 'Cliente'}`
      const mensaje = pedido.descripcion || 'Tienes un pedido pendiente por entregar hoy.'
      await crearNotificacion({
        tipo: 'entrega_hoy',
        titulo,
        mensaje,
        enlace: '/dashboard/pedidos',
        metadata: { pedido_id: pedidoId, fecha_entrega: hoyIso }
      })
      toast.info(`${titulo}: ${mensaje}`)
      await dispararNotificacionDispositivo({
        titulo,
        mensaje,
        idNum: hashNumericId(`entrega_hoy_${hoyIso}_${pedidoId}`)
      })
      generadas += 1
    }
    return generadas
  }

  const detenerEscucha = () => {
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel)
      realtimeChannel = null
    }
    activeUid = ''
  }

  const marcarComoLeida = async (id) => {
    const item = notificaciones.value.find(n => n.id === id)
    if (!item || item.leida) return
    item.leida = true

    if (supabase && !String(id).startsWith('demo_') && UUID_REGEX.test(activeUid)) {
      await supabase.from('notificaciones').update({ leida: true }).eq('id', id)
    }
  }

  const marcarTodasLeidas = async () => {
    notificaciones.value = notificaciones.value.map(n => ({ ...n, leida: true }))
    if (supabase && UUID_REGEX.test(activeUid)) {
      await supabase
        .from('notificaciones')
        .update({ leida: true })
        .eq('user_id', activeUid)
        .eq('leida', false)
    }
  }

  const eliminarNotificacion = async (id) => {
    notificaciones.value = notificaciones.value.filter(n => n.id !== id)
    if (supabase && !String(id).startsWith('demo_') && UUID_REGEX.test(activeUid)) {
      await supabase.from('notificaciones').delete().eq('id', id)
    }
  }

  const crearNotificacion = async ({ tipo = 'sistema', titulo, mensaje, enlace = '', metadata = {} }) => {
    const uid = resolverUid()
    if (!uid) return

    if (supabase && UUID_REGEX.test(uid)) {
      const { data, error } = await supabase
        .from('notificaciones')
        .insert({
          user_id: uid,
          tipo,
          titulo,
          mensaje,
          enlace,
          metadata
        })
        .select()
        .single()

      if (!error && data && !notificaciones.value.some(n => n.id === data.id)) {
        notificaciones.value.unshift(data)
      }
    } else {
      notificaciones.value.unshift({
        id: `demo_notif_${Date.now()}`,
        tipo,
        titulo,
        mensaje,
        enlace,
        leida: false,
        metadata,
        created_at: new Date().toISOString()
      })
    }
  }

  return {
    notificaciones,
    noLeidasCount,
    cargando,
    pushTokenActual,
    alertasActivas,
    sincronizarEstadoAlertas,
    toggleAlertasDispositivo,
    solicitarPermisoNotificaciones,
    registrarPushSiAutorizado,
    programarRecordatorioEntrega,
    sincronizarRecordatoriosPedidos,
    verificarRecordatoriosHoy,
    programarRecordatorioAgenda,
    cancelarRecordatorioAgenda,
    iniciarEscuchaNotificaciones,
    detenerEscucha,
    marcarComoLeida,
    marcarTodasLeidas,
    eliminarNotificacion,
    crearNotificacion
  }
}
