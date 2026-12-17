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
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Moderna)' },
  { id: 'Playfair Display', label: 'Playfair Display (Editorial)' },
  { id: 'Montserrat', label: 'Montserrat (Geométrica)' },
  { id: 'Lora', label: 'Lora (Clásica)' },
  { id: 'Bebas Neue', label: 'Bebas Neue (Impacto)' },
  { id: 'Dancing Script', label: 'Dancing Script (Manuscrita)' },
  { id: 'Space Mono', label: 'Space Mono (Técnica)' }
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

export const TIPOS_RECORTE = [
  { id: 'rect', label: 'Rectangular / Libre' },
  { id: 'circle', label: 'Circular' },
  { id: 'diamond', label: 'Rombo' },
  { id: 'arch', label: 'Arco' }
]

export const STICKERS_SVG = [
  {
    id: 'estrella',
    label: 'Estrella',
    viewBox: '0 0 24 24',
    path: 'M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z'
  },
  {
    id: 'corazon',
    label: 'Corazón',
    viewBox: '0 0 24 24',
    path: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'
  },
  {
    id: 'destello',
    label: 'Destello',
    viewBox: '0 0 24 24',
    path: 'M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z'
  },
  {
    id: 'sello',
    label: 'Sello Calidad',
    viewBox: '0 0 24 24',
    path: 'M12 1l3 2.5 3.8-.5 1.1 3.7 3.3 2-1.2 3.6 1.2 3.6-3.3 2-1.1 3.7-3.8-.5L12 23l-3-2.5-3.8.5-1.1-3.7-3.3-2 1.2-3.6-1.2-3.6 3.3-2 1.1-3.7 3.8.5L12 1zm-1.2 14.5l5.4-5.4-1.4-1.4-4 4-1.8-1.8-1.4 1.4 3.2 3.2z'
  },
  {
    id: 'regalo',
    label: 'Regalo',
    viewBox: '0 0 24 24',
    path: 'M20 7h-2.18A3 3 0 0 0 12 4.35 3 3 0 0 0 6.18 7H4a2 2 0 0 0-2 2v3h9V7h2v5h9V9a2 2 0 0 0-2-2zM11 14H3v6a2 2 0 0 0 2 2h6v-8zm2 0v8h6a2 2 0 0 0 2-2v-6h-8z'
  },
  {
    id: 'corona',
    label: 'Corona VIP',
    viewBox: '0 0 24 24',
    path: 'M3 18h18v2H3v-2zm0-2L1 6l6 5 5-7 5 7 6-5-2 10H3z'
  },
  {
    id: 'bolsa',
    label: 'Bolsa Shop',
    viewBox: '0 0 24 24',
    path: 'M18 6h-2a4 4 0 0 0-8 0H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zm-6-2a2 2 0 0 1 2 2h-4a2 2 0 0 1 2-2zm4 8h-8v-2h8v2z'
  },
  {
    id: 'flecha',
    label: 'Flecha Promo',
    viewBox: '0 0 24 24',
    path: 'M13 5l7 7-7 7v-4H4v-6h9V5z'
  },
  {
    id: 'rayo',
    label: 'Oferta Flash',
    viewBox: '0 0 24 24',
    path: 'M13 2L4 14h6l-1 8 9-12h-6l1-8z'
  },
  {
    id: 'etiqueta',
    label: 'Etiqueta',
    viewBox: '0 0 24 24',
    path: 'M21.41 11.58l-9-9A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 .59 1.42l9 9a2 2 0 0 0 2.82 0l7-7a2 2 0 0 0 0-2.84zM6.5 8A1.5 1.5 0 1 1 8 6.5 1.5 1.5 0 0 1 6.5 8z'
  },
  {
    id: 'envio',
    label: 'Envío',
    viewBox: '0 0 24 24',
    path: 'M20 8h-3V4H3a2 2 0 0 0-2 2v11h2a3 3 0 0 0 6 0h6a3 3 0 0 0 6 0h2v-5l-3-4zM6 18.5A1.5 1.5 0 1 1 7.5 17 1.5 1.5 0 0 1 6 18.5zm12 0A1.5 1.5 0 1 1 19.5 17 1.5 1.5 0 0 1 18 18.5zM17 12V9.5h2.5l1.96 2.5H17z'
  },
  {
    id: 'check',
    label: 'Verificado',
    viewBox: '0 0 24 24',
    path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-1.2 14.5l-4.2-4.2 1.4-1.4 2.8 2.8 5.8-5.8 1.4 1.4-7.2 7.2z'
  }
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
    flipX: false,
    flipY: false,
    cropShape: 'rect',
    cropTop: 0,
    cropRight: 0,
    cropBottom: 0,
    cropLeft: 0,
    contenido: '',
    fontSize: 22,
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 'bold',
    color: '#18181B',
    bgColor: 'transparent',
    borderRadius: 12,
    align: 'center',
    src: '',
    stickerId: '',
    qrData: '',
    points: [],
    strokeWidth: 4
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
      borderRadius: 12,
      bgColor: '#F2F1EC',
      ...overrides
    }
  }

  if (tipo === 'sticker') {
    return {
      ...base,
      x: 38,
      y: 38,
      width: 22,
      height: 22,
      color: '#C96A3B',
      stickerId: overrides.stickerId || 'estrella',
      borderRadius: 0,
      ...overrides
    }
  }

  if (tipo === 'qr') {
    return {
      ...base,
      x: 32,
      y: 32,
      width: 36,
      height: 36,
      borderRadius: 14,
      bgColor: '#FFFFFF',
      ...overrides
    }
  }

  if (tipo === 'trazo') {
    return {
      ...base,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      color: '#C96A3B',
      strokeWidth: 4,
      borderRadius: 0,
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
