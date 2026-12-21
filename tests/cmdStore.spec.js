import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

import { useCmdStore } from '../src/stores/cmdStore'

describe('cmdStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('aplica preset de tema sincronizando vitrina, cinta, cta y linktree', () => {
    const cmdStore = useCmdStore()
    expect(cmdStore.temaId).toBe('botanico')

    cmdStore.aplicarTemaPreset('terracota')

    expect(cmdStore.temaId).toBe('terracota')
    expect(cmdStore.linktree.colorBoton).toBe('#B55D3D')
    expect(cmdStore.linktree.colorFondo).toBe('#1E1B18')

    const cinta = cmdStore.bloquesWeb.find(b => b.id === 'cinta')
    const cta = cmdStore.bloquesWeb.find(b => b.id === 'cta')
    expect(cinta.contenido.bgColor).toBe('#1E1B18')
    expect(cta.contenido.fondoColor).toBe('#F3EDE4')
  })

  it('reordena bloques web actualizando su orden', () => {
    const cmdStore = useCmdStore()
    const firstId = cmdStore.bloquesWeb[0].id
    const secondId = cmdStore.bloquesWeb[1].id

    cmdStore.moverBloqueWeb(0, 1)

    expect(cmdStore.bloquesWeb[0].id).toBe(secondId)
    expect(cmdStore.bloquesWeb[1].id).toBe(firstId)
    expect(cmdStore.bloquesWeb[0].orden).toBe(1)
    expect(cmdStore.bloquesWeb[1].orden).toBe(2)
  })

  it('permite cambiar entre modo landing y ecommerce', () => {
    const cmdStore = useCmdStore()
    expect(cmdStore.tipoSitio).toBe('landing')

    cmdStore.cambiarTipoSitio('ecommerce')
    expect(cmdStore.tipoSitio).toBe('ecommerce')

    cmdStore.cambiarTipoSitio('landing')
    expect(cmdStore.tipoSitio).toBe('landing')
  })

  it('genera subdominio automático sin caracteres especiales al actualizar nombre de empresa', () => {
    const cmdStore = useCmdStore()
    cmdStore.actualizarNombreEmpresa('Bazar Luna #99!')

    expect(cmdStore.tituloSitio).toBe('Bazar Luna 99')
    expect(cmdStore.subdominio).toBe('bazar-luna-99')
  })
})
