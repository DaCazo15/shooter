import { ref, computed } from 'vue'
import { neuralCopilot } from '../services/tfCopilot/model'
import { generarConsejoConversacional } from '../services/tfCopilot/adviceEngine'
import { useAuthStore } from '../stores/authStore'
import { useClientes } from './useClientes'
import { useCatalogo } from './useCatalogo'
import { useInventario } from './useInventario'
import { useProveedores } from './useProveedores'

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

  const mensajes = ref([])
  const cargando = ref(false)
  const cargandoDiagnostico = ref(false)
  const error = ref(null)
  const saludNegocio = ref(null)

  const tieneDataNegocio = computed(() => true)

  const cargarContextoLocal = () => {
    if (clientes.value.length === 0) obtenerClientes()
    if (catalogo.value.length === 0) iniciarEscuchaCatalogo()
    if (materiales.value.length === 0) obtenerMateriales()
    if (proveedores.value.length === 0) obtenerProveedores()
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
      await new Promise(r => setTimeout(r, 250))

      const { intent, confidence } = await neuralCopilot.predecirIntencion(textoUsuario)
      const respuesta = generarConsejoConversacional(intent, textoUsuario, {
        confianza: confidence,
        user: authStore.user,
        clientes: clientes.value || [],
        catalogo: catalogo.value || [],
        materiales: materiales.value || [],
        proveedores: proveedores.value || []
      })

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
    tieneDataNegocio,
    obtenerDiagnostico,
    enviarMensaje,
    reiniciarConversacion
  }
}
