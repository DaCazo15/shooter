import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const mapRowToDoc = (row = {}) => ({
  id: row.id,
  titulo: row.titulo || 'Documento sin título',
  tipo: row.tipo || 'nota',
  icono: row.icono || 'bi-journal-text',
  bloques: Array.isArray(row.bloques) ? row.bloques : [],
  pedidoId: row.pedido_id ?? row.pedidoId ?? null,
  clienteId: row.cliente_id ?? row.clienteId ?? null,
  favorito: Boolean(row.favorito),
  updatedAt: row.updated_at ?? row.updatedAt ?? ''
})

export function useDocumentos() {
  const documentos = ref([])
  const cargando = ref(false)
  let realtimeChannel = null

  const getUid = () => resolverUid()

  const cargarDocumentos = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && documentos.value.length === 0) {
        documentos.value = [
          {
            id: 'demo_doc_1',
            titulo: 'SOP · Empaque de Pedidos Wanter',
            tipo: 'sop',
            icono: 'bi-diagram-3',
            bloques: [
              { id: 'b1', tipo: 'h2', texto: 'Paso a paso antes de enviar', hecho: false },
              { id: 'b2', tipo: 'checklist', texto: 'Verificar tarjeta de agradecimiento de Taller', hecho: true },
              { id: 'b3', tipo: 'checklist', texto: 'Confirmar saldo abonado al 100%', hecho: false },
              { id: 'b4', tipo: 'callout', texto: 'Tip: Enviar foto del paquete por WhatsApp antes de despachar.', hecho: false }
            ],
            pedidoId: null,
            clienteId: null,
            favorito: true,
            updatedAt: new Date().toISOString()
          }
        ]
      }
      cargando.value = false
      return
    }

    const { data, error } = await supabase
      .from('documentos_notas')
      .select('*')
      .eq('user_id', uid)
      .order('favorito', { ascending: false })
      .order('updated_at', { ascending: false })

    if (error) {
      console.warn('Error cargando documentos:', error.message)
    } else {
      documentos.value = (data || []).map(mapRowToDoc)
    }
    cargando.value = false
  }

  const iniciarEscuchaDocumentos = () => {
    detenerEscucha()
    const uid = getUid()
    if (!uid) return
    cargando.value = true
    cargarDocumentos(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(uniqueChannelName('documentos_notas', uid))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'documentos_notas', filter: `user_id=eq.${uid}` },
          () => cargarDocumentos(uid)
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

  const guardarDocumento = async (doc) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    const payload = {
      titulo: String(doc?.titulo || 'Sin título').trim(),
      tipo: doc?.tipo || 'nota',
      icono: doc?.icono || 'bi-journal-text',
      bloques: Array.isArray(doc?.bloques) ? doc.bloques : [],
      pedido_id: doc?.pedidoId || null,
      cliente_id: doc?.clienteId || null,
      favorito: Boolean(doc?.favorito)
    }

    if (!supabase || !UUID_REGEX.test(uid) || String(doc?.id || '').startsWith('demo_')) {
      const id = doc?.id || `demo_doc_${Date.now()}`
      const local = mapRowToDoc({ id, ...payload, updated_at: new Date().toISOString() })
      const idx = documentos.value.findIndex(d => d.id === id)
      if (idx !== -1) documentos.value[idx] = local
      else documentos.value.unshift(local)
      return local
    }

    if (doc?.id) {
      const { data, error } = await supabase
        .from('documentos_notas')
        .update(payload)
        .eq('id', doc.id)
        .select()
        .single()
      if (error) throw error
      const mapped = mapRowToDoc(data)
      const idx = documentos.value.findIndex(d => d.id === mapped.id)
      if (idx !== -1) documentos.value[idx] = mapped
      return mapped
    }

    const { data, error } = await supabase
      .from('documentos_notas')
      .insert({ user_id: uid, ...payload })
      .select()
      .single()

    if (error) throw error
    const mapped = mapRowToDoc(data)
    if (!documentos.value.some(d => d.id === mapped.id)) {
      documentos.value.unshift(mapped)
    }
    return mapped
  }

  const eliminarDocumento = async (id) => {
    const uid = getUid()
    if (!uid || !id) return
    documentos.value = documentos.value.filter(d => d.id !== id)

    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('demo_')) {
      const { error } = await supabase.from('documentos_notas').delete().eq('id', id)
      if (error) throw error
    }
  }

  return {
    documentos,
    cargando,
    iniciarEscuchaDocumentos,
    detenerEscucha,
    guardarDocumento,
    eliminarDocumento
  }
}
