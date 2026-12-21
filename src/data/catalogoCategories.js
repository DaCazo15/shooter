export const CATALOGO_CATEGORIES = [
  {
    nombre: 'Ropa & Calzado',
    subcategorias: [
      'Franelas',
      'Pantalones',
      'Bermudas',
      'Vestidos',
      'Suéteres',
      'Zapatos',
      'Sandalias',
      'Tacones',
      'Cholas',
      'Medias',
      'Accesorios textiles',
      'Otro'
    ]
  },
  {
    nombre: 'Repostería & Pastelería',
    subcategorias: [
      'Tortas',
      'Cupcakes',
      'Galletas',
      'Postres fríos',
      'Panes & Masas',
      'Donas & Alfajores',
      'Mesas de dulces',
      'Catering dulce',
      'Otro'
    ]
  },
  {
    nombre: 'Cocina & Gastronomía',
    subcategorias: [
      'Almuerzos & Platos',
      'Comida rápida',
      'Empanadas & Tequeños',
      'Ensaladas & Bowls',
      'Salsas & Aderezos',
      'Bebidas & Jugos',
      'Congelados',
      'Catering salado',
      'Otro'
    ]
  },
  {
    nombre: 'Papelería & Regalos',
    subcategorias: [
      'Cajas sorpresa',
      'Arreglos florales',
      'Anchetas',
      'Papelería creativa',
      'Tarjetas & Etiquetas',
      'Bolsas de regalo',
      'Agendas & Cuadernos',
      'Otro'
    ]
  },
  {
    nombre: 'Joyería & Bisutería',
    subcategorias: [
      'Pulseras',
      'Collares',
      'Aretes / Zarcillos',
      'Anillos',
      'Tobilleras',
      'Llaveros',
      'Sets / Combos',
      'Otro'
    ]
  },
  {
    nombre: 'Bolsos & Accesorios',
    subcategorias: [
      'Bolsos & Carteras',
      'Morrales',
      'Neceseres / Cartucheras',
      'Billeteras',
      'Cinturones',
      'Gorras & Sombreros',
      'Otro'
    ]
  },
  {
    nombre: 'Hogar & Decoración',
    subcategorias: [
      'Velas aromáticas',
      'Difusores',
      'Cuadros & Láminas',
      'Cojines & Textiles',
      'Cerámica & Macetas',
      'Organizadores',
      'Otro'
    ]
  },
  {
    nombre: 'Belleza & Cuidado Personal',
    subcategorias: [
      'Jabones artesanales',
      'Cremas & Bálsamos',
      'Cuidado capilar',
      'Maquillaje',
      'Perfumería',
      'Kits Spa',
      'Otro'
    ]
  },
  {
    nombre: 'General',
    subcategorias: [
      'Producto terminado',
      'Servicio',
      'Combo / Pack',
      'Personalizado',
      'Otro'
    ]
  }
]

const LEGACY_CATEGORY_MAP = {
  'repostería & gourmet': 'Repostería & Pastelería',
  'reposteria & gourmet': 'Repostería & Pastelería',
  'reposteria & pasteleria': 'Repostería & Pastelería',
  'bisutería': 'Joyería & Bisutería',
  'bisuteria': 'Joyería & Bisutería',
  velas: 'Hogar & Decoración',
  cocina: 'Cocina & Gastronomía'
}

export const CATEGORIAS_NOMBRES = CATALOGO_CATEGORIES.map((c) => c.nombre)

export function normalizarCategoriaCatalogo(raw = '') {
  const clean = String(raw || '').trim()
  if (!clean) return 'General'
  const exact = CATALOGO_CATEGORIES.find((c) => c.nombre.toLowerCase() === clean.toLowerCase())
  if (exact) return exact.nombre
  return LEGACY_CATEGORY_MAP[clean.toLowerCase()] || clean
}

export function getSubcategoriasPorCategoria(categoria = '') {
  const normalized = normalizarCategoriaCatalogo(categoria)
  const found = CATALOGO_CATEGORIES.find((c) => c.nombre.toLowerCase() === normalized.toLowerCase())
  return found ? found.subcategorias : ['General', 'Otro']
}
