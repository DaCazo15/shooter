import { test, expect } from '@playwright/test'

test.describe('Flujos E2E completos de Wanter', () => {
  test('1. Onboarding -> Registro Demo -> Dashboard -> Pedidos -> Inventario -> Caja & Sub-tabs', async ({ page }) => {
    test.setTimeout(90000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    // Intro -> Onboarding
    await page.goto('/')
    await expect(page).toHaveURL(/\/intro/)
    await page.getByRole('button', { name: 'Comenzar' }).click()
    await expect(page).toHaveURL(/\/onboarding/, { timeout: 10000 })

    // Recorrer slides del onboarding + elegir rubro Ropa & Calzado
    await page.getByRole('button', { name: /Continuar/i }).click()
    await page.getByRole('button', { name: /Continuar/i }).click()
    await page.getByTestId('niche-card-ropa').click()
    await page.getByRole('button', { name: /Continuar/i }).click()

    await expect(page.getByRole('heading', { name: 'Configura tu marca' })).toBeVisible()
    await page.getByPlaceholder(/Taller Luna|Nombre/i).fill('Taller E2E')
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click()
    await expect(page).toHaveURL(/\/registro/, { timeout: 10000 })

    // Registro en Demo Mode -> Dashboard
    await page.getByPlaceholder('Valeria Pérez').fill('Ana E2E')
    await page.getByPlaceholder('Taller Luna').fill('Taller E2E')
    await page.getByPlaceholder('tu@negocio.com').fill('ana.e2e@wanter.test')
    const passwordInputs = page.locator('input[type="password"]')
    await passwordInputs.nth(0).fill('clave12345')
    await passwordInputs.nth(1).fill('clave12345')
    await page.getByRole('button', { name: /Crear mi cuenta/i }).click()

    await expect(page).toHaveURL(/\/dashboard\/calculadora/)

    // Flujo conversacional de Calculadora: + -> chat completo sin menús -> edición de turno -> catálogo habilitado -> volver al feed
    await page.getByTestId('calc-new-chat-btn').click()
    await expect(page.getByRole('navigation', { name: 'Navegación móvil' })).not.toBeVisible()
    await expect(page.getByTestId('calc-add-catalog-btn')).toBeDisabled()

    await page.getByRole('button', { name: 'Producto único' }).click()
    await page.getByTestId('calc-chat-input').fill('Camisa Lino E2E')
    await page.getByTestId('calc-chat-send-btn').click()
    await page.getByRole('button', { name: '1 unidad' }).click()
    await page.getByTestId('calc-chat-input').fill('10')
    await page.getByTestId('calc-chat-send-btn').click()
    await page.getByRole('button', { name: /Sin extras/i }).click()
    await page.getByRole('button', { name: /50% Ideal/i }).click()

    await expect(page.getByTestId('calc-add-catalog-btn')).toBeEnabled()
    await expect(page.getByTestId('calc-whatsapp-btn')).toBeVisible()

    // Editar margen (turno 5) a 100% y verificar recalculo en KPI
    await page.getByTestId('calc-edit-turn-5').click()
    await page.locator('input[type="text"]').first().fill('100%')
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('$20.00').first()).toBeVisible()

    await page.getByTestId('calc-back-btn').click()
    await expect(page.getByTestId('calc-chat-feed')).toBeVisible()
    await expect(page.getByText('Camisa Lino E2E')).toBeVisible()

    // CMD inicia bloqueado sin teléfono y cédula
    await page.goto('/dashboard/builder')
    await expect(page.getByTestId('cmd-verification-gate')).toBeVisible()

    // Pedidos: crear pedido con 50% de anticipo
    await page.goto('/dashboard/pedidos')
    await expect(page.getByRole('heading', { name: /Pedidos, Abonos/i })).toBeVisible()
    await page.getByRole('button', { name: /Nuevo Pedido/i }).click()
    await page.getByPlaceholder('Laura Méndez').fill('Cliente E2E')
    await page.getByPlaceholder(/Ramo de 12 rosas/i).fill('Ramo 18 rosas satinadas')
    await page.getByPlaceholder('0.00').first().fill('100')
    await page.getByRole('button', { name: 'Usar 50%' }).click()
    await page.getByRole('button', { name: /Guardar Pedido/i }).click()
    await expect(page.getByText('Cliente E2E')).toBeVisible()

    // Clientes: registrar cliente con mismo nombre para cruzar su pedido e historial
    await page.goto('/dashboard/clientes')
    await expect(page.getByRole('heading', { level: 1, name: /Clientes/i })).toBeVisible()
    await page.getByRole('button', { name: /Cliente/i }).first().click()
    await page.getByPlaceholder('Juan', { exact: true }).fill('Cliente')
    await page.getByPlaceholder('Pérez').fill('E2E')
    await page.getByPlaceholder('584120000000').fill('04125550101')
    await page.getByRole('button', { name: /Registrar/i }).first().click()
    await expect(page.getByText('Cliente E2E')).toBeVisible()
    await expect(page.getByText('$100.00').first()).toBeVisible()
    await page.getByRole('button', { name: /Ver historial/i }).click()
    await expect(page.getByText(/Historial de Pedidos/i)).toBeVisible()
    await page.getByRole('button', { name: /Cerrar historial/i }).click()

    // Inventario: verificar título dinámico y crear material
    await page.goto('/dashboard/inventario')
    await expect(page.getByRole('heading', { level: 1, name: /Inventario/i })).toBeVisible()
    await page.getByRole('button', { name: /Proveedores/i }).click()
    await expect(page.getByRole('heading', { level: 1, name: /Proveedores/i })).toBeVisible()
    await page.getByRole('button', { name: /Inventario/i }).click()
    await expect(page.getByRole('heading', { level: 1, name: /Inventario/i })).toBeVisible()
    await page.getByRole('button', { name: /Insumo/i }).first().click()
    await page.getByPlaceholder('Resina Epóxica, Cinta Rosa').fill('Cinta Satinada E2E')
    await page.getByRole('button', { name: /Guardar en Inventario/i }).click()
    await expect(page.getByText('Cinta Satinada E2E')).toBeVisible()

    // Cuentas: verificar lazy tabs POS Rápido y Contabilidad & Reportes
    await page.goto('/dashboard/cuentas')
    await expect(page.getByRole('heading', { name: /Caja & Cuentas Multimoneda/i })).toBeVisible()
    await expect(page.getByText('Caja Principal USD')).toBeVisible()

    await page.getByRole('button', { name: /POS Rápido/i }).click()
    await expect(page.getByPlaceholder(/escanear código de barras/i)).toBeVisible()

    await page.getByRole('button', { name: /Contabilidad & Reportes/i }).click()
    await expect(page.getByRole('button', { name: /Balance Mensual/i })).toBeVisible()

    // Agenda: calendario compacto + tab To-Do -> grabadora de reunión -> minuta + botón PDF
    await page.goto('/dashboard/agenda')
    await expect(page.getByRole('heading', { name: /Agenda, Calendario & Tablero/i })).toBeVisible()
    await page.getByRole('button', { name: /To-Do/i }).click()
    await page.getByTestId('agenda-record-btn').click()
    await page.getByTestId('recorder-transcript-input').fill('Cotizar 10 cajas mañana a las 3 pm. Comprar cinta satinada.')
    await page.getByTestId('recorder-stop-btn').click()
    await expect(page.getByTestId('recorder-minuta-result')).toBeVisible()
    await expect(page.getByTestId('recorder-download-pdf-btn')).toBeVisible()

    expect(errors).toEqual([])
  })

  test('2. Builder: elegir Ecommerce -> agregar al carrito en tienda pública -> finalizar compra por WhatsApp', async ({ page }) => {
    // Login directo en Demo Mode
    await page.goto('/login')
    await page.getByPlaceholder('tu@negocio.com').fill('demo@wanter.test')
    await page.getByPlaceholder('••••••••').fill('demo1234')
    await page.getByRole('button', { name: /Entrar a Wanter/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/calculadora/)

    // Abrir Builder: primero verificar teléfono + cédula (V, J, E) para desbloquear CMD
    await page.goto('/dashboard/builder')
    await expect(page.getByTestId('cmd-verification-gate')).toBeVisible()
    await page.getByTestId('cmd-gate-phone').fill('+584149998877')
    await page.getByTestId('cmd-gate-doc-type-J').click()
    await page.getByTestId('cmd-gate-doc-number').fill('40123456')
    await page.getByTestId('cmd-gate-submit').click()

    await expect(page.getByRole('heading', { name: /Constructor de Sitio Web/i })).toBeVisible()
    await page.getByTestId('cmd-left-btn').click()
    await expect(page.getByTestId('cmd-left-sidebar')).toBeVisible()
    await page.getByPlaceholder('Wanter Atelier').fill('Atelier E2E')
    await page.getByTestId('site-mode-ecommerce').click()
    await page.getByRole('button', { name: /Ver Preview/i }).click()
    await expect(page.getByTestId('whatsapp-missing-alert')).toBeVisible()

    // Configurar WhatsApp en Footer (abre sidebar derecho) y publicar cambios
    await page.getByRole('button', { name: /Configurar WhatsApp/i }).click()
    await expect(page.getByTestId('cmd-right-inspector')).toBeVisible()
    await page.getByPlaceholder('https://wa.me/...').fill('+584149998877')
    await page.getByRole('button', { name: /Listo · Ver en preview/i }).click()
    await expect(page.getByTestId('whatsapp-missing-alert')).toHaveCount(0)

    await page.getByRole('button', { name: /Publicar Cambios/i }).click()
    await expect(page.getByText(/Configuración publicada/i)).toBeVisible()

    // Ir a la tienda pública e interceptar window.open para validar link de WhatsApp
    await page.goto('/web/wanter')
    await page.evaluate(() => {
      window.__openedUrls = []
      window.open = (url) => {
        window.__openedUrls.push(url)
        return null
      }
    })

    await expect(page.getByTestId('navbar-cart-btn')).toBeVisible()
    // Elegir variante Plateado en primer producto y agregar ambos productos
    await page.getByRole('button', { name: 'Plateado' }).click()
    const addButtons = page.getByTestId('add-to-cart-btn')
    await expect(addButtons.first()).toBeVisible()
    await addButtons.nth(0).click()
    await addButtons.nth(0).click()

    await expect(page.getByTestId('navbar-cart-count')).toHaveText('2')
    await expect(page.getByTestId('floating-cart-bar')).toBeVisible()
    await page.getByTestId('floating-cart-bar').getByRole('button').click()

    const drawer = page.getByTestId('public-cart-drawer')
    await expect(drawer).toBeVisible()
    await expect(drawer.getByText('Opción: Plateado')).toBeVisible()
    await drawer.getByPlaceholder('Tu nombre (opcional)').fill('María López')
    await drawer.getByPlaceholder('Dirección o nota de entrega (opcional)').fill('Retiro en taller')
    await drawer.getByTestId('checkout-whatsapp-btn').click()

    await expect(drawer.getByTestId('web-order-created-banner')).toBeVisible()

    const openedUrls = await page.evaluate(() => window.__openedUrls)
    expect(openedUrls.length).toBe(1)
    expect(openedUrls[0]).toContain('https://wa.me/584149998877')
    const decoded = decodeURIComponent(openedUrls[0])
    expect(decoded).toContain('#WNT-')
    expect(decoded).toContain('Pulsera Perlas Naturales [Plateado]')
    expect(decoded).toContain('Vela Aromática Vainilla [Vainilla]')
    expect(decoded).toContain('$25.00')
    expect(decoded).toContain('María López')

    // Verificar que el pedido entró automáticamente en Pedidos como "Web · Por confirmar"
    await page.goto('/dashboard/pedidos')
    await expect(page.getByText('María López')).toBeVisible()
    await expect(page.getByText('Web · Por confirmar')).toBeVisible()
    await page.getByRole('button', { name: /Confirmar pedido/i }).first().click()
    await expect(page.getByText('Web · Por confirmar')).toHaveCount(0)

    // Cambiar de vuelta a Landing Page y verificar que no aparece el carrito
    await page.goto('/dashboard/builder')
    await page.getByTestId('cmd-left-btn').click()
    await page.getByTestId('site-mode-landing').click()
    await page.getByRole('button', { name: /Ver Preview/i }).click()
    await page.getByRole('button', { name: /Publicar Cambios/i }).click()

    await page.goto('/web/wanter')
    await expect(page.getByTestId('navbar-cart-btn')).toHaveCount(0)
    await expect(page.getByTestId('floating-cart-bar')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Pedir/i }).first()).toBeVisible()
  })

  test('3. Taller: sidebars deslizables, mesa centrada y auto-scroll suave al soltar controles', async ({ page }) => {
    await page.goto('/login')
    await page.getByPlaceholder('tu@negocio.com').fill('demo@wanter.test')
    await page.getByPlaceholder('••••••••').fill('demo1234')
    await page.getByRole('button', { name: /Entrar a Wanter/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/calculadora/)

    await page.goto('/dashboard/taller')
    await expect(page.getByTestId('taller-back-btn')).toBeVisible()
    await expect(page.getByText(/Taller · Estudio de Imágenes/i)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Guardar$/i })).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Navegación móvil' })).toHaveCount(0)

    // Espiar scrollIntoView sobre la mesa de trabajo
    await page.evaluate(() => {
      window.__scrollIntoViewCalls = 0
      const orig = Element.prototype.scrollIntoView
      Element.prototype.scrollIntoView = function (opts) {
        window.__scrollIntoViewCalls += 1
        return orig.call(this, opts)
      }
    })

    // Sidebars inician ocultos y Capa no aparece si no hay elemento seleccionado
    const toolsBtn = page.getByTestId('taller-tools-btn')
    await expect(toolsBtn).toBeVisible()
    await expect(page.getByTestId('taller-tools-sidebar')).toHaveCount(0)
    await expect(page.getByTestId('taller-layer-btn')).toHaveCount(0)

    // Abrir sidebar izquierdo de Herramientas y añadir elemento -> se auto-cierra y hace scroll
    await toolsBtn.click()
    await expect(page.getByTestId('taller-tools-sidebar')).toBeVisible()

    await page.getByRole('button', { name: /Texto$/ }).click()
    await expect(page.getByTestId('taller-tools-sidebar')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.__scrollIntoViewCalls)).toBeGreaterThanOrEqual(1)

    // Ahora hay un elemento seleccionado -> aparece botón derecho Capa y abre el sidebar derecho
    const layerBtn = page.getByTestId('taller-layer-btn')
    await expect(layerBtn).toBeVisible()
    await layerBtn.click()
    await expect(page.getByTestId('taller-layer-sidebar')).toBeVisible()

    // Slider de tamaño: input continuo NO cierra ni dispara scroll; al soltar (change) SÍ cierra y dispara scroll
    const beforeRange = await page.evaluate(() => window.__scrollIntoViewCalls)
    const sizeSlider = page.getByTestId('taller-layer-sidebar').locator('input[type="range"]').first()
    await sizeSlider.dispatchEvent('input', { target: { value: '36' } })
    const duringRange = await page.evaluate(() => window.__scrollIntoViewCalls)
    expect(duringRange).toBe(beforeRange)
    await expect(page.getByTestId('taller-layer-sidebar')).toBeVisible()

    await sizeSlider.dispatchEvent('change')
    await expect(page.getByTestId('taller-layer-sidebar')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.__scrollIntoViewCalls)).toBe(beforeRange + 1)
  })
})
