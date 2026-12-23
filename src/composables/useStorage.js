import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { isDeviceOffline, isNetworkError } from '../utils/offlineSync'

const BUCKET = 'wanter-media'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
}

export function validarArchivoImagen(file) {
  if (!file) throw new Error('Selecciona una imagen válida.')
  const mime = String(file.type || '').toLowerCase()
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    throw new Error('Formato no permitido. Usa únicamente JPG, PNG, WEBP o GIF.')
  }
  if (Number(file.size || 0) <= 0 || Number(file.size || 0) > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen supera el límite máximo permitido de 5 MB.')
  }
  return MIME_TO_EXT[mime] || 'jpg'
}

export function useStorage() {
  const subiendo = ref(false)

  const subirImagen = async (file, carpeta = 'general') => {
    if (!file) return ''
    const safeExt = validarArchivoImagen(file)
    const uid = resolverUid()

    const readAsDataUrl = () =>
      new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
        reader.readAsDataURL(file)
      })

    if (!supabase || !UUID_REGEX.test(uid) || isDeviceOffline()) {
      // Fallback local en modo demo o sin internet (se sube a wanter-media al sincronizar)
      return await readAsDataUrl()
    }

    subiendo.value = true
    try {
      const safeFolder = String(carpeta || 'general').replace(/[^a-z0-9_-]/gi, '') || 'general'
      const filePath = `${uid}/${safeFolder}/${Date.now()}.${safeExt}`

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type
        })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath)
      return data?.publicUrl || ''
    } catch (err) {
      if (isNetworkError(err)) {
        return await readAsDataUrl()
      }
      throw err
    } finally {
      subiendo.value = false
    }
  }

  return {
    subiendo,
    subirImagen
  }
}
