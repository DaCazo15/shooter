import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'

const BUCKET = 'wanter-media'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function useStorage() {
  const subiendo = ref(false)

  const subirImagen = async (file, carpeta = 'general') => {
    if (!file) return ''
    const uid = resolverUid()

    if (!supabase || !UUID_REGEX.test(uid)) {
      // Fallback local en modo demo usando Data URL
      return await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
        reader.readAsDataURL(file)
      })
    }

    subiendo.value = true
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const filePath = `${uid}/${carpeta}/${Date.now()}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath)
      return data?.publicUrl || ''
    } finally {
      subiendo.value = false
    }
  }

  return {
    subiendo,
    subirImagen
  }
}
