export const SUSCRIPCION_PLANES = [
  {
    id: 'basico',
    nombre: 'Básico',
    precioMensual: 0,
    precioAnual: 0,
    badge: 'Base',
    destacado: false,
    descripcion: 'Esencial para iniciar tu tienda y pedidos.',
    incluye: [
      'Hasta 25 productos en catálogo',
      'Pedidos, clientes y caja básica',
      'Web y Linktree en *.wanterz.com',
      'Modo offline operativo'
    ]
  },
  {
    id: 'medio',
    nombre: 'Medio',
    precioMensual: 12,
    precioAnual: 115,
    badge: 'Recomendado',
    destacado: true,
    descripcion: 'IA completa, inventario y ventas sin límites.',
    incluye: [
      'Catálogo ilimitado con reserva de stock',
      'Calculadora guiada y auditoría IA',
      'Wanter AI, Minutas PDF y Taller PNG/PDF',
      'Caja multimoneda, CxP y POS'
    ]
  },
  {
    id: 'personalizado',
    nombre: 'Personalizado',
    precioMensual: 29,
    precioAnual: 280,
    badge: 'Avanzado',
    destacado: false,
    descripcion: 'Mayor capacidad y soporte prioritario 1 a 1.',
    incluye: [
      'Todo lo del Plan Medio sin límites',
      'Consultas ampliadas de Wanter AI',
      'Configuración asistida y respaldos',
      'Soporte directo 1 a 1 y módulos v2'
    ]
  }
]

export const PASARELA_METODOS = [
  {
    id: 'binance_pay',
    brand: 'binance',
    proveedor: 'Binance Pay',
    nombre: 'Binance Pay',
    subtitulo: 'Pago rápido en USDT desde la app o QR'
  },
  {
    id: 'okx_pay',
    brand: 'okx',
    proveedor: 'OKX Pay',
    nombre: 'OKX Pay',
    subtitulo: 'Billetera OKX · Pago directo en USDT'
  },
  {
    id: 'visa',
    brand: 'visa',
    proveedor: 'Visa',
    nombre: 'Visa',
    subtitulo: 'Tarjeta Binance, OKX, débito o crédito'
  }
]

export function getPlanById(planId = 'basico') {
  return SUSCRIPCION_PLANES.find((p) => p.id === String(planId).toLowerCase()) || SUSCRIPCION_PLANES[0]
}
