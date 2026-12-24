import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '../config/supabase'
import { isNativeMobile } from '../utils/platform'
import { generarSubdominioEmpresa, sanitizeBusinessName } from '../utils/subdomain'
import { isDeviceOffline, clearUserOfflineData } from '../utils/offlineSync'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const crearUsuarioVacio = () => ({
  uid: '',
  email: '',
  displayName: 'Usuario',
  businessName: 'Mi Negocio',
  bio: '',
  phone: '',
  documentType: 'V',
  documentNumber: '',
  businessNiche: '',
  currency: 'USD',
  currencySymbol: '$',
  avatarUrl: '',
  instagram: '',
  whatsapp: '',
  planId: 'basico',
  planExpiresAt: null
})

export function esTelefonoValido(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '')
  return digits.length >= 7
}

export function esDocumentoValido(documentType = '', documentNumber = '') {
  const tipoOk = ['V', 'J', 'E'].includes(String(documentType || '').toUpperCase())
  const digits = String(documentNumber || '').replace(/\D/g, '')
  return tipoOk && digits.length >= 5
}

function mapPerfilRowToUser(row = {}, fallback = {}) {
  return {
    ...crearUsuarioVacio(),
    ...fallback,
    uid: row.id || fallback.uid || '',
    email: row.email || fallback.email || '',
    displayName: row.display_name || fallback.displayName || 'Usuario',
    businessName: row.business_name || fallback.businessName || 'Mi Negocio',
    bio: row.bio || '',
    phone: row.phone || '',
    documentType: ['V', 'J', 'E'].includes(row.document_type) ? row.document_type : fallback.documentType || 'V',
    documentNumber: row.document_number || fallback.documentNumber || '',
    businessNiche: row.business_niche || fallback.businessNiche || '',
    currency: row.currency || fallback.currency || 'USD',
    currencySymbol: row.currency_symbol || fallback.currencySymbol || '$',
    avatarUrl: row.avatar_url || '',
    instagram: row.instagram || '',
    whatsapp: row.whatsapp || '',
    planId: ['basico', 'medio', 'personalizado'].includes(row.plan_id)
      ? row.plan_id
      : fallback.planId || 'basico',
    planExpiresAt: row.plan_expires_at || fallback.planExpiresAt || null
  }
}

function traducirErrorAuth(error) {
  const msg = (error?.message || '').toLowerCase()
  if (msg.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (msg.includes('email not confirmed')) return 'Confirma tu correo electrónico antes de iniciar sesión.'
  if (msg.includes('user already registered')) return 'Este correo ya está registrado. Intenta iniciar sesión.'
  if (msg.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (msg.includes('rate limit')) return 'Demasiados intentos. Espera un momento e intenta de nuevo.'
  if (msg.includes('idx_perfiles_business_slug_unique') || msg.includes('duplicate key')) {
    return 'Ese nombre de empresa ya está registrado. Elige otro nombre.'
  }
  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
    return 'El acceso con Google aún no está activado en Supabase. Inicia sesión con tu correo y contraseña.'
  }
  return error?.message || 'Error de autenticación.'
}

let authInitPromise = null

export const useAuthStore = defineStore('auth', () => {
  const user = ref(crearUsuarioVacio())
  const isAuthenticated = ref(false)
  const isLoading = ref(false)
  const authReady = ref(false)
  const onboardingCompletado = ref(false)
  const errorMessage = ref('')
  const infoMessage = ref('')
  const googleProviderEnabled = ref(DEMO_MODE)

  const isDemoMode = computed(() => DEMO_MODE)
  const canUseCmd = computed(
    () =>
      esTelefonoValido(user.value?.phone) &&
      esDocumentoValido(user.value?.documentType, user.value?.documentNumber)
  )

  const completarOnboarding = (preferencias = {}) => {
    onboardingCompletado.value = true
    if (preferencias && typeof preferencias === 'object') {
      const cleanBusiness = preferencias.businessName
        ? sanitizeBusinessName(preferencias.businessName, { trim: true })
        : ''
      user.value = {
        ...user.value,
        ...(cleanBusiness ? { businessName: cleanBusiness } : {}),
        ...(preferencias.displayName ? { displayName: preferencias.displayName } : {}),
        ...(preferencias.businessNiche ? { businessNiche: preferencias.businessNiche } : {}),
        ...(preferencias.currency ? { currency: preferencias.currency } : {}),
        ...(preferencias.currencySymbol ? { currencySymbol: preferencias.currencySymbol } : {})
      }
    }
  }

  const cargarPerfilSupabase = async (sbUser) => {
    if (!supabase || !sbUser?.id) return
    try {
      const { data, error } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', sbUser.id)
        .maybeSingle()

      if (error) throw error

      const fallback = {
        uid: sbUser.id,
        email: sbUser.email || '',
        displayName: sbUser.user_metadata?.display_name || user.value.displayName,
        businessName: sbUser.user_metadata?.business_name || user.value.businessName,
        avatarUrl: sbUser.user_metadata?.avatar_url || user.value.avatarUrl
      }

      if (data) {
        user.value = mapPerfilRowToUser(data, fallback)
      } else {
        user.value = { ...crearUsuarioVacio(), ...fallback }
      }
    } catch (err) {
      console.warn('No se pudo cargar perfil de Supabase:', err.message)
    }
  }

  /**
   * Sincroniza Pinia con la sesión real de Supabase Auth.
   */
  const initAuth = () => {
    if (authInitPromise) return authInitPromise

    authInitPromise = (async () => {
      if (!isSupabaseConfigured() || !supabase) {
        if (!DEMO_MODE) {
          isAuthenticated.value = false
          user.value = crearUsuarioVacio()
        }
        authReady.value = true
        return
      }

      try {
        const hasCachedLocalUser = Boolean(
          user.value?.uid &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.value.uid) &&
          typeof localStorage !== 'undefined' &&
          Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))
        )

        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          isAuthenticated.value = true
          onboardingCompletado.value = true
          if (!isDeviceOffline()) {
            await cargarPerfilSupabase(session.user)
          }
        } else if (isDeviceOffline() && hasCachedLocalUser) {
          isAuthenticated.value = true
          onboardingCompletado.value = true
        } else {
          isAuthenticated.value = false
          if (onboardingCompletado.value) {
            user.value = crearUsuarioVacio()
          }
        }

        supabase.auth.onAuthStateChange(async (_event, nextSession) => {
          if (nextSession?.user) {
            isAuthenticated.value = true
            onboardingCompletado.value = true
            if (!isDeviceOffline()) {
              await cargarPerfilSupabase(nextSession.user)
            }
          } else if (!isDeviceOffline()) {
            isAuthenticated.value = false
            if (onboardingCompletado.value) {
              user.value = crearUsuarioVacio()
            }
          }
        })

        if (typeof window !== 'undefined') {
          window.addEventListener('wanter:network-restored', async () => {
            try {
              const { data: refreshed } = await supabase.auth.getSession()
              if (refreshed?.session?.user) {
                isAuthenticated.value = true
                await cargarPerfilSupabase(refreshed.session.user)
              } else {
                isAuthenticated.value = false
                if (onboardingCompletado.value) user.value = crearUsuarioVacio()
              }
            } catch {
              // Silencioso
            }
          })
        }
      } catch (err) {
        if (isDeviceOffline() && user.value?.uid) {
          isAuthenticated.value = true
          onboardingCompletado.value = true
        }
        console.warn('Error inicializando Supabase Auth:', err.message)
      } finally {
        authReady.value = true
      }
    })()

    return authInitPromise
  }

  const registrarAuditoria = async (eventType, severity = 'info', metadata = {}) => {
    if (!isSupabaseConfigured() || !supabase) return
    try {
      await supabase.rpc('registrar_evento_seguridad', {
        p_event_type: eventType,
        p_severity: severity,
        p_metadata: metadata
      })
    } catch {
      // Silencioso para no bloquear flujo del usuario
    }
  }

  const login = async (email, password) => {
    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    try {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          registrarAuditoria('login_failed', 'warning', { reason: error.message?.slice(0, 80) || 'auth_error' })
          throw error
        }
        if (data.user) {
          isAuthenticated.value = true
          onboardingCompletado.value = true
          await cargarPerfilSupabase(data.user)
          registrarAuditoria('login_success', 'info', {})
        }
        return true
      } else if (DEMO_MODE) {
        user.value = { ...user.value, uid: 'demo-user-1', email }
        isAuthenticated.value = true
        onboardingCompletado.value = true
        return true
      } else {
        throw new Error(
          'Supabase no está configurado correctamente. Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY o activa VITE_DEMO_MODE=true.'
        )
      }
    } catch (error) {
      console.error('Error de autenticación:', error)
      errorMessage.value = traducirErrorAuth(error)
      return false
    } finally {
      isLoading.value = false
    }
  }

  const register = async ({ email, password, displayName, businessName }) => {
    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    try {
      const cleanBusinessName = sanitizeBusinessName(businessName || '', { trim: true })
      if (!cleanBusinessName || cleanBusinessName.toLowerCase() === 'mi negocio') {
        throw new Error('Ingresa un nombre válido para tu empresa (solo letras, números y espacios).')
      }
      if (isSupabaseConfigured() && supabase) {
        const { data: checkRes, error: checkErr } = await supabase.rpc('verificar_nombre_empresa', {
          p_nombre: cleanBusinessName,
          p_exclude_uid: null
        })
        if (!checkErr && checkRes && checkRes.available === false) {
          throw new Error('Ese nombre de empresa ya está en uso. Elige una de las alternativas disponibles.')
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName || user.value.displayName,
              business_name: cleanBusinessName
            }
          }
        })
        if (error) throw error

        const uid = data.user?.id || ''
        if (uid) {
          const perfil = {
            ...user.value,
            uid,
            email,
            displayName: displayName || user.value.displayName,
            businessName: cleanBusinessName
          }
          user.value = perfil
          onboardingCompletado.value = true

          if (data.session) {
            isAuthenticated.value = true
            await supabase.from('perfiles').upsert({
              id: uid,
              email: perfil.email,
              display_name: perfil.displayName,
              business_name: perfil.businessName,
              business_niche: perfil.businessNiche || '',
              document_type: perfil.documentType || 'V',
              document_number: perfil.documentNumber || '',
              currency: perfil.currency,
              currency_symbol: perfil.currencySymbol
            })
            const initialSlug = generarSubdominioEmpresa(perfil.businessName)
            if (initialSlug) {
              await supabase.from('sitios_cmd').upsert(
                {
                  user_id: uid,
                  subdominio: initialSlug,
                  titulo_sitio: perfil.businessName,
                  updated_at: new Date().toISOString()
                },
                { onConflict: 'user_id', ignoreDuplicates: true }
              )
            }
            return { ok: true, needsConfirmation: false }
          }

          infoMessage.value = 'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.'
          return { ok: true, needsConfirmation: true }
        }
        return { ok: false, needsConfirmation: false }
      } else if (DEMO_MODE) {
        user.value = {
          ...user.value,
          uid: 'demo-user-1',
          email,
          displayName: displayName || user.value.displayName,
          businessName: cleanBusinessName
        }
        isAuthenticated.value = true
        onboardingCompletado.value = true
        return { ok: true, needsConfirmation: false }
      } else {
        throw new Error('Supabase no está configurado correctamente.')
      }
    } catch (error) {
      console.error('Error al registrar cuenta:', error)
      errorMessage.value = traducirErrorAuth(error)
      return { ok: false, needsConfirmation: false }
    } finally {
      isLoading.value = false
    }
  }

  const checkGoogleProvider = async () => {
    if (DEMO_MODE) {
      googleProviderEnabled.value = true
      return true
    }
    if (!isSupabaseConfigured() || !SUPABASE_URL || !SUPABASE_KEY || typeof fetch !== 'function') {
      googleProviderEnabled.value = false
      return false
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_KEY }
      })
      if (!res.ok) return googleProviderEnabled.value
      const settings = await res.json()
      googleProviderEnabled.value = Boolean(settings?.external?.google)
      return googleProviderEnabled.value
    } catch {
      return googleProviderEnabled.value
    }
  }

  const loginWithGoogle = async () => {
    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    try {
      if (isSupabaseConfigured() && supabase) {
        if (isNativeMobile()) {
          throw new Error('En la app móvil inicia sesión con tu correo y contraseña.')
        }
        const habilitado = await checkGoogleProvider()
        if (!habilitado) {
          throw new Error(
            'El acceso con Google aún no está activado en Supabase (Authentication → Providers → Google). Inicia sesión con tu correo y contraseña.'
          )
        }
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin + '/dashboard/calculadora' }
        })
        if (error) throw error
        return true
      } else if (DEMO_MODE) {
        user.value = { ...user.value, uid: 'demo-user-1', email: 'demo@wanter.local' }
        isAuthenticated.value = true
        onboardingCompletado.value = true
        return true
      } else {
        throw new Error('Supabase no está configurado correctamente.')
      }
    } catch (error) {
      console.error('Error de autenticación con Google:', error)
      errorMessage.value = traducirErrorAuth(error)
      return false
    } finally {
      isLoading.value = false
    }
  }

  const logout = async () => {
    try {
      if (isSupabaseConfigured() && supabase) {
        await supabase.auth.signOut()
      }
    } catch (e) {
      console.error(e)
    } finally {
      isAuthenticated.value = false
      user.value = crearUsuarioVacio()
    }
  }

  const updateProfile = async (newData) => {
    const prevUser = { ...user.value }
    const cleanData = { ...newData }
    if (Object.prototype.hasOwnProperty.call(cleanData, 'businessName')) {
      cleanData.businessName = sanitizeBusinessName(cleanData.businessName, { trim: true }) || user.value.businessName
    }
    user.value = { ...user.value, ...cleanData }
    try {
      if (supabase && user.value.uid && !DEMO_MODE) {
        if (cleanData.businessName && cleanData.businessName !== prevUser.businessName) {
          const { data: checkRes, error: checkErr } = await supabase.rpc('verificar_nombre_empresa', {
            p_nombre: cleanData.businessName,
            p_exclude_uid: user.value.uid
          })
          if (!checkErr && checkRes && checkRes.available === false) {
            user.value = prevUser
            throw new Error('Ese nombre de empresa ya está registrado. Elige otro nombre.')
          }
        }
        const { error } = await supabase.from('perfiles').upsert({
          id: user.value.uid,
          email: user.value.email,
          display_name: user.value.displayName,
          business_name: user.value.businessName,
          bio: user.value.bio,
          phone: user.value.phone,
          document_type: ['V', 'J', 'E'].includes(user.value.documentType) ? user.value.documentType : 'V',
          document_number: user.value.documentNumber || '',
          business_niche: user.value.businessNiche || '',
          currency: user.value.currency,
          currency_symbol: user.value.currencySymbol,
          avatar_url: user.value.avatarUrl,
          instagram: user.value.instagram,
          whatsapp: user.value.whatsapp,
          updated_at: new Date().toISOString()
        })
        if (error) {
          if (error.code === '23505') {
            user.value = prevUser
            throw new Error('Ese nombre de empresa ya está registrado. Elige otro nombre.')
          }
          throw error
        }
      }
    } catch (err) {
      if (err?.message?.includes('ya está registrado')) {
        throw err
      }
      console.warn('Error guardando perfil en Supabase, guardado localmente:', err.message)
    }
  }

  const requestPasswordReset = async (targetEmail) => {
    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    try {
      const cleanEmail = String(targetEmail || '').trim()
      if (!cleanEmail) throw new Error('Ingresa un correo electrónico válido.')
      if (isSupabaseConfigured() && supabase) {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/recuperar`
        })
        if (error) throw error
        await registrarAuditoria('password_reset_requested', 'info', {})
        infoMessage.value = 'Te enviamos un enlace temporal a tu correo (caduca automáticamente por seguridad).'
        return true
      } else if (DEMO_MODE) {
        infoMessage.value = 'Enlace de recuperación simulado enviado.'
        return true
      }
      throw new Error('Supabase no está configurado correctamente.')
    } catch (err) {
      errorMessage.value = traducirErrorAuth(err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  const updatePassword = async (newPassword) => {
    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    try {
      if (!newPassword || String(newPassword).length < 6) {
        throw new Error('La nueva contraseña debe tener al menos 6 caracteres.')
      }
      if (isSupabaseConfigured() && supabase) {
        const { error } = await supabase.auth.updateUser({ password: newPassword })
        if (error) throw error
        await registrarAuditoria('password_updated', 'info', {})
        infoMessage.value = 'Contraseña actualizada correctamente.'
        return true
      } else if (DEMO_MODE) {
        infoMessage.value = 'Contraseña actualizada en modo demo.'
        return true
      }
      throw new Error('Supabase no está configurado correctamente.')
    } catch (err) {
      errorMessage.value = traducirErrorAuth(err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  const logoutAllDevices = async () => {
    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    try {
      if (isSupabaseConfigured() && supabase) {
        await registrarAuditoria('logout_all_devices', 'info', {})
        const { error } = await supabase.auth.signOut({ scope: 'global' })
        if (error) throw error
      }
      isAuthenticated.value = false
      user.value = crearUsuarioVacio()
      return true
    } catch (err) {
      errorMessage.value = traducirErrorAuth(err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  const deleteAccount = async (confirmation = 'ELIMINAR') => {
    if (isDeviceOffline()) {
      throw new Error('El dispositivo actualmente no tiene conexión a internet. Por favor, revisa las conexiones de Wi-Fi.')
    }
    const cleanConf = String(confirmation || '').trim().toUpperCase()
    if (cleanConf !== 'ELIMINAR') {
      throw new Error('Escribe ELIMINAR para confirmar la eliminación permanente de tu cuenta.')
    }

    isLoading.value = true
    errorMessage.value = ''
    infoMessage.value = ''
    const currentUid = user.value?.uid || ''

    try {
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.functions.invoke('delete-account', {
          body: { confirmation: cleanConf }
        })
        if (error) {
          throw new Error(error.message || 'No se pudo eliminar la cuenta en el servidor.')
        }
        if (data && data.ok === false) {
          throw new Error(data.message || 'No se pudo eliminar la cuenta.')
        }
        await supabase.auth.signOut().catch(() => {})
      } else if (!DEMO_MODE) {
        throw new Error('Supabase no está configurado correctamente.')
      }

      if (currentUid) {
        await clearUserOfflineData(currentUid, { includeOutbox: true }).catch(() => {})
      }
      isAuthenticated.value = false
      onboardingCompletado.value = false
      user.value = crearUsuarioVacio()
      return true
    } catch (err) {
      errorMessage.value = traducirErrorAuth(err)
      throw err
    } finally {
      isLoading.value = false
    }
  }

  return {
    user,
    isAuthenticated,
    isLoading,
    authReady,
    onboardingCompletado,
    isDemoMode,
    canUseCmd,
    errorMessage,
    infoMessage,
    googleProviderEnabled,
    initAuth,
    completarOnboarding,
    login,
    register,
    checkGoogleProvider,
    loginWithGoogle,
    logout,
    logoutAllDevices,
    deleteAccount,
    updateProfile,
    requestPasswordReset,
    updatePassword
  }
}, {
  persist: {
    pick: DEMO_MODE
      ? ['user', 'isAuthenticated', 'onboardingCompletado']
      : ['user', 'onboardingCompletado']
  }
})
