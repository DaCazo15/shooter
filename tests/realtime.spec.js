import { describe, it, expect } from 'vitest'
import { uniqueChannelName } from '../src/utils/realtime'

describe('uniqueChannelName', () => {
  it('genera nombres distintos por cada instancia para evitar colisiones Realtime', () => {
    const ch1 = uniqueChannelName('clientes', 'user-1')
    const ch2 = uniqueChannelName('clientes', 'user-1')
    expect(ch1).not.toBe(ch2)
    expect(ch1.startsWith('clientes_user-1_')).toBe(true)
  })
})
