import { useCmdStore } from '../stores/cmdStore'

export function construirMensajeCompraWhatsApp({
  tituloSitio = 'Wanter Atelier',
  items = [],
  total = 0,
  nombreCliente = '',
  notaEntrega = ''
} = {}) {
  const lineas = items.map((item) => {
    const qty = Number(item.cantidad) || 1
    const precio = Number(item.precio) || 0
    const sub = qty * precio
    return `• ${qty}x ${item.titulo} ($${precio.toFixed(2)} c/u) = $${sub.toFixed(2)}`
  })

  const partes = [
    `¡Hola ${tituloSitio}! Quiero finalizar mi compra:`,
    '',
    ...lineas,
    '',
    `Total del pedido: $${Number(total || 0).toFixed(2)}`
  ]

  if (String(nombreCliente || '').trim()) {
    partes.push(`Cliente: ${String(nombreCliente).trim()}`)
  }
  if (String(notaEntrega || '').trim()) {
    partes.push(`Entrega / Nota: ${String(notaEntrega).trim()}`)
  }

  return partes.join('\n')
}

/**
 * Composable para centralizar la lógica de contacto y checkout por WhatsApp.
 * Reutilizable en cualquier componente público o admin.
 */
export function useWhatsApp() {
  const cmdStore = useCmdStore()

  const obtenerTelefonoWhatsApp = () =>
    cmdStore.footerConfig.whatsapp
      ? cmdStore.footerConfig.whatsapp.replace(/\D/g, '')
      : '584121234567'

  const contactarWhatsApp = (producto = null) => {
    const telefono = obtenerTelefonoWhatsApp()

    let mensaje = `¡Hola ${cmdStore.tituloSitio}! Me gustaría consultar información sobre sus productos.`

    if (producto) {
      mensaje = `¡Hola! Estoy interesada en adquirir "${producto.titulo}" ($${Number(producto.precio || 0).toFixed(2)}). ¿Tienen disponibilidad?`
    }

    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`
    window.open(url, '_blank')
    return url
  }

  const finalizarCompraWhatsApp = ({
    items = [],
    total = 0,
    nombreCliente = '',
    notaEntrega = ''
  } = {}) => {
    const telefono = obtenerTelefonoWhatsApp()
    const mensaje = construirMensajeCompraWhatsApp({
      tituloSitio: cmdStore.tituloSitio,
      items,
      total,
      nombreCliente,
      notaEntrega
    })
    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`
    window.open(url, '_blank')
    return url
  }

  return { contactarWhatsApp, finalizarCompraWhatsApp }
}
