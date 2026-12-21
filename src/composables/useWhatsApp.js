import { computed } from 'vue'
import { useCmdStore } from '../stores/cmdStore'
import { useAuthStore } from '../stores/authStore'

const DEMO_FALLBACK_PHONE = '584121234567'

export function extraerDigitosWhatsApp(valor = '') {
  return String(valor || '').replace(/\D/g, '')
}

export function construirMensajeCompraWhatsApp({
  items = [],
  total = 0,
  codigoPedido = '',
  nombreCliente = '',
  notaEntrega = ''
} = {}) {
  const lineas = items.map((item) => {
    const qty = Number(item.cantidad) || 1
    const precio = Number(item.precio) || 0
    const sub = qty * precio
    const varianteTxt = item.variante ? ` [${item.variante}]` : ''
    return `• ${qty}x ${item.titulo}${varianteTxt} ($${precio.toFixed(2)} c/u) = $${sub.toFixed(2)}`
  })

  const encabezado = codigoPedido
    ? `¡Hola!, me gustaría finalizar mi compra (Pedido #${codigoPedido}):`
    : '¡Hola!, me gustaría finalizar mi compra:'

  const partes = [
    encabezado,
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
 * Hereda el número configurado en Footer o en el perfil del emprendedor.
 */
export function useWhatsApp() {
  const cmdStore = useCmdStore()
  const authStore = useAuthStore()

  const whatsappReal = computed(() => {
    const enFooter = extraerDigitosWhatsApp(cmdStore.footerConfig?.whatsapp)
    if (enFooter) return enFooter
    const enPerfil = extraerDigitosWhatsApp(authStore.user?.whatsapp)
    return enPerfil || ''
  })

  const whatsappConfigurado = computed(() => Boolean(whatsappReal.value))

  const obtenerTelefonoWhatsApp = () => whatsappReal.value || DEMO_FALLBACK_PHONE

  const contactarWhatsApp = (producto = null) => {
    const telefono = obtenerTelefonoWhatsApp()
    const rawTitulo = String(cmdStore.footerConfig?.nombreMarca || cmdStore.tituloSitio || '').trim()
    const nombreComercio =
      rawTitulo && rawTitulo !== 'Wanter Atelier'
        ? rawTitulo
        : String(authStore.user?.businessName || 'tu tienda').trim()

    let mensaje = `¡Hola ${nombreComercio}! Me gustaría consultar información sobre sus productos.`

    if (producto) {
      mensaje = `¡Hola ${nombreComercio}! Estoy interesada en adquirir "${producto.titulo}" ($${Number(producto.precio || 0).toFixed(2)}). ¿Tienen disponibilidad?`
    }

    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`
    window.open(url, '_blank')
    return url
  }

  const finalizarCompraWhatsApp = ({
    items = [],
    total = 0,
    codigoPedido = '',
    nombreCliente = '',
    notaEntrega = ''
  } = {}) => {
    const telefono = obtenerTelefonoWhatsApp()
    const mensaje = construirMensajeCompraWhatsApp({
      tituloSitio: cmdStore.tituloSitio,
      items,
      total,
      codigoPedido,
      nombreCliente,
      notaEntrega
    })
    const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`
    window.open(url, '_blank')
    return url
  }

  return {
    whatsappConfigurado,
    whatsappReal,
    contactarWhatsApp,
    finalizarCompraWhatsApp
  }
}
