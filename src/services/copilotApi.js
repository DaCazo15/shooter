import { supabase, isSupabaseConfigured } from '../config/supabase'
import { isNativeMobile } from '../utils/platform'
import { calcularTotalAbonado, calcularSaldoPendiente } from '../utils/comprobantePedido'

const PRODUCTION_API_ORIGIN = 'https://wanter.dcazorla-0190.workers.dev'
const CLIENT_TIMEOUT_MS = 26000

export function resolveCopilotEndpoint() {
  const configuredOrigin = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
  if (configuredOrigin) return `${configuredOrigin}/api/copilot`
  if (isNativeMobile()) return `${PRODUCTION_API_ORIGIN}/api/copilot`
  return '/api/copilot'
}

export function buildCopilotContextSummary({
  user = {},
  clientes = [],
  catalogo = [],
  materiales = [],
  proveedores = [],
  pedidos = [],
  cuentas = [],
  movimientos = [],
  tareas = []
} = {}) {
  const hoy = new Date().toISOString().slice(0, 10)
  const criticos = materiales.filter(
    (m) => Number(m.cantidad ?? m.stock ?? 0) <= Number(m.stockMinimo ?? 5)
  )
  const pedidosActivos = pedidos.filter((p) => p.estadoTaller !== 'entregado')
  const tareasActivas = tareas.filter((t) => t.estado !== 'completada')

  return {
    businessName: user?.businessName || 'Mi Negocio',
    currencySymbol: user?.currencySymbol || '$',
    summary: {
      perfil: {
        moneda: user?.currency || 'USD',
        whatsappConfigurado: Boolean(user?.whatsapp),
        instagramConfigurado: Boolean(user?.instagram)
      },
      clientes: {
        total: clientes.length,
        muestra: clientes.slice(0, 5).map((c) => c.nombre)
      },
      catalogo: {
        total: catalogo.length,
        destacados: catalogo.filter((p) => p.destacado).slice(0, 4).map((p) => ({
          nombre: p.titulo || p.nombre,
          precio: Number(p.precio) || 0
        }))
      },
      inventario: {
        totalInsumos: materiales.length,
        stockBajoCount: criticos.length,
        stockBajoNombres: criticos.slice(0, 5).map((c) => c.nombre),
        valorEstimado: Number(
          materiales
            .reduce((acc, m) => acc + Number(m.cantidad ?? m.stock ?? 0) * Number(m.costoUnitario || 0), 0)
            .toFixed(2)
        )
      },
      proveedores: {
        total: proveedores.length
      },
      pedidos: {
        total: pedidos.length,
        activos: pedidosActivos.length,
        totalCobrado: Number(pedidos.reduce((acc, p) => acc + calcularTotalAbonado(p), 0).toFixed(2)),
        totalPorCobrar: Number(pedidos.reduce((acc, p) => acc + calcularSaldoPendiente(p), 0).toFixed(2)),
        proximos: pedidosActivos.slice(0, 4).map((p) => ({
          cliente: p.clienteNombre,
          estado: p.estadoTaller,
          entrega: p.fechaEntrega || '',
          pendiente: Number(calcularSaldoPendiente(p).toFixed(2))
        }))
      },
      cuentas: {
        totalCuentas: cuentas.length,
        saldos: cuentas.slice(0, 6).map((c) => ({
          nombre: c.nombre,
          moneda: c.moneda || 'USD',
          saldo: Number(c.saldoActual || 0)
        })),
        movimientosRecientes: movimientos.length
      },
      agenda: {
        hoy,
        pendientesTotal: tareasActivas.length,
        paraHoy: tareasActivas.filter((t) => t.fecha === hoy).slice(0, 5).map((t) => ({
          titulo: t.titulo,
          hora: t.hora || '',
          prioridad: t.prioridad || 'media'
        }))
      }
    }
  }
}

/**
 * Envía el historial de conversación a /api/copilot (Ollama Cloud vía Vercel).
 * Devuelve null si el usuario no tiene sesión cloud o si el backend pide fallback local.
 */
export async function consultarCopilotoRemoto(mensajes, rawContext) {
  if (!isSupabaseConfigured() || !supabase) return null
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null

  const { data } = await supabase.auth.getSession()
  const accessToken = data?.session?.access_token
  if (!accessToken) return null

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS)

  try {
    const response = await fetch(resolveCopilotEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        messages: mensajes.map((m) => ({ role: m.role, content: m.content })),
        context: buildCopilotContextSummary(rawContext)
      }),
      signal: controller.signal
    })

    if (!response.ok) {
      return null
    }

    const payload = await response.json()
    if (!payload?.reply) return null

    return {
      reply: payload.reply,
      model: payload.model || '',
      provider: payload.provider || 'ollama-cloud'
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeoutId)
  }
}
