import { ref, computed } from 'vue'
import { neuralCopilot } from '../services/tfCopilot/model'
import { generarConsejoConversacional } from '../services/tfCopilot/adviceEngine'
import { consultarCopilotoRemoto } from '../services/copilotApi'
import { useAuthStore } from '../stores/authStore'
import { useClientes } from './useClientes'
import { useCatalogo } from './useCatalogo'
import { useInventario } from './useInventario'
import { useProveedores } from './useProveedores'
import { usePedidos } from './usePedidos'
import { useCuentas } from './useCuentas'
import { useAgenda } from './useAgenda'

/**
 * Composable para Wanter Copilot.
 * Clasificación de intención local (Bag-of-Words + Levenshtein) con respuestas
 * basadas en los datos reales del negocio en el cliente.
 */
export function useCopiloto() {
  const authStore = useAuthStore()
  const { clientes, obtenerClientes } = useClientes()
  const { catalogo, iniciarEscuchaCatalogo } = useCatalogo()
  const { materiales, obtenerMateriales } = useInventario()
  const { proveedores, obtenerProveedores } = useProveedores()
  const { pedidos, iniciarEscuchaPedidos, detenerEscucha: detenerEscuchaPedidos } = usePedidos()
  const { cuentas, movimientos, cargarCuentas, cargarMovimientos } = useCuentas()
  const { tareas, iniciarEscuchaAgenda, detenerEscucha: detenerEscuchaAgenda } = useAgenda()

  const mensajes = ref([])
  const cargando = ref(false)
  const cargandoDiagnostico = ref(false)
  const error = ref(null)
  const saludNegocio = ref(null)
  const modoIA = ref('local')

  let contextoIniciado = false
  let limpiarCuentas = null
  let limpiarMovimientos = null

  const tieneDataNegocio = computed(() => true)

  const cargarContextoLocal = () => {
    if (contextoIniciado) return
    contextoIniciado = true

    if (clientes.value.length === 0) obtenerClientes()
    if (catalogo.value.length === 0) iniciarEscuchaCatalogo()
    if (materiales.value.length === 0) obtenerMateriales()
    if (proveedores.value.length === 0) obtenerProveedores()
    if (pedidos.value.length === 0) iniciarEscuchaPedidos()
    if (cuentas.value.length === 0) limpiarCuentas = cargarCuentas()
    if (movimientos.value.length === 0) limpiarMovimientos = cargarMovimientos()
    if (tareas.value.length === 0) iniciarEscuchaAgenda()
  }

  const detenerContexto = () => {
    detenerEscuchaPedidos()
    detenerEscuchaAgenda()
    if (typeof limpiarCuentas === 'function') {
      limpiarCuentas()
      limpiarCuentas = null
    }
    if (typeof limpiarMovimientos === 'function') {
      limpiarMovimientos()
      limpiarMovimientos = null
    }
    contextoIniciado = false
  }

  const obtenerDiagnostico = async () => {
    cargandoDiagnostico.value = true
    try {
      cargarContextoLocal()
      await neuralCopilot.entrenar()
      saludNegocio.value = { tieneData: true, estado: 'optimo' }
    } catch (err) {
      console.warn('Inicialización de Wanter Copilot:', err)
    } finally {
      cargandoDiagnostico.value = false
    }
  }

  const enviarMensaje = async (textoUsuario) => {
    if (!textoUsuario || !textoUsuario.trim() || cargando.value) return

    const mensajeId = Date.now().toString()
    mensajes.value.push({
      id: mensajeId,
      role: 'user',
      content: textoUsuario
    })

    cargando.value = true
    error.value = null

    try {
      cargarContextoLocal()

      const contextoNegocio = {
        user: authStore.user,
        clientes: clientes.value || [],
        catalogo: catalogo.value || [],
        materiales: materiales.value || [],
        proveedores: proveedores.value || [],
        pedidos: pedidos.value || [],
        cuentas: cuentas.value || [],
        movimientos: movimientos.value || [],
        tareas: tareas.value || []
      }

      const respuestaRemota = await consultarCopilotoRemoto(mensajes.value, contextoNegocio)
      let respuesta

      if (respuestaRemota?.reply) {
        modoIA.value = respuestaRemota.provider || 'ollama-cloud'
        respuesta = respuestaRemota.reply
      } else {
        modoIA.value = 'local'
        await new Promise((r) => setTimeout(r, 250))
        const { intent, confidence } = await neuralCopilot.predecirIntencion(textoUsuario)
        respuesta = generarConsejoConversacional(intent, textoUsuario, {
          confianza: confidence,
          ...contextoNegocio
        })
      }

      mensajes.value.push({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: respuesta
      })
    } catch (err) {
      console.error('Error en Wanter Copilot:', err)
      error.value = err.message
      mensajes.value.push({
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `⚠️ *Ocurrió un detalle al procesar la recomendación:* ${err.message}`
      })
    } finally {
      cargando.value = false
    }
  }

  const reiniciarConversacion = () => {
    mensajes.value = []
    error.value = null
  }

  return {
    mensajes,
    cargando,
    cargandoDiagnostico,
    error,
    saludNegocio,
    modoIA,
    tieneDataNegocio,
    obtenerDiagnostico,
    detenerContexto,
    enviarMensaje,
    reiniciarConversacion
  }
}
