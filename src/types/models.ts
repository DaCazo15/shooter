export type EstadoTaller = 'pendiente' | 'en_proceso' | 'listo' | 'entregado'

export type Moneda = 'USD' | 'VES' | 'EUR' | 'COP' | 'MXN'

export interface UserProfile {
  uid: string
  email: string
  displayName: string
  businessName: string
  bio: string
  phone: string
  currency: Moneda | string
  currencySymbol: string
  avatarUrl: string
  instagram: string
  whatsapp: string
}

export interface AbonoPedido {
  id: string
  monto: number
  fecha: string
  nota: string
  cuentaId?: string
}

export interface Pedido {
  id: string
  clienteNombre: string
  clienteTelefono: string
  descripcion: string
  total: number
  abonos: AbonoPedido[]
  estadoTaller: EstadoTaller
  fechaEntrega: string
  fechaCreacion: string
}

export interface Cuenta {
  id: string
  uid: string
  nombre: string
  moneda: Moneda | string
  saldoInicial: number
  saldoActual: number
}

export interface MovimientoCaja {
  id: string
  cuentaId: string
  cuentaNombre: string
  moneda: string
  tipo: 'ingreso' | 'egreso'
  monto: number
  concepto: string
  categoria: string
  fecha: string
}
