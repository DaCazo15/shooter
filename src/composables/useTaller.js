import { ref } from 'vue'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { FORMATOS_TALLER } from '../components/features/taller/tallerConstants'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const mapRowToDiseno = (row = {}) => ({
  id: row.id,
  titulo: row.titulo || 'Sin título',
  formato: row.formato || 'post',
  fondoColor: row.fondo_color ?? row.fondoColor ?? '#F9F9F6',
  fondoGradiente: row.fondo_gradiente ?? row.fondoGradiente ?? '',
  elementos: Array.isArray(row.elementos) ? row.elementos : [],
  miniaturaUrl: row.miniatura_url ?? row.miniaturaUrl ?? '',
  updatedAt: row.updated_at ?? row.updatedAt ?? ''
})

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/)
  const lines = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  if (current) lines.push(current)
  return lines
}

function parseLinearGradientColors(gradStr, fallback) {
  const matches = String(gradStr || '').match(/#[0-9a-fA-F]{6}/g)
  if (matches && matches.length >= 2) return [matches[0], matches[1]]
  return [fallback || '#2D5A4C', '#18181B']
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export async function renderDisenoToDataUrl(diseno) {
  const fmt = FORMATOS_TALLER.find(f => f.id === diseno.formato) || FORMATOS_TALLER[0]
  const canvas = document.createElement('canvas')
  canvas.width = fmt.width
  canvas.height = fmt.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Fondo sólido o degradado
  if (diseno.fondoGradiente) {
    const [c1, c2] = parseLinearGradientColors(diseno.fondoGradiente, diseno.fondoColor)
    const grad = ctx.createLinearGradient(0, 0, fmt.width, fmt.height)
    grad.addColorStop(0, c1)
    grad.addColorStop(1, c2)
    ctx.fillStyle = grad
  } else {
    ctx.fillStyle = diseno.fondoColor || '#F9F9F6'
  }
  ctx.fillRect(0, 0, fmt.width, fmt.height)

  const scale = fmt.width / 400
  const elementos = Array.isArray(diseno.elementos) ? diseno.elementos : []

  for (const el of elementos) {
    const x = ((Number(el.x) || 0) / 100) * fmt.width
    const y = ((Number(el.y) || 0) / 100) * fmt.height
    const w = ((Number(el.width) || 20) / 100) * fmt.width
    const h = ((Number(el.height) || 10) / 100) * fmt.height
    const radius = (Number(el.borderRadius) || 0) * scale

    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, (Number(el.opacity ?? 100) || 100) / 100))

    if (el.rotation) {
      const cx = x + w / 2
      const cy = y + h / 2
      ctx.translate(cx, cy)
      ctx.rotate((Number(el.rotation) * Math.PI) / 180)
      ctx.translate(-cx, -cy)
    }

    if (el.bgColor && el.bgColor !== 'transparent') {
      ctx.fillStyle = el.bgColor
      drawRoundedRect(ctx, x, y, w, h, radius)
      ctx.fill()
    }

    if (el.tipo === 'imagen' && el.src) {
      const img = await loadImage(el.src)
      if (img) {
        ctx.save()
        drawRoundedRect(ctx, x, y, w, h, radius)
        ctx.clip()
        const imgRatio = img.width / img.height
        const boxRatio = w / h
        let drawW = w
        let drawH = h
        let drawX = x
        let drawY = y
        if (imgRatio > boxRatio) {
          drawW = h * imgRatio
          drawX = x - (drawW - w) / 2
        } else {
          drawH = w / imgRatio
          drawY = y - (drawH - h) / 2
        }
        ctx.drawImage(img, drawX, drawY, drawW, drawH)
        ctx.restore()
      }
    } else if ((el.tipo === 'texto' || el.tipo === 'badge') && el.contenido) {
      const fontSizePx = Math.max(10, Math.round((Number(el.fontSize) || 18) * scale))
      const weight = el.fontWeight === 'bold' ? '700' : '500'
      ctx.font = `${weight} ${fontSizePx}px "${el.fontFamily || 'Plus Jakarta Sans'}", sans-serif`
      ctx.fillStyle = el.color || '#18181B'
      ctx.textBaseline = 'middle'
      const align = el.align || 'center'
      ctx.textAlign = align

      const lines = wrapLines(ctx, el.contenido, Math.max(20, w - 16 * scale))
      const lineHeight = fontSizePx * 1.25
      const totalTextH = lines.length * lineHeight
      const startY = y + h / 2 - totalTextH / 2 + lineHeight / 2
      const textX = align === 'left' ? x + 10 * scale : align === 'right' ? x + w - 10 * scale : x + w / 2

      lines.forEach((line, idx) => {
        ctx.fillText(line, textX, startY + idx * lineHeight)
      })
    }

    ctx.restore()
  }

  return canvas.toDataURL('image/png')
}

export function useTaller() {
  const disenos = ref([])
  const cargando = ref(false)
  let realtimeChannel = null

  const getUid = () => resolverUid()

  const cargarDisenos = async (uid) => {
    if (!supabase || !UUID_REGEX.test(uid)) {
      if (DEMO_MODE && disenos.value.length === 0) {
        disenos.value = []
      }
      cargando.value = false
      return
    }

    const { data, error } = await supabase
      .from('disenos_taller')
      .select('*')
      .eq('user_id', uid)
      .order('updated_at', { ascending: false })

    if (error) {
      console.warn('Error cargando diseños del taller:', error.message)
    } else {
      disenos.value = (data || []).map(mapRowToDiseno)
    }
    cargando.value = false
  }

  const iniciarEscuchaTaller = () => {
    detenerEscucha()
    const uid = getUid()
    if (!uid) return

    cargando.value = true
    cargarDisenos(uid)

    if (supabase && UUID_REGEX.test(uid)) {
      realtimeChannel = supabase
        .channel(`disenos_taller_${uid}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'disenos_taller', filter: `user_id=eq.${uid}` },
          () => cargarDisenos(uid)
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

  const guardarDiseno = async (diseno) => {
    const uid = getUid()
    if (!uid) throw new Error('Usuario no autenticado')

    const payload = {
      titulo: String(diseno?.titulo || 'Tarjeta sin título').trim(),
      formato: diseno?.formato || 'post',
      fondo_color: diseno?.fondoColor || '#F9F9F6',
      fondo_gradiente: diseno?.fondoGradiente || '',
      elementos: Array.isArray(diseno?.elementos) ? diseno.elementos : [],
      miniatura_url: diseno?.miniaturaUrl || ''
    }

    if (!supabase || !UUID_REGEX.test(uid)) {
      const id = diseno?.id || `demo_dis_${Date.now()}`
      const local = mapRowToDiseno({ id, ...payload, updated_at: new Date().toISOString() })
      const idx = disenos.value.findIndex(d => d.id === id)
      if (idx !== -1) disenos.value[idx] = local
      else disenos.value.unshift(local)
      return local
    }

    if (diseno?.id && !String(diseno.id).startsWith('demo_')) {
      const { data, error } = await supabase
        .from('disenos_taller')
        .update(payload)
        .eq('id', diseno.id)
        .select()
        .single()
      if (error) throw error
      const mapped = mapRowToDiseno(data)
      const idx = disenos.value.findIndex(d => d.id === mapped.id)
      if (idx !== -1) disenos.value[idx] = mapped
      return mapped
    }

    const { data, error } = await supabase
      .from('disenos_taller')
      .insert({ user_id: uid, ...payload })
      .select()
      .single()

    if (error) throw error
    const mapped = mapRowToDiseno(data)
    if (!disenos.value.some(d => d.id === mapped.id)) {
      disenos.value.unshift(mapped)
    }
    return mapped
  }

  const eliminarDiseno = async (id) => {
    const uid = getUid()
    if (!uid || !id) return
    disenos.value = disenos.value.filter(d => d.id !== id)

    if (supabase && UUID_REGEX.test(uid) && !String(id).startsWith('demo_')) {
      const { error } = await supabase.from('disenos_taller').delete().eq('id', id)
      if (error) throw error
    }
  }

  const exportarPng = async (diseno) => {
    const dataUrl = await renderDisenoToDataUrl(diseno)
    if (!dataUrl) throw new Error('No se pudo renderizar la tarjeta')
    const link = document.createElement('a')
    const safeName = String(diseno?.titulo || 'tarjeta-wanter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    link.download = `${safeName || 'tarjeta-wanter'}.png`
    link.href = dataUrl
    link.click()
    return dataUrl
  }

  return {
    disenos,
    cargando,
    iniciarEscuchaTaller,
    detenerEscucha,
    guardarDiseno,
    eliminarDiseno,
    exportarPng
  }
}
