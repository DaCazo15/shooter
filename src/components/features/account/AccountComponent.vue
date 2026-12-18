<script setup>
import { ref, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import { useCuentas } from '../../../composables/useCuentas'
import { useToast } from '../../../composables/useToast'
import CuentaModal from './AccountModal.vue'
import AccountMovimientoModal from './AccountMovimientoModal.vue'
import AccountMovimientosList from './AccountMovimientosList.vue'

const AccountPosPanel = defineAsyncComponent(() => import('./AccountPosPanel.vue'))
const AccountContabilidadPanel = defineAsyncComponent(() => import('./AccountContabilidadPanel.vue'))

const {
  cuentas,
  movimientos,
  cargando,
  monedasDisponibles,
  cargarCuentas,
  cargarMovimientos,
  guardarCuenta,
  registrarMovimiento,
  eliminarCuenta
} = useCuentas()

const modalAbierto = ref(false)
const cuentaSeleccionada = ref(null)
const modalMovAbierto = ref(false)
const tipoMovInicial = ref('ingreso')
const subTab = ref('caja') // 'caja' | 'pos' | 'contabilidad'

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

const toast = useToast()

const handleGuardar = async (datos) => {
  try {
    await guardarCuenta(datos)
    cerrarModal()
    toast.success('Cuenta guardada correctamente')
  } catch (error) {
    toast.error(error?.message || 'Ocurrió un error al procesar la cuenta.')
  }
}

const handleGuardarMovimiento = async (datos) => {
  try {
    await registrarMovimiento(datos)
    modalMovAbierto.value = false
    toast.success('Movimiento registrado en caja')
  } catch (error) {
    toast.error(error?.message || 'Ocurrió un error al registrar el movimiento.')
  }
}

const simboloMoneda = (moneda) => {
  const map = { USD: '$', VES: 'Bs.', EUR: '€', COP: '$', MXN: '$' }
  return map[moneda] || moneda
}

const colorMoneda = (moneda) => {
  const map = {
    USD: 'bg-emerald-50 text-emerald-700',
    VES: 'bg-blue-50 text-blue-700',
    EUR: 'bg-amber-50 text-amber-700'
  }
  return map[moneda] || 'bg-gray-50 text-gray-700'
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header con Caja Rápida -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-brand-border shadow-xs">
      <div>
        <h1 class="text-2xl font-bold font-serif-title text-brand-ink">Caja &amp; Cuentas Multimoneda</h1>
        <p class="text-xs text-gray-500 mt-1">Registra ventas o gastos rápidos y mantén tus balances actualizados al instante</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-if="cuentas.length > 0"
          type="button"
          @click="abrirMovimiento('ingreso')"
          class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-plus-circle-fill"></i> Venta / Ingreso
        </button>
        <button
          v-if="cuentas.length > 0"
          type="button"
          @click="abrirMovimiento('egreso')"
          class="px-4 py-2.5 bg-brand-accent hover:opacity-90 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-dash-circle-fill"></i> Gasto
        </button>
        <button
          type="button"
          @click="abrirModalCrear"
          class="px-4 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-wallet2"></i> Nueva Cuenta
        </button>
      </div>
    </div>

    <!-- Sub-tabs: Caja | POS Rápido | Contabilidad Formal -->
    <div class="inline-flex flex-wrap p-1 rounded-2xl bg-white border border-brand-border">
      <button
        type="button"
        @click="subTab = 'caja'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
        :class="subTab === 'caja' ? 'bg-brand-primary text-white' : 'text-gray-600'"
      >
        <i class="bi bi-wallet2 mr-1.5"></i>Cuentas &amp; Movimientos
      </button>
      <button
        type="button"
        @click="subTab = 'pos'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
        :class="subTab === 'pos' ? 'bg-brand-primary text-white' : 'text-gray-600'"
      >
        <i class="bi bi-upc-scan mr-1.5"></i>POS Rápido (Scanner)
      </button>
      <button
        type="button"
        @click="subTab = 'contabilidad'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
        :class="subTab === 'contabilidad' ? 'bg-brand-primary text-white' : 'text-gray-600'"
      >
        <i class="bi bi-graph-up-arrow mr-1.5"></i>Contabilidad &amp; Reportes
      </button>
    </div>

    <AccountPosPanel
      v-if="subTab === 'pos'"
      :cuentas="cuentas"
      :registrar-movimiento="registrarMovimiento"
    />

    <AccountContabilidadPanel
      v-else-if="subTab === 'contabilidad'"
      :cuentas="cuentas"
      :movimientos="movimientos"
      :registrar-movimiento="registrarMovimiento"
    />

    <!-- Estado Vacío -->
    <div v-else-if="!cuentas.length && !cargando" class="text-center py-16 bg-white rounded-2xl border border-dashed border-brand-border space-y-3">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-2xl">
        <i class="bi bi-wallet2"></i>
      </div>
      <h3 class="font-bold text-sm text-brand-ink">Sin cuentas registradas</h3>
      <p class="text-xs text-gray-500 max-w-sm mx-auto">Registra tus cuentas para llevar un control organizado de tus fondos, ventas e insumos.</p>
      <button
        type="button"
        @click="abrirModalCrear"
        class="mt-2 px-5 py-2 bg-brand-primary text-white text-xs font-bold rounded-xl shadow-xs hover:bg-brand-primary-hover transition inline-flex items-center gap-1.5"
      >
        <i class="bi bi-plus-circle"></i> Registra tu primera cuenta
      </button>
    </div>

    <!-- Grilla de Cuentas + Historial de Movimientos -->
    <template v-else-if="cuentas.length > 0">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="cuenta in cuentas"
          :key="cuenta.id"
          class="bg-white rounded-2xl border border-brand-border shadow-xs p-5 hover:shadow-md transition flex justify-between items-start"
        >
          <div class="space-y-2">
            <span
              class="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider"
              :class="colorMoneda(cuenta.moneda)"
            >
              {{ cuenta.moneda }}
            </span>
            <h2 class="text-sm font-bold text-brand-ink">{{ cuenta.nombre }}</h2>
            <p class="text-2xl font-black text-brand-ink">
              {{ simboloMoneda(cuenta.moneda) }}{{ (cuenta.saldoActual ?? cuenta.saldoInicial ?? 0).toFixed(2) }}
            </p>
            <p class="text-[11px] text-gray-400">
              Saldo inicial: {{ simboloMoneda(cuenta.moneda) }}{{ (cuenta.saldoInicial ?? 0).toFixed(2) }}
            </p>
          </div>

          <div class="flex gap-1.5">
            <button
              type="button"
              @click="abrirModalEditar(cuenta)"
              class="p-2 text-brand-primary hover:bg-brand-surface-alt rounded-lg transition"
              title="Editar"
            >
              <i class="bi bi-pencil"></i>
            </button>
            <button
              type="button"
              @click="eliminarCuenta(cuenta.id)"
              class="p-2 text-red-400 hover:bg-red-50 rounded-lg transition"
              title="Eliminar"
            >
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>

      <AccountMovimientosList :movimientos="movimientos" />
    </template>

    <!-- Modales -->
    <CuentaModal
      :mostrar="modalAbierto"
      :cuentaEditar="cuentaSeleccionada"
      :monedas="monedasDisponibles"
      :cargando="cargando"
      @cerrar="cerrarModal"
      @guardar="handleGuardar"
    />

    <AccountMovimientoModal
      :mostrar="modalMovAbierto"
      :tipo-inicial="tipoMovInicial"
      :cuentas="cuentas"
      :cargando="cargando"
      @cerrar="modalMovAbierto = false"
      @guardar="handleGuardarMovimiento"
    />
  </div>
</template>
