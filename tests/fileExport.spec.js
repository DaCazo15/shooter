import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { dataUrlToBlob, exportBlobFile } from '../src/utils/fileExport'

describe('fileExport', () => {
  beforeEach(() => {
    delete window.WanterDownloads
  })

  afterEach(() => {
    delete window.WanterDownloads
    vi.restoreAllMocks()
  })

  it('convierte un dataUrl PNG a Blob válido', () => {
    const blob = dataUrlToBlob('data:image/png;base64,iVBORw0KGgo=')
    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('image/png')
    expect(blob.size).toBeGreaterThan(0)
  })

  it('usa WanterDownloads.saveBase64File en APK nativo Android y devuelve la ruta en Descargas', async () => {
    const saveMock = vi.fn().mockReturnValue(
      JSON.stringify({ ok: true, location: 'Descargas/Wanter/tarjeta.png' })
    )
    window.WanterDownloads = { saveBase64File: saveMock }

    const blob = new Blob(['demo-png'], { type: 'image/png' })
    const res = await exportBlobFile(blob, 'tarjeta.png', { mimeType: 'image/png' })

    expect(saveMock).toHaveBeenCalledTimes(1)
    expect(saveMock.mock.calls[0][0]).toBe('tarjeta.png')
    expect(saveMock.mock.calls[0][1]).toBe('image/png')
    expect(res).toEqual({
      method: 'android_downloads',
      fileName: 'tarjeta.png',
      location: 'Descargas/Wanter/tarjeta.png'
    })
  })

  it('adjunta <a> al DOM y difiere revokeObjectURL al descargar en navegador', async () => {
    const clickSpy = vi.fn()
    const origCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const el = origCreate(tag)
      if (tag === 'a') {
        el.click = clickSpy
      }
      return el
    })
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-url')
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    const blob = new Blob(['pdf-bytes'], { type: 'application/pdf' })
    const res = await exportBlobFile(blob, 'tarjeta.pdf', { mimeType: 'application/pdf' })

    expect(createUrlSpy).toHaveBeenCalledTimes(1)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeSpy).not.toHaveBeenCalled()
    expect(res.method).toBe('browser_download')
  })
})
