import { describe, it, expect, vi } from 'vitest'
import { isChunkLoadError, recoverFromChunkError } from '../src/utils/chunkRecovery'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value))
  }
}

describe('chunkRecovery', () => {
  it('detecta errores de importación dinámica de módulos obsoletos', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://wanter.vercel.app/assets/OnboardingView-_onWJQBa.js'
        )
      )
    ).toBe(true)

    expect(
      isChunkLoadError(
        new Error('Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html"')
      )
    ).toBe(true)

    expect(isChunkLoadError(new Error('Error de red genérico'))).toBe(false)
  })

  it('recarga una vez hacia la ruta destino y bloquea bucles dentro de la ventana de enfriamiento', () => {
    const storage = createMemoryStorage()
    const redirect = vi.fn()

    expect(recoverFromChunkError('/onboarding', { now: 1000, storage, redirect })).toBe(true)
    expect(redirect).toHaveBeenCalledWith('/onboarding')

    expect(recoverFromChunkError('/onboarding', { now: 5000, storage, redirect })).toBe(false)
    expect(redirect).toHaveBeenCalledTimes(1)

    expect(recoverFromChunkError('/onboarding', { now: 20000, storage, redirect })).toBe(true)
    expect(redirect).toHaveBeenCalledTimes(2)
  })
})
