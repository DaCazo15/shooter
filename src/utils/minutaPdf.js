/**
 * Genera el PDF descargable de una minuta de reunión con el logo de Wanter
 * estampado como marca de agua en la esquina inferior derecha de cada página.
 */
import { exportBlobFile } from './fileExport'

async function cargarLogoWatermarkBase64(logoUrl = '/logo.png', opacity = 0.16) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = logoUrl
    })
    const size = 180
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.clearRect(0, 0, size, size)
    ctx.globalAlpha = opacity
    ctx.drawImage(img, 0, 0, size, size)
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

function estamparWatermarkInferiorDerecha(doc, watermarkDataUrl) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  if (watermarkDataUrl) {
    const logoSize = 26
    doc.addImage(
      watermarkDataUrl,
      'PNG',
      pageWidth - logoSize - 12,
      pageHeight - logoSize - 14,
      logoSize,
      logoSize
    )
  }

  doc.setFontSize(8)
  doc.setTextColor(150, 150, 150)
  doc.text('Wanter Business Studio', pageWidth - 12, pageHeight - 8, { align: 'right' })
  doc.setTextColor(24, 24, 27)
}

export async function generarMinutaPdf({
  titulo = 'Minuta de Reunión',
  fecha = '',
  hora = '',
  duracionTexto = '',
  resumen = '',
  checklist = [],
  transcripcion = '',
  businessName = 'Wanter'
} = {}) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF()
  const watermark = await cargarLogoWatermarkBase64('/logo.png', 0.16)

  const fechaTexto = fecha || new Date().toISOString().slice(0, 10)
  let y = 20

  // Encabezado limpio
  doc.setFontSize(17)
  doc.setTextColor(45, 90, 76)
  doc.text(titulo, 14, y, { maxWidth: 180 })
  y += 10

  doc.setFontSize(9.5)
  doc.setTextColor(100, 110, 115)
  const metaParts = [
    businessName,
    `Fecha: ${fechaTexto}`,
    hora ? `Hora: ${hora}` : '',
    duracionTexto ? `Duración: ${duracionTexto}` : ''
  ].filter(Boolean)
  doc.text(metaParts.join('  |  '), 14, y)
  y += 6

  doc.setDrawColor(220, 220, 214)
  doc.line(14, y, 196, y)
  y += 9

  // Resumen ejecutivo
  doc.setFontSize(11.5)
  doc.setTextColor(24, 24, 27)
  doc.text('Resumen de la reunión', 14, y)
  y += 6

  doc.setFontSize(10)
  doc.setTextColor(65, 65, 70)
  const resumenLines = doc.splitTextToSize(resumen || 'Sin resumen registrado.', 180)
  doc.text(resumenLines, 14, y)
  y += resumenLines.length * 5.2 + 7

  // Acuerdos / Checklist
  if (Array.isArray(checklist) && checklist.length > 0) {
    doc.setFontSize(11.5)
    doc.setTextColor(24, 24, 27)
    doc.text('Acuerdos y Tareas (To-Do)', 14, y)
    y += 7

    doc.setFontSize(10)
    for (const item of checklist) {
      const textoItem = typeof item === 'string' ? item : item?.texto || ''
      const hecho = typeof item === 'object' ? Boolean(item?.hecho) : false
      if (!textoItem) continue

      const prefix = hecho ? '[x] ' : '[ ] '
      const lines = doc.splitTextToSize(`${prefix}${textoItem}`, 176)
      if (y + lines.length * 5.2 > 262) {
        estamparWatermarkInferiorDerecha(doc, watermark)
        doc.addPage()
        y = 20
      }
      doc.setTextColor(hecho ? 120 : 35, hecho ? 125 : 40, hecho ? 120 : 40)
      doc.text(lines, 16, y)
      y += lines.length * 5.2 + 2.5
    }
    y += 4
  }

  // Transcripción / Notas originales (si existe)
  if (transcripcion && String(transcripcion).trim()) {
    if (y > 240) {
      estamparWatermarkInferiorDerecha(doc, watermark)
      doc.addPage()
      y = 20
    }
    doc.setFontSize(11)
    doc.setTextColor(24, 24, 27)
    doc.text('Transcripción / Notas de voz', 14, y)
    y += 6

    doc.setFontSize(9)
    doc.setTextColor(100, 100, 105)
    const transLines = doc.splitTextToSize(String(transcripcion).trim(), 180)
    for (const line of transLines) {
      if (y > 265) {
        estamparWatermarkInferiorDerecha(doc, watermark)
        doc.addPage()
        y = 20
      }
      doc.text(line, 14, y)
      y += 4.6
    }
  }

  estamparWatermarkInferiorDerecha(doc, watermark)

  const slug = String(titulo || 'minuta')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'minuta'

  const fileName = `wanter-minuta-${slug}.pdf`
  const pdfBlob = doc.output('blob')
  await exportBlobFile(pdfBlob, fileName, {
    mimeType: 'application/pdf',
    shareTitle: titulo || 'Minuta Wanter'
  })
  return fileName
}
