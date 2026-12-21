import { describe, it, expect } from 'vitest'
import {
  normalizarCategoriaCatalogo,
  getSubcategoriasPorCategoria
} from '../src/data/catalogoCategories'

describe('catalogoCategories', () => {
  it('retorna subcategorías dependientes para Ropa & Calzado, Repostería y Cocina', () => {
    const ropaSubs = getSubcategoriasPorCategoria('Ropa & Calzado')
    expect(ropaSubs).toEqual(
      expect.arrayContaining(['Franelas', 'Pantalones', 'Bermudas', 'Vestidos', 'Zapatos', 'Sandalias', 'Tacones', 'Cholas', 'Medias'])
    )

    const reposteriaSubs = getSubcategoriasPorCategoria('Repostería & Pastelería')
    expect(reposteriaSubs).toContain('Tortas')
    expect(reposteriaSubs).not.toContain('Franelas')

    const cocinaSubs = getSubcategoriasPorCategoria('Cocina & Gastronomía')
    expect(cocinaSubs).toContain('Almuerzos & Platos')
    expect(cocinaSubs).not.toContain('Tortas')
  })

  it('normaliza categorías heredadas sin perder subcategorías', () => {
    expect(normalizarCategoriaCatalogo('Repostería & Gourmet')).toBe('Repostería & Pastelería')
    expect(normalizarCategoriaCatalogo('Bisutería')).toBe('Joyería & Bisutería')
    expect(getSubcategoriasPorCategoria('Repostería & Gourmet')).toContain('Cupcakes')
  })
})
