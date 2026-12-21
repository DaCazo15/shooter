import { describe, it, expect, vi, beforeEach } from 'vitest'

const rpcMock = vi.fn()

vi.mock('../src/config/supabase', () => ({
  supabase: {
    rpc: (...args) => rpcMock(...args)
  }
}))

import { useBusinessNameCheck } from '../src/composables/useBusinessNameCheck'

describe('useBusinessNameCheck', () => {
  beforeEach(() => {
    rpcMock.mockReset()
  })

  it('consulta RPC de Supabase y devuelve disponibilidad y 3 sugerencias únicas si existe', async () => {
    rpcMock.mockResolvedValueOnce({
      data: {
        available: false,
        slug: 'taller-luna',
        reason: 'taken',
        suggestions: ['Taller Luna09', 'Taller Luna0t', 'Taller Luna19']
      },
      error: null
    })

    const { verificarAhora, available, suggestions } = useBusinessNameCheck()
    const res = await verificarAhora('Taller Luna')

    expect(rpcMock).toHaveBeenCalledWith('verificar_nombre_empresa', {
      p_nombre: 'Taller Luna',
      p_exclude_uid: null
    })
    expect(res.available).toBe(false)
    expect(available.value).toBe(false)
    expect(suggestions.value).toEqual(['Taller Luna09', 'Taller Luna0t', 'Taller Luna19'])
  })

  it('marca disponible cuando no existe ninguna empresa similar', async () => {
    rpcMock.mockResolvedValueOnce({
      data: {
        available: true,
        slug: 'estudio-aurora',
        reason: 'ok',
        suggestions: []
      },
      error: null
    })

    const { verificarAhora, available, suggestions } = useBusinessNameCheck({
      getExcludeUid: () => 'uid-123'
    })
    await verificarAhora('Estudio Aurora')

    expect(rpcMock).toHaveBeenCalledWith('verificar_nombre_empresa', {
      p_nombre: 'Estudio Aurora',
      p_exclude_uid: 'uid-123'
    })
    expect(available.value).toBe(true)
    expect(suggestions.value).toEqual([])
  })
})
