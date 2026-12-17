<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '../../../stores/authStore'
import { useContabilidad, calcularBalanceMensual, CATEGORIAS_TRIBUTARIAS } from '../../../composables/useContabilidad'
import { usePedidos } from '../../../composables/usePedidos'
import { useProveedores } from '../../../composables/useProveedores'
import { useToast } from '../../../composables/useToast'

const props = defineProps({
  cuentas: { type: Array, default: () => [] },
  movimientos: { type: Array, default: () => [] },
  registrarMovimiento: { type: Function, required: true }
})

const authStore = useAuthStore()
const toast = useToast()
const {
  cxpList,
  iniciarEscuchaCxp,
  detenerEscuchaCxp,
  agregarCxp,
  registrarAbonoCxp,
  eliminarCxp,
  exportarReporteMensualExcel,
  exportarReporteMensualPdf,
  exportarCierreCajaPdf
} = useContabilidad()

const { pedidos, iniciarEscuchaPedidos, detenerEscucha: detenerPedidos } = usePedidos()
const { proveedores } = useProveedores()

const mesSeleccionado = ref(new Date().toISOString().slice(0, 7))
const mostrarFormCxp = ref(false)
const cuentaPagoId = ref(props.cuentas[0]?.id || '')

const formCxp = reactive({
  proveedorId: '',
  proveedorNombre: '',
  concepto: '',
  categoriaTributaria: 'gasto_deducible',
  montoTotal: '',
  moneda: 'USD',
  fechaVencimiento: ''
})

const balance = computed(() =>
  calcularBalanceMensual(props.movimientos, mesSeleccionado.value, pedidos.value, cxpList.value)
)

const crearCxp = async () => {
  try {
    const prov = proveedores.value.find(p => p.id === formCxp.proveedorId)
    await agregarCxp({
      ...formCxp,
      proveedorNombre: prov ? prov.nombre : formCxp.proveedorNombre,
      montoTotal: Number(formCxp.montoTotal)
    })
    toast.success('Cuenta por pagar registrada')
    formCxp.concepto = ''
    formCxp.montoTotal = ''
    formCxp.proveedorNombre = ''
    mostrarFormCxp.value = false
  } catch (err) {
    toast.error(err?.message || 'Error guardando cuenta por pagar')
  }
}

const abonarCxp = async (cxp) => {
  const pendiente = Math.max(0, cxp.montoTotal - cxp.montoPagado)
  const raw = window.prompt(`Monto a abonar a ${cxp.proveedorNombre} (pendiente $${pendiente.toFixed(2)}):`, String(pendiente))
  if (!raw) return
  const abono = Number(raw)
  if (!Number.isFinite(abono) || abono <= 0) return
  try {
    await registrarAbonoCxp(cxp.id, abono)
    const ctaId = cuentaPagoId.value || props.cuentas[0]?.id
    if (ctaId) {
      await props.registrarMovimiento({
        cuentaId: ctaId,
        tipo: 'egreso',
        monto: Math.min(pendiente, abono),
        concepto: `Pago proveedor ${cxp.proveedorNombre}: ${cxp.concepto}`,
        categoria: 'Pago a proveedor',
        categoriaTributaria: cxp.categoriaTributaria || 'gasto_deducible'
      })
    }
    toast.success('Abono registrado en proveedor y caja')
  } catch (err) {
    toast.error(err?.message || 'No se pudo registrar el abono')
  }
}

onMounted(() => {
  iniciarEscuchaCxp()
  iniciarEscuchaPedidos()
  if (!cuentaPagoId.value && props.cuentas.length > 0) cuentaPagoId.value = props.cuentas[0].id
})

onBeforeUnmount(() => {
  detenerEscuchaCxp()
  detenerPedidos()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Barra de mes y exportables -->
    <div class="bg-white rounded-3xl border border-brand-border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
      <div class="flex items-center gap-3">
        <div>
          <label class="block text-[10px] font-extrabold uppercase text-gray-400">Mes contable</label>
          <input
            v-model="mesSeleccionado"
            type="month"
            class="px-3 py-1.5 rounded-xl border border-brand-border bg-brand-surface text-xs font-extrabold text-brand-ink"
          />
        </div>
        <div class="text-xs text-gray-500">
          <span class="font-bold text-brand-ink">{{ balance.totalMovimientos }}</span> movimientos en el mes
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="exportarReporteMensualExcel({ balance, businessName: authStore.user.businessName || 'Wanter' })"
          class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-file-earmark-excel-fill"></i>
          <span>Excel Mensual (.xlsx)</span>
        </button>

        <button
          type="button"
          @click="exportarReporteMensualPdf({ balance, businessName: authStore.user.businessName || 'Wanter' })"
          class="px-3.5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-file-earmark-pdf-fill"></i>
          <span>Balance Mensual (.pdf)</span>
        </button>

        <button
          type="button"
          @click="exportarCierreCajaPdf({ movimientos, cuentas, businessName: authStore.user.businessName || 'Wanter' })"
          class="px-3.5 py-2 rounded-xl bg-brand-ink hover:bg-brand-ink-soft text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <i class="bi bi-receipt"></i>
          <span>Cierre de Caja Hoy (.pdf)</span>
        </button>
      </div>
    </div>

    <!-- Estado de Resultados y Resumen Fiscal -->
    <div class="grid grid-cols-2 lg:grid-cols-6 gap-3">
      <div class="bg-white rounded-2xl border border-brand-border p-4">
        <p class="text-[10px] font-bold uppercase text-gray-400">Ingresos Netos</p>
        <p class="text-lg font-black text-emerald-600 mt-1">${{ balance.ingresosNetos.toFixed(2) }}</p>
        <p class="text-[10px] text-gray-400">Bruto: ${{ balance.ingresosBrutos.toFixed(2) }}</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-4">
        <p class="text-[10px] font-bold uppercase text-gray-400">Egresos Netos</p>
        <p class="text-lg font-black text-brand-accent mt-1">${{ balance.egresosNetos.toFixed(2) }}</p>
        <p class="text-[10px] text-gray-400">Bruto: ${{ balance.egresosBrutos.toFixed(2) }}</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-4">
        <p class="text-[10px] font-bold uppercase text-gray-400">Utilidad Neta</p>
        <p
          class="text-lg font-black mt-1"
          :class="balance.utilidadNeta >= 0 ? 'text-brand-primary' : 'text-rose-600'"
        >
          ${{ balance.utilidadNeta.toFixed(2) }}
        </p>
        <p class="text-[10px] text-gray-400">Resultado del mes</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-4">
        <p class="text-[10px] font-bold uppercase text-gray-400">Balance IVA</p>
        <p class="text-lg font-black text-brand-ink mt-1">${{ balance.ivaNeto.toFixed(2) }}</p>
        <p class="text-[10px] text-gray-400">Déb ${{ balance.ivaDebito }} - Créd ${{ balance.ivaCredito }}</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-4">
        <p class="text-[10px] font-bold uppercase text-gray-400">Por Cobrar</p>
        <p class="text-lg font-black text-amber-600 mt-1">${{ balance.cuentasPorCobrar.toFixed(2) }}</p>
        <p class="text-[10px] text-gray-400">Saldos de pedidos</p>
      </div>
      <div class="bg-white rounded-2xl border border-brand-border p-4">
        <p class="text-[10px] font-bold uppercase text-gray-400">Por Pagar</p>
        <p class="text-lg font-black text-rose-600 mt-1">${{ balance.cuentasPorPagar.toFixed(2) }}</p>
        <p class="text-[10px] text-gray-400">A proveedores</p>
      </div>
    </div>

    <!-- Cuentas por Pagar a Proveedores -->
    <div class="bg-white rounded-3xl border border-brand-border p-5 space-y-4 shadow-xs">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-sm font-extrabold text-brand-ink">Cuentas por Pagar a Proveedores</h3>
          <p class="text-[11px] text-gray-500">Controla facturas a crédito, vencimientos y abonos desde caja.</p>
        </div>
        <div class="flex items-center gap-2">
          <select
            v-if="cuentas.length > 0"
            v-model="cuentaPagoId"
            class="px-3 py-1.5 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold"
          >
            <option v-for="c in cuentas" :key="c.id" :value="c.id">Pagar desde: {{ c.nombre }}</option>
          </select>
          <button
            type="button"
            @click="mostrarFormCxp = !mostrarFormCxp"
            class="px-3.5 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold cursor-pointer"
          >
            + Nueva factura por pagar
          </button>
        </div>
      </div>

      <form v-if="mostrarFormCxp" @submit.prevent="crearCxp" class="p-4 rounded-2xl bg-brand-surface border border-brand-border grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Proveedor</label>
          <select v-model="formCxp.proveedorId" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs font-bold">
            <option value="">Escribir nombre manual</option>
            <option v-for="p in proveedores" :key="p.id" :value="p.id">{{ p.nombre }}</option>
          </select>
        </div>
        <div v-if="!formCxp.proveedorId">
          <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Nombre proveedor *</label>
          <input v-model="formCxp.proveedorNombre" type="text" required class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs" />
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Concepto / Factura *</label>
          <input v-model="formCxp.concepto" type="text" required placeholder="Compra insumos..." class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs" />
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Categoría tributaria</label>
          <select v-model="formCxp.categoriaTributaria" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs font-bold">
            <option v-for="cat in CATEGORIAS_TRIBUTARIAS.filter(c => c.tipo !== 'ingreso')" :key="cat.id" :value="cat.id">
              {{ cat.label }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Monto Total *</label>
          <input v-model="formCxp.montoTotal" type="number" step="0.01" min="0.01" required class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs font-bold" />
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Vencimiento</label>
          <input v-model="formCxp.fechaVencimiento" type="date" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-white text-xs" />
        </div>
        <div class="sm:col-span-3 flex justify-end gap-2">
          <button type="button" @click="mostrarFormCxp = false" class="px-3 py-1.5 rounded-xl border text-xs font-bold">Cancelar</button>
          <button type="submit" class="px-4 py-1.5 rounded-xl bg-brand-primary text-white text-xs font-bold cursor-pointer">Guardar</button>
        </div>
      </form>

      <div class="divide-y divide-brand-border">
        <div v-for="c in cxpList" :key="c.id" class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p class="text-xs font-extrabold text-brand-ink">{{ c.proveedorNombre }} — {{ c.concepto }}</p>
            <p class="text-[11px] text-gray-500">
              Total: ${{ c.montoTotal.toFixed(2) }} · Pagado: ${{ c.montoPagado.toFixed(2) }} ·
              <span class="font-bold text-rose-600">Pendiente: ${{ Math.max(0, c.montoTotal - c.montoPagado).toFixed(2) }}</span>
              <span v-if="c.fechaVencimiento"> · Vence: {{ c.fechaVencimiento }}</span>
            </p>
          </div>
          <div class="flex items-center gap-2">
            <span
              class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase"
              :class="c.estado === 'pagada' ? 'bg-emerald-50 text-emerald-700' : c.estado === 'parcial' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'"
            >
              {{ c.estado }}
            </span>
            <button
              v-if="c.estado !== 'pagada'"
              type="button"
              @click="abonarCxp(c)"
              class="px-3 py-1.5 rounded-xl bg-brand-primary-soft text-brand-primary text-xs font-bold hover:bg-brand-primary hover:text-white transition cursor-pointer"
            >
              Abonar
            </button>
            <button type="button" @click="eliminarCxp(c.id)" class="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer">
              <i class="bi bi-trash text-xs"></i>
            </button>
          </div>
        </div>
        <p v-if="cxpList.length === 0" class="py-6 text-center text-xs text-gray-400">
          Sin facturas por pagar registradas.
        </p>
      </div>
    </div>
  </div>
</template>
