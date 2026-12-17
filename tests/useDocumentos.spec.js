import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid', () => ({
  resolverUid: () => 'demo-user-1'
}))

import { useDocumentos } from '../src/composables/useDocumentos'

describe('useDocumentos', () => {
  beforeEach(() => {
    const docs = useDocumentos()
    docs.documentos.value = []
  })

  it('crea, actualiza con bloques/relaciones y elimina documentos', async () => {
    const { documentos, guardarDocumento, eliminarDocumento } = useDocumentos()
    const doc = await guardarDocumento({
      titulo: 'Recetario Velas',
      tipo: 'recetario',
      clienteId: 'cli_1',
      bloques: [{ id: 'b1', tipo: 'h2', texto: 'Cera de soya', hecho: false }]
    })

    expect(documentos.value).toHaveLength(1)
    expect(doc.clienteId).toBe('cli_1')

    await guardarDocumento({ ...doc, titulo: 'Recetario Velas v2' })
    expect(documentos.value[0].titulo).toBe('Recetario Velas v2')

    await eliminarDocumento(doc.id)
    expect(documentos.value).toHaveLength(0)
  })
})
