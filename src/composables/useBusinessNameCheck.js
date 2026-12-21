import { ref, onBeforeUnmount } from 'vue'
import { supabase } from '../config/supabase'
import { generarSubdominioEmpresa, sanitizeBusinessName } from '../utils/subdomain'

const RESERVED_SLUGS = new Set([
  'www',
  'app',
  'admin',
  'api',
  'dashboard',
  'preview',
  'shooter',
  'auth',
  'mail',
  'static'
])

/**
 * Composable reactivo para validar en tiempo real que el nombre de la empresa
 * sea único en Supabase y ofrecer 3 alternativas verificadas si ya existe.
 */
export function useBusinessNameCheck({ getExcludeUid = () => null } = {}) {
  const checking = ref(false)
  const available = ref(null) // true | false | null (sin evaluar)
  const reason = ref('')
  const suggestions = ref([])
  const checkedSlug = ref('')
  let debounceTimer = null
  let latestSeq = 0

  const resetCheck = () => {
    if (debounceTimer) clearTimeout(debounceTimer)
    checking.value = false
    available.value = null
    reason.value = ''
    suggestions.value = []
    checkedSlug.value = ''
  }

  const verificarAhora = async (rawName) => {
    const clean = sanitizeBusinessName(rawName, { trim: true })
    const slug = generarSubdominioEmpresa(clean)
    checkedSlug.value = slug

    if (!clean) {
      resetCheck()
      return { available: null, reason: '', suggestions: [] }
    }

    if (slug.length < 2 || clean.toLowerCase() === 'mi negocio') {
      available.value = false
      reason.value = 'too_short'
      suggestions.value = []
      checking.value = false
      return { available: false, reason: 'too_short', suggestions: [] }
    }

    if (RESERVED_SLUGS.has(slug) || slug.endsWith('-link')) {
      available.value = false
      reason.value = 'reserved'
      suggestions.value = []
      checking.value = false
      return { available: false, reason: 'reserved', suggestions: [] }
    }

    if (!supabase) {
      available.value = true
      reason.value = 'ok'
      suggestions.value = []
      checking.value = false
      return { available: true, reason: 'ok', suggestions: [] }
    }

    const seq = ++latestSeq
    checking.value = true
    try {
      const excludeUid = getExcludeUid?.() || null
      const { data, error } = await supabase.rpc('verificar_nombre_empresa', {
        p_nombre: clean,
        p_exclude_uid: excludeUid || null
      })

      if (seq !== latestSeq) return null
      if (error) throw error

      available.value = Boolean(data?.available)
      reason.value = String(data?.reason || (available.value ? 'ok' : 'taken'))
      suggestions.value = Array.isArray(data?.suggestions) ? data.suggestions : []
      return {
        available: available.value,
        reason: reason.value,
        suggestions: suggestions.value
      }
    } catch (err) {
      if (seq === latestSeq) {
        console.warn('Error verificando disponibilidad de empresa:', err?.message || err)
        available.value = null
        reason.value = ''
        suggestions.value = []
      }
      return null
    } finally {
      if (seq === latestSeq) {
        checking.value = false
      }
    }
  }

  const programarVerificacion = (rawName, delayMs = 300) => {
    if (debounceTimer) clearTimeout(debounceTimer)
    const clean = sanitizeBusinessName(rawName, { trim: true })
    if (!clean) {
      resetCheck()
      return
    }
    checking.value = true
    debounceTimer = setTimeout(() => {
      verificarAhora(clean)
    }, delayMs)
  }

  onBeforeUnmount(() => {
    if (debounceTimer) clearTimeout(debounceTimer)
  })

  return {
    checking,
    available,
    reason,
    suggestions,
    checkedSlug,
    verificarAhora,
    programarVerificacion,
    resetCheck
  }
}
