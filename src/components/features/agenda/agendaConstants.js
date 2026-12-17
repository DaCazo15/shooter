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

export const RECURRENCIA_OPCIONES = [
  { value: 'ninguna', label: 'No se repite' },
  { value: 'diaria', label: 'Todos los días' },
  { value: 'semanal', label: 'Cada semana (mismo día, ej. cada lunes)' },
  { value: 'mensual', label: 'Cada mes (mismo día del mes)' }
]

export const HORAS_DIA = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`)

export const TIPOS_DOCUMENTO = [
  { id: 'nota', label: 'Nota libre', icon: 'bi-journal-text' },
  { id: 'sop', label: 'SOP del Taller', icon: 'bi-diagram-3' },
  { id: 'recetario', label: 'Recetario / Ficha', icon: 'bi-book' },
  { id: 'acuerdo', label: 'Acuerdo / Pedido', icon: 'bi-file-earmark-check' }
]

export const TIPOS_BLOQUE = [
  { id: 'h2', label: 'Encabezado', icon: 'bi-type-h2' },
  { id: 'parrafo', label: 'Párrafo', icon: 'bi-text-paragraph' },
  { id: 'lista', label: 'Lista', icon: 'bi-list-ul' },
  { id: 'checklist', label: 'Checklist', icon: 'bi-check2-square' },
  { id: 'callout', label: 'Destacado / Tip', icon: 'bi-lightbulb' },
  { id: 'separador', label: 'Separador', icon: 'bi-hr' }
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
