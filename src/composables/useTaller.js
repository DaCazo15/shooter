import { ref } from 'vue'
import QRCode from 'qrcode'
import { supabase } from '../config/supabase'
import { resolverUid } from '../utils/resolverUid'
import { uniqueChannelName } from '../utils/realtime'
import { FORMATOS_TALLER, STICKERS_SVG } from '../components/features/taller/tallerConstants'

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

function applyCropPath(ctx, x, y, w, h, el, scale) {
  const shape = el.cropShape || 'rect'
  if (shape === 'circle') {
    ctx.beginPath()
    ctx.ellipse(x + w / 2, y + h / 2, Math.min(w, h) / 2, Math.min(w, h) / 2, 0, 0, Math.PI * 2)
    ctx.closePath()
    return
  }
  if (shape === 'diamond') {
    ctx.beginPath()
    ctx.moveTo(x + w / 2, y)
    ctx.lineTo(x + w, y + h / 2)
    ctx.lineTo(x + w / 2, y + h)
    ctx.lineTo(x, y + h / 2)
    ctx.closePath()
    return
  }
  if (shape === 'arch') {
    const r = Math.min(w / 2, h)
    ctx.beginPath()
    ctx.moveTo(x, y + h)
    ctx.lineTo(x, y + r)
    ctx.arc(x + w / 2, y + r, w / 2, Math.PI, 0, false)
    ctx.lineTo(x + w, y + h)
    ctx.closePath()
    return
  }
  drawRoundedRect(ctx, x, y, w, h, (Number(el.borderRadius) || 0) * scale)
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

export async function generarQrConLogo(texto, logoUrl = '/logo.png') {
  const contenido = String(texto || '').trim()
  if (!contenido) throw new Error('Ingresa una URL o texto para generar el QR')

  const size = 600
  const qrDataUrl = await QRCode.toDataURL(contenido, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#18181B',
      light: '#FFFFFF'
    }
  })

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return qrDataUrl

  const qrImg = await loadImage(qrDataUrl)
  if (qrImg) ctx.drawImage(qrImg, 0, 0, size, size)

  const logoImg = await loadImage(logoUrl || '/logo.png') || (logoUrl !== '/logo.png' ? await loadImage('/logo.png') : null)
  if (logoImg) {
    const boxSize = Math.round(size * 0.24)
    const boxX = (size - boxSize) / 2
    const boxY = (size - boxSize) / 2

    ctx.save()
    ctx.fillStyle = '#FFFFFF'
    drawRoundedRect(ctx, boxX - 8, boxY - 8, boxSize + 16, boxSize + 16, 22)
    ctx.fill()

    drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 16)
    ctx.clip()
    ctx.drawImage(logoImg, boxX, boxY, boxSize, boxSize)
    ctx.restore()
  }

  return canvas.toDataURL('image/png')
}

export async function buscarImagenesPublicas(query) {
  const q = String(query || '').trim()
  if (!q) return []
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=12`
  const res = await fetch(url)
  if (!res.ok) throw new Error('No se pudo consultar el banco de imágenes Openverse')
  const data = await res.json()
  return (data.results || [])
    .filter(item => item.url)
    .map(item => ({
      id: item.id,
      titulo: item.title || 'Imagen Openverse',
      url: item.url,
      thumbnail: item.thumbnail || item.url,
      autor: item.creator || 'Openverse',
      licencia: item.license || 'CC'
    }))
}

export async function renderDisenoToDataUrl(diseno) {
  const fmt = FORMATOS_TALLER.find(f => f.id === diseno.formato) || FORMATOS_TALLER[0]
  const canvas = document.createElement('canvas')
  canvas.width = fmt.width
  canvas.height = fmt.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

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
    if (el.tipo === 'trazo' && Array.isArray(el.points) && el.points.length > 1) {
      ctx.save()
      ctx.globalAlpha = Math.max(0, Math.min(1, (Number(el.opacity ?? 100) || 100) / 100))
      ctx.strokeStyle = el.color || '#18181B'
      ctx.lineWidth = (Number(el.strokeWidth) || 4) * scale
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      el.points.forEach((pt, idx) => {
        const px = (pt.x / 100) * fmt.width
        const py = (pt.y / 100) * fmt.height
        if (idx === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.stroke()
      ctx.restore()
      continue
    }

    const x = ((Number(el.x) || 0) / 100) * fmt.width
    const y = ((Number(el.y) || 0) / 100) * fmt.height
    const w = ((Number(el.width) || 20) / 100) * fmt.width
    const h = ((Number(el.height) || 10) / 100) * fmt.height
    const radius = (Number(el.borderRadius) || 0) * scale

    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, (Number(el.opacity ?? 100) || 100) / 100))

    const cx = x + w / 2
    const cy = y + h / 2
    ctx.translate(cx, cy)
    if (el.rotation) {
      ctx.rotate((Number(el.rotation) * Math.PI) / 180)
    }
    if (el.flipX || el.flipY) {
      ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1)
    }
    ctx.translate(-cx, -cy)

    if (el.bgColor && el.bgColor !== 'transparent') {
      ctx.fillStyle = el.bgColor
      drawRoundedRect(ctx, x, y, w, h, radius)
      ctx.fill()
    }

    if (el.tipo === 'sticker' && el.stickerId) {
      const stk = STICKERS_SVG.find(s => s.id === el.stickerId)
      if (stk) {
        const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${stk.viewBox}" fill="${el.color || '#C96A3B'}"><path d="${stk.path}"/></svg>`
        const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`)
        if (img) ctx.drawImage(img, x, y, w, h)
      }
    } else if ((el.tipo === 'imagen' || el.tipo === 'qr') && el.src) {
      const img = await loadImage(el.src)
      if (img) {
        ctx.save()
        applyCropPath(ctx, x, y, w, h, el, scale)
        ctx.clip()

        const cL = Math.max(0, Math.min(45, Number(el.cropLeft) || 0)) / 100
        const cR = Math.max(0, Math.min(45, Number(el.cropRight) || 0)) / 100
        const cT = Math.max(0, Math.min(45, Number(el.cropTop) || 0)) / 100
        const cB = Math.max(0, Math.min(45, Number(el.cropBottom) || 0)) / 100

        const sx = img.width * cL
        const sy = img.height * cT
        const sw = Math.max(1, img.width * (1 - cL - cR))
        const sh = Math.max(1, img.height * (1 - cT - cB))

        const imgRatio = sw / sh
        const boxRatio = w / h
        let drawW = w
        let drawH = h
        let drawX = x
        let drawY = y
        if (el.tipo === 'qr') {
          const side = Math.min(w, h)
          drawW = side
          drawH = side
          drawX = x + (w - side) / 2
          drawY = y + (h - side) / 2
        } else if (imgRatio > boxRatio) {
          drawW = h * imgRatio
          drawX = x - (drawW - w) / 2
        } else {
          drawH = w / imgRatio
          drawY = y - (drawH - h) / 2
        }
        ctx.drawImage(img, sx, sy, sw, sh, drawX, drawY, drawW, drawH)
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
        .channel(uniqueChannelName('disenos_taller', uid))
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

  const safeSlug = (titulo) =>
    String(titulo || 'tarjeta-wanter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'tarjeta-wanter'

  const exportarPng = async (diseno) => {
    const dataUrl = await renderDisenoToDataUrl(diseno)
    if (!dataUrl) throw new Error('No se pudo renderizar la tarjeta')
    const link = document.createElement('a')
    link.download = `${safeSlug(diseno?.titulo)}.png`
    link.href = dataUrl
    link.click()
    return dataUrl
  }

  const exportarPdf = async (diseno) => {
    const dataUrl = await renderDisenoToDataUrl(diseno)
    if (!dataUrl) throw new Error('No se pudo renderizar el PDF')
    const { jsPDF } = await import('jspdf')
    const fmt = FORMATOS_TALLER.find(f => f.id === diseno.formato) || FORMATOS_TALLER[0]
    const orientation = fmt.width >= fmt.height ? 'landscape' : 'portrait'
    const pdf = new jsPDF({
      orientation,
      unit: 'px',
      format: [fmt.width, fmt.height]
    })
    pdf.addImage(dataUrl, 'PNG', 0, 0, fmt.width, fmt.height)
    pdf.save(`${safeSlug(diseno?.titulo)}.pdf`)
    return true
  }

  return {
    disenos,
    cargando,
    iniciarEscuchaTaller,
    detenerEscucha,
    guardarDiseno,
    eliminarDiseno,
    exportarPng,
    exportarPdf,
    generarQrConLogo,
    buscarImagenesPublicas
  }
}
