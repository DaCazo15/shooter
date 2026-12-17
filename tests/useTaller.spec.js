import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid', () => ({
  resolverUid: () => 'demo-user-1'
}))

import { useTaller } from '../src/composables/useTaller'
import {
  crearElementoBase,
  generarPlantillasTaller
} from '../src/components/features/taller/tallerConstants'

describe('useTaller', () => {
  beforeEach(() => {
    const taller = useTaller()
    taller.disenos.value = []
  })

  it('genera plantillas iniciales con el nombre del negocio y elementos válidos', () => {
    const plantillas = generarPlantillasTaller('Atelier Sol')
    expect(plantillas.length).toBeGreaterThanOrEqual(4)
    expect(JSON.stringify(plantillas[0])).toContain('Atelier Sol')

    const badge = crearElementoBase('badge', { contenido: 'PROMO' })
    expect(badge.tipo).toBe('badge')
    expect(badge.contenido).toBe('PROMO')
  })

  it('guarda, actualiza y elimina diseños en el taller', async () => {
    const taller = useTaller()
    const guardado = await taller.guardarDiseno({
      titulo: 'Tarjeta Navidad',
      formato: 'post',
      fondoColor: '#2D5A4C',
      elementos: [crearElementoBase('titulo', { contenido: 'Feliz Navidad' })]
    })

    expect(taller.disenos.value).toHaveLength(1)
    expect(guardado.titulo).toBe('Tarjeta Navidad')

    await taller.guardarDiseno({ ...guardado, titulo: 'Tarjeta Año Nuevo' })
    expect(taller.disenos.value[0].titulo).toBe('Tarjeta Año Nuevo')

    await taller.eliminarDiseno(guardado.id)
    expect(taller.disenos.value).toHaveLength(0)
  })
})
