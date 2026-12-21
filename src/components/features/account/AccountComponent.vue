<script setup>
import { ref, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import { useCuentas } from '../../../composables/useCuentas'
import { useToast } from '../../../composables/useToast'
import AccountHeaderBalance from './AccountHeaderBalance.vue'
import AccountWalletsStrip from './AccountWalletsStrip.vue'
import AccountMovimientosList from './AccountMovimientosList.vue'
import CuentaModal from './AccountModal.vue'
import AccountMovimientoModal from './AccountMovimientoModal.vue'
import AccountTransferModal from './AccountTransferModal.vue'
import AccountArqueoModal from './AccountArqueoModal.vue'

const AccountPosPanel = defineAsyncComponent(() => import('./AccountPosPanel.vue'))
const AccountContabilidadPanel = defineAsyncComponent(() => import('./AccountContabilidadPanel.vue'))

const {
  cuentas,
  movimientos,
  tasasCambio,
  cargando,
  monedasDisponibles,
  balanceConsolidadoUsd,
  resumenMesUsd,
  actualizarTasa,
  convertirAUsd,
  convertirEntreMonedas,
  cargarCuentas,
  cargarMovimientos,
  guardarCuenta,
  registrarMovimiento,
  transferirEntreCuentas,
  registrarArqueo,
  eliminarCuenta
} = useCuentas()

const toast = useToast()

const subTab = ref('caja') // 'caja' | 'pos' | 'contabilidad'
const modalAbierto = ref(false)
const cuentaSeleccionada = ref(null)
const modalMovAbierto = ref(false)
const tipoMovInicial = ref('ingreso')
const modalTransferAbierto = ref(false)
const modalArqueoAbierto = ref(false)
const cuentaArqueo = ref(null)

let unsubCuentas = null
let unsubMovs = null

onMounted(() => {
  unsubCuentas = cargarCuentas()
  unsubMovs = cargarMovimientos()
})

onUnmounted(() => {
  if (unsubCuentas) unsubCuentas()
  if (unsubMovs) unsubMovs()
})

const abrirModalCrear = () => {
  cuentaSeleccionada.value = null
  modalAbierto.value = true
}

const abrirModalEditar = (cuenta) => {
  cuentaSeleccionada.value = cuenta
  modalAbierto.value = true
}

const cerrarModal = () => {
  modalAbierto.value = false
  cuentaSeleccionada.value = null
}

const abrirMovimiento = (tipo) => {
  tipoMovInicial.value = tipo
  modalMovAbierto.value = true
}

const abrirArqueo = (cuenta = null) => {
  cuentaArqueo.value = cuenta
  modalArqueoAbierto.value = true
}

const handleGuardarCuenta = async (datos) => {
  try {
    await guardarCuenta(datos)
    cerrarModal()
    toast.success('Billetera guardada correctamente')
  } catch (error) {
    toast.error(error?.message || 'Ocurrió un error al guardar la cuenta.')
  }
}

const handleGuardarMovimiento = async (datos) => {
  try {
    await registrarMovimiento(datos)
    modalMovAbierto.value = false
    toast.success('Movimiento registrado en caja')
  } catch (error) {
    toast.error(error?.message || 'No se pudo registrar el movimiento.')
  }
}

const handleTransferir = async (datos) => {
  try {
    const res = await transferirEntreCuentas(datos)
    modalTransferAbierto.value = false
    toast.success(`Transferencia ${res.refCode} completada`)
  } catch (error) {
    toast.error(error?.message || 'No se pudo completar la transferencia.')
  }
}

const handleArqueo = async (datos) => {
  try {
    const res = await registrarArqueo(datos)
    modalArqueoAbierto.value = false
    if (res.cuadrada) {
      toast.success('¡Caja cuadrada al centavo!')
    } else {
      toast.info(`Ajuste de arqueo aplicado (${res.diferencia > 0 ? '+' : ''}${res.diferencia.toFixed(2)})`)
    }
  } catch (error) {
    toast.error(error?.message || 'No se pudo realizar el arqueo.')
  }
}

const handleActualizarTasa = (moneda, valor) => {
  actualizarTasa(moneda, valor)
  toast.success(`Tasa actualizada: 1 USD = ${valor} ${moneda}`)
}
</script>

<template>
  <div class="space-y-4">
    <!-- Tarjeta consolidada + Acciones rápidas (Venta / Gasto / Transferir) -->
    <AccountHeaderBalance
      :balance-consolidado-usd="balanceConsolidadoUsd"
      :ingresos-mes-usd="resumenMesUsd.ingresosUsd"
      :egresos-mes-usd="resumenMesUsd.egresosUsd"
      :total-cuentas="cuentas.length"
      :tasas-cambio="tasasCambio"
      :puede-transferir="cuentas.length >= 2"
      @nuevo-ingreso="abrirMovimiento('ingreso')"
      @nuevo-egreso="abrirMovimiento('egreso')"
      @nueva-transferencia="modalTransferAbierto = true"
      @actualizar-tasa="handleActualizarTasa"
    />

    <!-- Navegación en 1 fila limpia -->
    <div class="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white border border-brand-border shadow-xs">
      <button
        type="button"
        @click="subTab = 'caja'"
        class="py-2 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer truncate"
        :class="subTab === 'caja' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-wallet2 shrink-0"></i>
        <span class="truncate">Caja</span>
      </button>

      <button
        type="button"
        @click="subTab = 'pos'"
        class="py-2 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer truncate"
        :class="subTab === 'pos' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-upc-scan shrink-0"></i>
        <span class="truncate">POS</span>
      </button>

      <button
        type="button"
        @click="subTab = 'contabilidad'"
        class="py-2 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer truncate"
        :class="subTab === 'contabilidad' ? 'bg-brand-primary text-white shadow-xs' : 'text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-graph-up-arrow shrink-0"></i>
        <span class="sm:hidden truncate">Contabilidad</span>
        <span class="hidden sm:inline truncate">Contabilidad</span>
      </button>
    </div>

    <!-- Contenido según pestaña -->
    <AccountPosPanel
      v-if="subTab === 'pos'"
      :cuentas="cuentas"
      :registrar-movimiento="registrarMovimiento"
      :convertir-entre-monedas="convertirEntreMonedas"
    />

    <AccountContabilidadPanel
      v-else-if="subTab === 'contabilidad'"
      :cuentas="cuentas"
      :movimientos="movimientos"
      :registrar-movimiento="registrarMovimiento"
    />

    <div v-else class="space-y-4">
      <AccountWalletsStrip
        :cuentas="cuentas"
        :convertir-a-usd="convertirAUsd"
        @nueva-cuenta="abrirModalCrear"
        @editar-cuenta="abrirModalEditar"
        @eliminar-cuenta="eliminarCuenta"
        @abrir-arqueo="abrirArqueo"
      />

      <AccountMovimientosList
        :movimientos="movimientos"
        @abrir-arqueo="abrirArqueo(null)"
      />
    </div>

    <!-- Modales -->
    <CuentaModal
      :mostrar="modalAbierto"
      :cuentaEditar="cuentaSeleccionada"
      :monedas="monedasDisponibles"
      :cargando="cargando"
      @cerrar="cerrarModal"
      @guardar="handleGuardarCuenta"
    />

    <AccountMovimientoModal
      :mostrar="modalMovAbierto"
      :tipo-inicial="tipoMovInicial"
      :cuentas="cuentas"
      :cargando="cargando"
      @cerrar="modalMovAbierto = false"
      @guardar="handleGuardarMovimiento"
    />

    <AccountTransferModal
      :mostrar="modalTransferAbierto"
      :cuentas="cuentas"
      :convertir-entre-monedas="convertirEntreMonedas"
      :tasas-cambio="tasasCambio"
      :cargando="cargando"
      @cerrar="modalTransferAbierto = false"
      @transferir="handleTransferir"
    />

    <AccountArqueoModal
      :mostrar="modalArqueoAbierto"
      :cuentas="cuentas"
      :cuenta-inicial="cuentaArqueo"
      :cargando="cargando"
      @cerrar="modalArqueoAbierto = false"
      @cuadrar="handleArqueo"
    />
  </div>
</template>
