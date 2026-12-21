import { describe, it, expect } from 'vitest'
import { validarArchivoImagen } from '../src/composables/useStorage'

describe('validarArchivoImagen', () => {
  it('acepta imágenes JPG, PNG, WEBP y GIF dentro del límite de 5 MB', () => {
    expect(validarArchivoImagen({ type: 'image/jpeg', size: 1024 })).toBe('jpg')
    expect(validarArchivoImagen({ type: 'image/png', size: 2048 })).toBe('png')
    expect(validarArchivoImagen({ type: 'image/webp', size: 4096 })).toBe('webp')
    expect(validarArchivoImagen({ type: 'image/gif', size: 5 * 1024 * 1024 })).toBe('gif')
  })

  it('rechaza archivos que no sean imágenes seguras (SVG, HTML, PDF)', () => {
    expect(() => validarArchivoImagen({ type: 'image/svg+xml', size: 512 })).toThrow(/Formato no permitido/)
    expect(() => validarArchivoImagen({ type: 'text/html', size: 512 })).toThrow(/Formato no permitido/)
    expect(() => validarArchivoImagen({ type: 'application/pdf', size: 512 })).toThrow(/Formato no permitido/)
  })

  it('rechaza archivos vacíos o que superen los 5 MB', () => {
    expect(() => validarArchivoImagen({ type: 'image/png', size: 0 })).toThrow(/límite máximo/)
    expect(() => validarArchivoImagen({ type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toThrow(/límite máximo/)
    expect(() => validarArchivoImagen(null)).toThrow(/Selecciona una imagen/)
  })
})
