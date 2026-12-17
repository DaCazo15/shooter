/**
 * Utilidad centralizada para resolver el UID del negocio autenticado.
 * Solo permite 'demo-user-1' si VITE_DEMO_MODE=true está explícitamente habilitado.
 */
import { useAuthStore } from '../stores/authStore'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const DEMO_UID = 'demo-user-1'

export function resolverUid(customUid = null, initialUid = null) {
  if (customUid) return customUid
  if (initialUid) return initialUid

  const authStore = useAuthStore()
  const uid = authStore.user?.uid

  if (uid) return uid

  if (DEMO_MODE) {
    return DEMO_UID
  }

  return ''
}
