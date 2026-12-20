import { calcularSaldoPendiente } from './comprobantePedido'

const normalizePhone = (phone) => String(phone || '').replace(/\D/g, '').slice(-10)
const normalizeText = (text) => String(text || '').trim().toLowerCase()

/**
 * Cruza la lista de clientes con los pedidos reales para obtener historial,
 * gasto acumulado y saldo pendiente por cliente sin duplicar columnas en BD.
 */
export function enriquecerClientesConPedidos(clientes = [], pedidos = []) {
  return clientes.map((cliente) => {
    const fullName = normalizeText(`${cliente.nombre || ''} ${cliente.apellido || ''}`)
    const firstName = normalizeText(cliente.nombre || '')
    const phoneKey = normalizePhone(cliente.telefono)

    const pedidosCliente = pedidos.filter((p) => {
      const pedPhone = normalizePhone(p.clienteTelefono)
      const pedName = normalizeText(p.clienteNombre)
      if (phoneKey && pedPhone && pedPhone === phoneKey) return true
      if (fullName && pedName === fullName) return true
      if (firstName && !cliente.apellido && pedName === firstName) return true
      return false
    })

    const totalGastado = pedidosCliente.reduce((acc, p) => acc + (Number(p.total) || 0), 0)
    const saldoPendiente = pedidosCliente.reduce(
      (acc, p) => acc + calcularSaldoPendiente(p),
      0
    )

    return {
      ...cliente,
      pedidosCliente,
      totalPedidosReales: Math.max(pedidosCliente.length, Number(cliente.cantidadPedidos) || 0),
      totalGastado,
      saldoPendiente
    }
  })
}
