import { describe, it, expect, beforeEach } from 'vitest'
import { useTaller, TALLER_DRAFT_KEY } from '../src/composables/useTaller'
import {
  crearElementoBase,
  generarPlantillasTaller
} from '../src/components/features/taller/tallerConstants'

describe('useTaller', () => {
  beforeEach(() => {
    localStorage.removeItem(TALLER_DRAFT_KEY)
  })

  it('genera plantillas iniciales con el nombre del negocio y elementos válidos', () => {
    const plantillas = generarPlantillasTaller('Atelier Sol')
    expect(plantillas.length).toBeGreaterThanOrEqual(4)
    expect(JSON.stringify(plantillas[0])).toContain('Atelier Sol')

    const badge = crearElementoBase('badge', { contenido: 'PROMO' })
    expect(badge.tipo).toBe('badge')
    expect(badge.contenido).toBe('PROMO')
  })

  it('persiste y limpia el borrador activo en localStorage sin base de datos', () => {
    const taller = useTaller()
    expect(taller.cargarBorradorLocal()).toBeNull()

    const guardado = taller.guardarBorradorLocal({
      titulo: 'Tarjeta Navidad',
      formato: 'post',
      fondoColor: '#2D5A4C',
      fondoGradiente: '',
      elementos: [crearElementoBase('titulo', { contenido: 'Feliz Navidad' })]
    })

    expect(guardado).toBe(true)
    const cargado = taller.cargarBorradorLocal()
    expect(cargado?.titulo).toBe('Tarjeta Navidad')
    expect(cargado?.elementos).toHaveLength(1)

    taller.limpiarBorradorLocal()
    expect(taller.cargarBorradorLocal()).toBeNull()
  })
})
