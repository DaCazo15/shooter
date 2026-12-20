export const DOCUMENT_TYPES = [
  { codigo: 'V', nombre: 'V · Venezolano / Personal' },
  { codigo: 'J', nombre: 'J · Jurídico / Empresa' },
  { codigo: 'E', nombre: 'E · Extranjero' }
]

export const NICHE_OPTIONS = [
  {
    id: 'ropa',
    titulo: 'Ropa & Calzado',
    descripcion: 'Prendas, tallas, lotes al mayor o personalización.',
    imagen: '/images/3d/niche-ropa.jpg',
    icono: 'bi-bag-heart-fill',
    colorBadge: 'bg-zinc-800 text-emerald-300 border-zinc-700',
    categoriaCatalogo: 'Ropa & Calzado',
    calculadora: {
      nombreProyecto: 'Blusa Lino / Franela',
      cantidadProduccion: 12,
      margenGanancia: 50,
      horasTrabajo: 0,
      precioHora: 0,
      costoEmpaqueEnvio: 0.4,
      items: [
        {
          id: 101,
          nombre: 'Lote de prendas (docena)',
          tipo: 'paquete',
          precioPaquete: 120,
          unidadesPaquete: 12,
          cantidadUso: 1,
          costoFijoLote: 0,
          costoFijoUnidad: 0
        },
        {
          id: 102,
          nombre: 'Flete o envío de mercancía',
          tipo: 'lote',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: 18,
          costoFijoUnidad: 0
        }
      ]
    }
  },
  {
    id: 'regalos',
    titulo: 'Detalles & Regalos',
    descripcion: 'Cajas, arreglos florales, papelería y sorpresas.',
    imagen: '/images/3d/niche-regalos.jpg',
    icono: 'bi-gift-fill',
    colorBadge: 'bg-zinc-800 text-emerald-300 border-zinc-700',
    categoriaCatalogo: 'Papelería & Regalos',
    calculadora: {
      nombreProyecto: 'Caja Regalo Especial',
      cantidadProduccion: 10,
      margenGanancia: 50,
      horasTrabajo: 2,
      precioHora: 4,
      costoEmpaqueEnvio: 0.5,
      items: [
        {
          id: 201,
          nombre: 'Rollo de cinta satinada',
          tipo: 'paquete',
          precioPaquete: 7.5,
          unidadesPaquete: 20,
          cantidadUso: 4,
          costoFijoLote: 0,
          costoFijoUnidad: 0
        },
        {
          id: 202,
          nombre: 'Caja kraft rígida',
          tipo: 'unidad',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: 0,
          costoFijoUnidad: 1.8
        }
      ]
    }
  },
  {
    id: 'bisuteria',
    titulo: 'Bisutería & Accesorios',
    descripcion: 'Pulseras, collares, anillos, bolsos y dijes.',
    imagen: '/images/3d/niche-bisuteria.jpg',
    icono: 'bi-gem',
    colorBadge: 'bg-zinc-800 text-emerald-300 border-zinc-700',
    categoriaCatalogo: 'Joyería & Bisutería',
    calculadora: {
      nombreProyecto: 'Pulsera Perlas Naturales',
      cantidadProduccion: 10,
      margenGanancia: 60,
      horasTrabajo: 2.5,
      precioHora: 4,
      costoEmpaqueEnvio: 0.35,
      items: [
        {
          id: 301,
          nombre: 'Bolsa de perlas (100 uds)',
          tipo: 'paquete',
          precioPaquete: 4,
          unidadesPaquete: 100,
          cantidadUso: 22,
          costoFijoLote: 0,
          costoFijoUnidad: 0
        },
        {
          id: 302,
          nombre: 'Dije acero inoxidable',
          tipo: 'unidad',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: 0,
          costoFijoUnidad: 1.2
        }
      ]
    }
  },
  {
    id: 'reposteria',
    titulo: 'Repostería & Gourmet',
    descripcion: 'Tortas, cupcakes, galletas, postres y catering.',
    imagen: '/images/3d/niche-reposteria.jpg',
    icono: 'bi-cake2-fill',
    colorBadge: 'bg-zinc-800 text-emerald-300 border-zinc-700',
    categoriaCatalogo: 'Repostería & Gourmet',
    calculadora: {
      nombreProyecto: 'Caja Cupcakes x6',
      cantidadProduccion: 12,
      margenGanancia: 50,
      horasTrabajo: 3,
      precioHora: 4,
      costoEmpaqueEnvio: 0.6,
      items: [
        {
          id: 401,
          nombre: 'Harina / mezcla base (g)',
          tipo: 'paquete',
          precioPaquete: 2.4,
          unidadesPaquete: 1000,
          cantidadUso: 250,
          costoFijoLote: 0,
          costoFijoUnidad: 0
        },
        {
          id: 402,
          nombre: 'Domo o caja exhibidora',
          tipo: 'unidad',
          precioPaquete: 0,
          unidadesPaquete: 1,
          cantidadUso: 1,
          costoFijoLote: 0,
          costoFijoUnidad: 1.1
        }
      ]
    }
  }
]

export function getNichePreset(nicheId) {
  return NICHE_OPTIONS.find(n => n.id === nicheId) || null
}
