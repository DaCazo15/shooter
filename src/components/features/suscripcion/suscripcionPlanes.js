export const SUSCRIPCION_PLANES = [
  {
    id: 'basico',
    nombre: 'Básico',
    etiqueta: 'Ideal para iniciar',
    precioMensual: 0,
    precioAnual: 0,
    badge: 'Plan base',
    destacado: false,
    descripcion: 'Herramientas esenciales para organizar tus primeros pedidos, clientes y catálogo.',
    incluye: [
      'Hasta 25 productos en catálogo web',
      'Registro de pedidos, clientes y caja básica',
      'Tienda web y Linktree en *.wanterz.com',
      'Modo offline operativo en campo',
      'Soporte comunitario'
    ]
  },
  {
    id: 'medio',
    nombre: 'Medio',
    etiqueta: 'Recomendado',
    precioMensual: 12,
    precioAnual: 115,
    badge: 'Más popular',
    destacado: true,
    descripcion: 'Automatización con IA, inventario multimoneda y herramientas completas para crecer.',
    incluye: [
      'Catálogo ilimitado con variantes y reserva de stock',
      'Calculadora de costos guiada + auditoría IA',
      'Wanter AI (Asesor estratégico) y Minutas IA en PDF',
      'Caja multimoneda, CxP a proveedores y POS',
      'Taller de tarjetas con exportación PNG / PDF'
    ]
  },
  {
    id: 'personalizado',
    nombre: 'Personalizado',
    etiqueta: 'A la medida',
    precioMensual: 29,
    precioAnual: 280,
    badge: 'Negocio avanzado',
    destacado: false,
    descripcion: 'Capacidad extendida, acompañamiento prioritario y personalización avanzada.',
    incluye: [
      'Todo lo incluido en el Plan Medio sin límites',
      'Consultas ampliadas de Wanter AI y transcripción',
      'Configuración asistida de tienda y catálogo',
      'Respaldos prioritarios y soporte directo 1 a 1',
      'Acceso anticipado a integraciones y módulos v2'
    ]
  }
]

export const PASARELA_METODOS = [
  {
    id: 'binance_pay',
    proveedor: 'Binance',
    tipo: 'wallet',
    nombre: 'Binance Pay (USDT)',
    subtitulo: 'Pago directo con QR o App Binance sin comisiones bancarias',
    icono: 'bi-currency-bitcoin',
    disponible: true
  },
  {
    id: 'okx_pay',
    proveedor: 'OKX',
    tipo: 'wallet',
    nombre: 'OKX Pay / USDT',
    subtitulo: 'Pago instantáneo desde tu billetera OKX Pay o red compatible',
    icono: 'bi-wallet2',
    disponible: true
  },
  {
    id: 'crypto_cards',
    proveedor: 'Binance / OKX',
    tipo: 'card',
    nombre: 'Tarjeta Binance / OKX (Visa o Mastercard)',
    subtitulo: 'Paga con tu tarjeta Visa/Mastercard vinculada a Binance u OKX',
    icono: 'bi-credit-card-2-front-fill',
    disponible: true
  }
]

export function getPlanById(planId = 'basico') {
  return SUSCRIPCION_PLANES.find((p) => p.id === String(planId).toLowerCase()) || SUSCRIPCION_PLANES[0]
}
