export const FORMATOS_TALLER = [
  { id: 'post', label: 'Post IG (1:1)', width: 1080, height: 1080, ratio: '1 / 1' },
  { id: 'story', label: 'Story / Estado (9:16)', width: 1080, height: 1920, ratio: '9 / 16' },
  { id: 'tarjeta', label: 'Tarjeta Marca (3:2)', width: 1200, height: 800, ratio: '3 / 2' },
  { id: 'etiqueta', label: 'Etiqueta (4:3)', width: 1000, height: 750, ratio: '4 / 3' }
]

export const FONDOS_TALLER = [
  { id: 'papel', label: 'Papel Crema', color: '#F9F9F6', gradiente: '' },
  { id: 'bosque', label: 'Verde Bosque', color: '#2D5A4C', gradiente: '' },
  { id: 'terracota', label: 'Terracota', color: '#C96A3B', gradiente: '' },
  { id: 'tinta', label: 'Tinta Oscura', color: '#18181B', gradiente: '' },
  { id: 'menta', label: 'Menta Suave', color: '#EBF3F0', gradiente: '' },
  { id: 'durazno', label: 'Arena Cálida', color: '#FDF2EC', gradiente: '' },
  {
    id: 'grad-bosque',
    label: 'Degradado Bosque',
    color: '#2D5A4C',
    gradiente: 'linear-gradient(135deg, #2D5A4C 0%, #18181B 100%)'
  },
  {
    id: 'grad-atardecer',
    label: 'Degradado Terracota',
    color: '#C96A3B',
    gradiente: 'linear-gradient(135deg, #C96A3B 0%, #C5A059 100%)'
  }
]

export const FUENTES_TALLER = [
  { id: 'Plus Jakarta Sans', label: 'Moderna (Sans)' },
  { id: 'Playfair Display', label: 'Editorial (Serif)' },
  { id: 'monospace', label: 'Monospace' }
]

export const COLORES_RAPIDOS = [
  '#18181B',
  '#FFFFFF',
  '#2D5A4C',
  '#C96A3B',
  '#C5A059',
  '#EBF3F0',
  '#FDF2EC',
  '#6B7280'
]

export function crearElementoBase(tipo, overrides = {}) {
  const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const base = {
    id,
    tipo,
    x: 15,
    y: 20,
    width: 70,
    height: 14,
    rotation: 0,
    opacity: 100,
    contenido: '',
    fontSize: 22,
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 'bold',
    color: '#18181B',
    bgColor: 'transparent',
    borderRadius: 12,
    align: 'center',
    src: ''
  }

  if (tipo === 'titulo') {
    return {
      ...base,
      tipo: 'texto',
      contenido: 'Título de tu pieza',
      fontSize: 28,
      fontFamily: 'Playfair Display',
      height: 16,
      ...overrides
    }
  }

  if (tipo === 'texto') {
    return {
      ...base,
      contenido: 'Escribe aquí tu mensaje o precio',
      fontSize: 16,
      fontWeight: 'normal',
      height: 12,
      ...overrides
    }
  }

  if (tipo === 'badge') {
    return {
      ...base,
      contenido: 'NUEVO · $25',
      x: 28,
      y: 72,
      width: 44,
      height: 10,
      fontSize: 14,
      color: '#FFFFFF',
      bgColor: '#C96A3B',
      borderRadius: 99,
      ...overrides
    }
  }

  if (tipo === 'circulo') {
    return {
      ...base,
      tipo: 'forma',
      x: 32,
      y: 30,
      width: 36,
      height: 36,
      bgColor: '#EBF3F0',
      borderRadius: 999,
      ...overrides
    }
  }

  if (tipo === 'forma') {
    return {
      ...base,
      x: 12,
      y: 12,
      width: 76,
      height: 76,
      bgColor: '#FFFFFF',
      borderRadius: 20,
      ...overrides
    }
  }

  if (tipo === 'imagen') {
    return {
      ...base,
      x: 22,
      y: 22,
      width: 56,
      height: 44,
      borderRadius: 18,
      bgColor: '#F2F1EC',
      ...overrides
    }
  }

  return { ...base, ...overrides }
}

export function generarPlantillasTaller(businessName = 'Mi Negocio') {
  return [
    {
      key: 'nuevo-ingreso',
      titulo: 'Nuevo Ingreso Catálogo',
      formato: 'post',
      fondoColor: '#F9F9F6',
      fondoGradiente: '',
      elementos: [
        crearElementoBase('forma', {
          x: 7,
          y: 7,
          width: 86,
          height: 86,
          bgColor: '#FFFFFF',
          borderRadius: 24
        }),
        crearElementoBase('badge', {
          contenido: 'NUEVA COLECCIÓN',
          x: 25,
          y: 13,
          width: 50,
          height: 9,
          bgColor: '#2D5A4C',
          color: '#FFFFFF',
          fontSize: 12
        }),
        crearElementoBase('titulo', {
          contenido: 'Edición Artesanal',
          x: 12,
          y: 30,
          width: 76,
          height: 20,
          fontSize: 30,
          color: '#18181B'
        }),
        crearElementoBase('texto', {
          contenido: 'Hecho a mano con detalles únicos. Escríbenos para apartar el tuyo.',
          x: 14,
          y: 52,
          width: 72,
          height: 15,
          fontSize: 14,
          color: '#52525B'
        }),
        crearElementoBase('badge', {
          contenido: `${businessName} · $24`,
          x: 24,
          y: 75,
          width: 52,
          height: 10,
          bgColor: '#C96A3B',
          color: '#FFFFFF',
          fontSize: 14
        })
      ]
    },
    {
      key: 'gracias-compra',
      titulo: 'Gracias por tu Compra',
      formato: 'tarjeta',
      fondoColor: '#2D5A4C',
      fondoGradiente: 'linear-gradient(135deg, #2D5A4C 0%, #18181B 100%)',
      elementos: [
        crearElementoBase('forma', {
          x: 6,
          y: 8,
          width: 88,
          height: 84,
          bgColor: '#F9F9F6',
          borderRadius: 22
        }),
        crearElementoBase('titulo', {
          contenido: '¡Gracias por elegirnos!',
          x: 12,
          y: 22,
          width: 76,
          height: 22,
          fontSize: 28,
          color: '#2D5A4C'
        }),
        crearElementoBase('texto', {
          contenido: 'Cada pieza lleva dedicación y cuidado. Etiquétanos cuando recibas tu pedido.',
          x: 16,
          y: 48,
          width: 68,
          height: 18,
          fontSize: 14,
          color: '#27272A'
        }),
        crearElementoBase('badge', {
          contenido: businessName.toUpperCase(),
          x: 28,
          y: 74,
          width: 44,
          height: 11,
          bgColor: '#C5A059',
          color: '#18181B',
          fontSize: 13
        })
      ]
    },
    {
      key: 'promo-flash',
      titulo: 'Estado Promo WhatsApp',
      formato: 'story',
      fondoColor: '#18181B',
      fondoGradiente: 'linear-gradient(135deg, #C96A3B 0%, #C5A059 100%)',
      elementos: [
        crearElementoBase('badge', {
          contenido: 'SOLO POR HOY',
          x: 22,
          y: 16,
          width: 56,
          height: 7,
          bgColor: '#18181B',
          color: '#FFFFFF',
          fontSize: 14
        }),
        crearElementoBase('titulo', {
          contenido: '20% OFF en Todo el Taller',
          x: 10,
          y: 34,
          width: 80,
          height: 20,
          fontSize: 32,
          color: '#FFFFFF'
        }),
        crearElementoBase('texto', {
          contenido: 'Desliza o responde este estado para pedir tu catálogo actualizado.',
          x: 12,
          y: 62,
          width: 76,
          height: 14,
          fontSize: 16,
          color: '#FDF2EC'
        }),
        crearElementoBase('badge', {
          contenido: businessName,
          x: 24,
          y: 82,
          width: 52,
          height: 7,
          bgColor: '#FFFFFF',
          color: '#18181B',
          fontSize: 14
        })
      ]
    },
    {
      key: 'etiqueta-empaque',
      titulo: 'Etiqueta de Empaque',
      formato: 'etiqueta',
      fondoColor: '#FDF2EC',
      fondoGradiente: '',
      elementos: [
        crearElementoBase('forma', {
          x: 8,
          y: 10,
          width: 84,
          height: 80,
          bgColor: '#FFFFFF',
          borderRadius: 18
        }),
        crearElementoBase('titulo', {
          contenido: businessName,
          x: 14,
          y: 22,
          width: 72,
          height: 20,
          fontSize: 28,
          color: '#18181B'
        }),
        crearElementoBase('texto', {
          contenido: 'Producto Hecho con Amor · Manejar con cuidado',
          x: 14,
          y: 50,
          width: 72,
          height: 16,
          fontSize: 14,
          color: '#71717A'
        }),
        crearElementoBase('badge', {
          contenido: 'CALIDAD GARANTIZADA',
          x: 22,
          y: 72,
          width: 56,
          height: 11,
          bgColor: '#2D5A4C',
          color: '#FFFFFF',
          fontSize: 12
        })
      ]
    }
  ]
}
