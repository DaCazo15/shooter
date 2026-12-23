import { exportBlobFile } from './fileExport'

/**
 * Utilidades para generar comprobantes y cotizaciones (WhatsApp + Tarjeta PNG)
 */

export function calcularTotalAbonado(pedido) {
  if (!pedido || !Array.isArray(pedido.abonos)) return 0
  return pedido.abonos.reduce((acc, a) => acc + (Number(a.monto) || 0), 0)
}

export function calcularSaldoPendiente(pedido) {
  const total = Number(pedido?.total) || 0
  const abonado = calcularTotalAbonado(pedido)
  return Math.max(0, total - abonado)
}

export function generarTextoComprobantePedido(pedido, nombreMarca = 'Wanter') {
  const total = Number(pedido.total) || 0
  const abonado = calcularTotalAbonado(pedido)
  const pendiente = Math.max(0, total - abonado)
  const porcentaje = total > 0 ? Math.min(100, Math.round((abonado / total) * 100)) : 0

  const estados = {
    pendiente: 'Pendiente por iniciar',
    en_proceso: 'En taller / Producción',
    listo: 'Listo para entrega',
    entregado: 'Entregado'
  }

  const lineas = [
    `✨ *Comprobante de Pedido — ${nombreMarca}*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `👤 *Cliente:* ${pedido.clienteNombre || 'Cliente'}`,
    `🛍️ *Detalle:* ${pedido.descripcion || 'Pedido personalizado'}`,
    `🛠️ *Estado:* ${estados[pedido.estadoTaller] || 'En proceso'}`
  ]

  if (pedido.fechaEntrega) {
    lineas.push(`📅 *Entrega estimada:* ${pedido.fechaEntrega}`)
  }

  lineas.push(
    `━━━━━━━━━━━━━━━━━━━━`,
    `💵 *Total del pedido:* $${total.toFixed(2)}`,
    `✅ *Total abonado (${porcentaje}%):* $${abonado.toFixed(2)}`,
    pendiente > 0
      ? `⏳ *Saldo pendiente:* $${pendiente.toFixed(2)}`
      : `🎉 *Estado de pago:* ¡Pagado en su totalidad!`,
    ``,
    `¡Gracias por confiar en nuestro taller! 🙌`
  )

  return lineas.join('\n')
}

export function generarTextoCotizacionCalculadora({
  nombreProyecto = 'Pieza personalizada',
  cantidadProduccion = 1,
  pvpSugeridoUnitario = 0,
  facturacionTotalLote = 0,
  nombreMarca = 'Wanter',
  symbol = '$'
}) {
  const cant = Number(cantidadProduccion) || 1
  const unit = Number(pvpSugeridoUnitario) || 0
  const total = Number(facturacionTotalLote) || unit * cant
  const anticipo50 = total * 0.5

  return [
    `📋 *Cotización — ${nombreMarca}*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🎨 *Trabajo:* ${nombreProyecto}`,
    `📦 *Cantidad:* ${cant} ${cant === 1 ? 'unidad' : 'unidades'}`,
    `💲 *Precio unitario:* ${symbol}${unit.toFixed(2)}`,
    `💵 *Total estimado:* ${symbol}${total.toFixed(2)}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🤝 *Reserva con el 50% de anticipo:* ${symbol}${anticipo50.toFixed(2)}`,
    `⏳ *Restante al entregar:* ${symbol}${(total - anticipo50).toFixed(2)}`,
    ``,
    `¿Confirmamos tu pedido para agendarlo en taller? ✨`
  ].join('\n')
}

export function abrirWhatsAppTexto(telefono = '', mensaje = '') {
  const digits = String(telefono || '').replace(/\D/g, '')
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/'
  window.open(`${base}?text=${encodeURIComponent(mensaje)}`, '_blank')
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export async function compartirODescargarComprobantePng(pedido, nombreMarca = 'Wanter') {
  const canvas = document.createElement('canvas')
  canvas.width = 760
  canvas.height = 880
  const ctx = canvas.getContext('2d')

  const total = Number(pedido.total) || 0
  const abonado = calcularTotalAbonado(pedido)
  const pendiente = Math.max(0, total - abonado)
  const porcentaje = total > 0 ? Math.min(100, Math.round((abonado / total) * 100)) : 0

  // Fondo papel hueso
  ctx.fillStyle = '#F9F9F6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Cabecera tinta
  ctx.fillStyle = '#18181B'
  ctx.fillRect(0, 0, canvas.width, 175)

  ctx.fillStyle = '#A7C7BC'
  ctx.font = 'bold 20px sans-serif'
  ctx.fillText('COMPROBANTE DE PEDIDO', 48, 66)

  ctx.fillStyle = '#F9F9F6'
  ctx.font = 'bold 38px Georgia, serif'
  ctx.fillText(nombreMarca, 48, 118)

  ctx.fillStyle = '#D4D4D8'
  ctx.font = '18px sans-serif'
  ctx.fillText(`Emitido el ${new Date().toLocaleDateString('es-VE')}`, 48, 148)

  // Tarjeta principal blanca
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, 40, 205, 680, 620, 24)
  ctx.fill()
  ctx.strokeStyle = '#E5E5DF'
  ctx.lineWidth = 2
  ctx.stroke()

  // Datos cliente y detalle
  ctx.fillStyle = '#71717A'
  ctx.font = 'bold 16px sans-serif'
  ctx.fillText('CLIENTE', 72, 260)

  ctx.fillStyle = '#18181B'
  ctx.font = 'bold 28px sans-serif'
  ctx.fillText(pedido.clienteNombre || 'Cliente', 72, 296)

  ctx.fillStyle = '#71717A'
  ctx.font = 'bold 16px sans-serif'
  ctx.fillText('DETALLE DEL TRABAJO', 72, 355)

  ctx.fillStyle = '#27272A'
  ctx.font = '22px sans-serif'
  const desc = (pedido.descripcion || 'Pedido personalizado').slice(0, 56)
  ctx.fillText(desc, 72, 390)

  if (pedido.fechaEntrega) {
    ctx.fillStyle = '#2D5A4C'
    ctx.font = 'bold 19px sans-serif'
    ctx.fillText(`Entrega estimada: ${pedido.fechaEntrega}`, 72, 432)
  }

  // Barra de progreso de pago
  ctx.fillStyle = '#F2F1EC'
  roundRect(ctx, 72, 475, 616, 22, 11)
  ctx.fill()

  ctx.fillStyle = '#2D5A4C'
  const fillWidth = Math.max(22, Math.round((616 * porcentaje) / 100))
  if (porcentaje > 0) {
    roundRect(ctx, 72, 475, fillWidth, 22, 11)
    ctx.fill()
  }

  ctx.fillStyle = '#18181B'
  ctx.font = 'bold 18px sans-serif'
  ctx.fillText(`Progreso de pago: ${porcentaje}%`, 72, 528)

  // Resumen financiero
  ctx.fillStyle = '#F9F9F6'
  roundRect(ctx, 72, 560, 616, 190, 18)
  ctx.fill()

  const drawRow = (label, val, y, color = '#18181B') => {
    ctx.fillStyle = '#52525B'
    ctx.font = '22px sans-serif'
    ctx.fillText(label, 100, y)
    ctx.fillStyle = color
    ctx.font = 'bold 26px sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(val, 660, y)
    ctx.textAlign = 'left'
  }

  drawRow('Total del pedido:', `$${total.toFixed(2)}`, 612)
  drawRow('Total abonado:', `$${abonado.toFixed(2)}`, 665, '#2D5A4C')
  drawRow('Saldo pendiente:', `$${pendiente.toFixed(2)}`, 720, pendiente > 0 ? '#C96A3B' : '#2D5A4C')

  ctx.fillStyle = '#71717A'
  ctx.font = '16px sans-serif'
  ctx.fillText('Generado con Wanter · Gracias por apoyar el trabajo artesanal', 72, 795)

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return

  const fileName = `comprobante-${(pedido.clienteNombre || 'pedido').toLowerCase().replace(/\s+/g, '-')}.png`
  const file = new File([blob], fileName, { type: 'image/png' })

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `Comprobante - ${nombreMarca}`,
        text: generarTextoComprobantePedido(pedido, nombreMarca),
        files: [file]
      })
      return
    } catch {
      // Si el usuario cancela share o falla, cae a descarga directa
    }
  }

  await exportBlobFile(blob, fileName, {
    mimeType: 'image/png',
    shareTitle: `Comprobante - ${nombreMarca}`,
    shareText: generarTextoComprobantePedido(pedido, nombreMarca)
  })
}
