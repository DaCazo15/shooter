export const AGENDA_ESTADOS = [
  { id: 'pendiente', label: 'Pendiente', badgeClass: 'bg-gray-100 text-gray-700' },
  { id: 'en_curso', label: 'En curso', badgeClass: 'bg-brand-accent-soft text-brand-accent' },
  { id: 'completada', label: 'Completada', badgeClass: 'bg-emerald-50 text-emerald-700' }
]

export const AGENDA_PRIORIDADES = [
  { id: 'baja', label: 'Baja', dotClass: 'bg-gray-400', badgeClass: 'bg-gray-100 text-gray-600' },
  { id: 'media', label: 'Media', dotClass: 'bg-amber-500', badgeClass: 'bg-amber-50 text-amber-700' },
  { id: 'alta', label: 'Alta', dotClass: 'bg-rose-500', badgeClass: 'bg-rose-50 text-rose-700' }
]

export const AGENDA_ETIQUETAS = [
  { id: 'general', label: 'General', icon: 'bi-check2-circle' },
  { id: 'pedido', label: 'Pedido', icon: 'bi-bag-check' },
  { id: 'compra', label: 'Insumos', icon: 'bi-box-seam' },
  { id: 'contenido', label: 'Contenido', icon: 'bi-camera' },
  { id: 'entrega', label: 'Entrega', icon: 'bi-truck' },
  { id: 'pago', label: 'Cobro / Pago', icon: 'bi-cash-coin' }
]

export const RECORDATORIO_OPCIONES = [
  { value: null, label: 'Sin recordatorio' },
  { value: 0, label: 'A la hora exacta' },
  { value: 15, label: '15 minutos antes' },
  { value: 60, label: '1 hora antes' },
  { value: 1440, label: '1 día antes' }
]

export const DIAS_SEMANA_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]
