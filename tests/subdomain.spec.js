import { describe, it, expect, afterEach, vi } from 'vitest'
import {
  sanitizeBusinessName,
  generarSubdominioEmpresa,
  buildPublicStoreLinks,
  getHostnameSubdomain,
  getHostnameSubdomainInfo
} from '../src/utils/subdomain'

describe('subdomain utilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('permite solo letras, números y espacios al limpiar nombre de empresa', () => {
    expect(sanitizeBusinessName('Taller Luna #1! @2026-_')).toBe('Taller Luna 1 2026')
    expect(sanitizeBusinessName('Café  &  Piñata  24', { trim: true })).toBe('Café Piñata 24')
    expect(sanitizeBusinessName('   Mi   Marca ')).toBe('Mi Marca ')
  })

  it('genera subdominios automáticos cambiando espacios por guiones', () => {
    expect(generarSubdominioEmpresa('Taller Luna 1')).toBe('taller-luna-1')
    expect(generarSubdominioEmpresa('Café & Piñata 24')).toBe('cafe-pinata-24')
    expect(generarSubdominioEmpresa('taller-luna-1')).toBe('taller-luna-1')
  })

  it('construye enlaces automáticos web y linktree en wanterz.com', () => {
    const links = buildPublicStoreLinks('Taller Luna 1')
    expect(links.slug).toBe('taller-luna-1')
    expect(links.webHost).toBe('taller-luna-1.wanterz.com')
    expect(links.linktreeHost).toBe('taller-luna-1-link.wanterz.com')
    expect(links.webUrl).toBe('https://taller-luna-1.wanterz.com')
    expect(links.linktreeUrl).toBe('https://taller-luna-1-link.wanterz.com')
  })

  it('detecta dominio principal, tienda web y linktree por subdominio', () => {
    vi.stubGlobal('window', { location: { hostname: 'wanterz.com' } })
    expect(getHostnameSubdomainInfo()).toBeNull()
    expect(getHostnameSubdomain()).toBeNull()

    vi.stubGlobal('window', { location: { hostname: 'www.wanterz.com' } })
    expect(getHostnameSubdomainInfo()).toBeNull()

    vi.stubGlobal('window', { location: { hostname: 'wanter.dcazorla-0190.workers.dev' } })
    expect(getHostnameSubdomainInfo()).toBeNull()

    vi.stubGlobal('window', { location: { hostname: 'taller-luna.wanterz.com' } })
    expect(getHostnameSubdomainInfo()).toEqual({ subdominio: 'taller-luna', mode: 'web' })
    expect(getHostnameSubdomain()).toBe('taller-luna')

    vi.stubGlobal('window', { location: { hostname: 'taller-luna-link.wanterz.com' } })
    expect(getHostnameSubdomainInfo()).toEqual({ subdominio: 'taller-luna', mode: 'linktree' })
    expect(getHostnameSubdomain()).toBe('taller-luna')

    vi.stubGlobal('window', { location: { hostname: 'mi-tienda-link.localhost' } })
    expect(getHostnameSubdomainInfo()).toEqual({ subdominio: 'mi-tienda', mode: 'linktree' })
  })
})
