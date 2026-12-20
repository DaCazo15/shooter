<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useClientes } from '../../../composables/useClientes'
import { useToast } from '../../../composables/useToast'

const props = defineProps({
  cuentas: { type: Array, default: () => [] },
  registrarMovimiento: { type: Function, required: true },
  convertirEntreMonedas: { type: Function, default: null }
})

const toast = useToast()
const { catalogo, iniciarEscuchaCatalogo, detenerEscucha, actualizarProducto } = useCatalogo()
const { clientes } = useClientes()

const busqueda = ref('')
const carrito = ref([])
const cuentaId = ref(props.cuentas[0]?.id || '')
const pagoMixto = ref(false)
const cuentaSecundariaId = ref('')
const montoPrincipal = ref('')
const clienteId = ref('')
const ivaPct = ref(0)
const cobrando = ref(false)
const ticketReciente = ref(null)

const scannerAbierto = ref(false)
const scannerCargando = ref(false)
const scannerError = ref('')
let html5Scanner = null

const productosFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return catalogo.value.slice(0, 24)
  return catalogo.value.filter(p =>
    (p.titulo || '').toLowerCase().includes(q) ||
    (p.codigo_barras || '').toLowerCase().includes(q) ||
    (p.categoria || '').toLowerCase().includes(q)
  )
})

const agregarAlCarrito = (prod) => {
  const existe = carrito.value.find(i => i.id === prod.id)
  if (existe) {
    existe.cantidad += 1
  } else {
    carrito.value.push({
      id: prod.id,
      titulo: prod.titulo,
      precio: Number(prod.precio) || 0,
      stock: Number(prod.stock) || 0,
      cantidad: 1,
      raw: prod
    })
  }
}

const procesarCodigo = (codigoRaw) => {
  const code = String(codigoRaw || '').trim()
  if (!code) return
  const exacto = catalogo.value.find(
    p => (p.codigo_barras || '').toLowerCase() === code.toLowerCase() || String(p.id) === code
  )
  if (exacto) {
    agregarAlCarrito(exacto)
    toast.success(`Agregado: ${exacto.titulo}`)
    busqueda.value = ''
    return true
  }
  toast.info(`No se encontró producto con código "${code}"`)
  return false
}

const subtotal = computed(() =>
  carrito.value.reduce((acc, it) => acc + it.precio * it.cantidad, 0)
)
const ivaMonto = computed(() =>
  Math.round(subtotal.value * (Math.max(0, Number(ivaPct.value) || 0) / 100) * 100) / 100
)
const total = computed(() => Math.round((subtotal.value + ivaMonto.value) * 100) / 100)

const detenerScanner = async () => {
  if (html5Scanner) {
    try {
      if (html5Scanner.isScanning) await html5Scanner.stop()
      await html5Scanner.clear()
    } catch {
      // ignore cleanup error
    }
    html5Scanner = null
  }
  scannerAbierto.value = false
}

const abrirScanner = async () => {
  scannerError.value = ''
  scannerAbierto.value = true
  scannerCargando.value = true
  await nextTick()
  try {
    const { Html5Qrcode } = await import('html5-qrcode')
    if (!scannerAbierto.value) return
    html5Scanner = new Html5Qrcode('wanter-pos-scanner')
    await html5Scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 240, height: 180 } },
      async (decodedText) => {
        procesarCodigo(decodedText)
        await detenerScanner()
      },
      () => {}
    )
  } catch (err) {
    scannerError.value = err?.message || 'No se pudo iniciar la cámara para escanear.'
  } finally {
    scannerCargando.value = false
  }
}

const restantePagoMixto = computed(() => {
  if (!pagoMixto.value) return 0
  const m1 = Math.min(total.value, Math.max(0, Number(montoPrincipal.value) || 0))
  const restanteUsd = Math.max(0, Math.round((total.value - m1) * 100) / 100)
  const c1 = props.cuentas.find(c => c.id === cuentaId.value)
  const c2 = props.cuentas.find(c => c.id === cuentaSecundariaId.value)
  if (props.convertirEntreMonedas && c1 && c2 && c1.moneda !== c2.moneda) {
    return props.convertirEntreMonedas(restanteUsd, c1.moneda, c2.moneda)
  }
  return restanteUsd
})

const cobrarVenta = async () => {
  if (carrito.value.length === 0) return
  const targetCuenta = cuentaId.value || props.cuentas[0]?.id
  if (!targetCuenta) {
    toast.error('Crea o selecciona una cuenta en Caja primero')
    return
  }

  cobrando.value = true
  try {
    const cli = clientes.value.find(c => c.id === clienteId.value)
    const resumenItems = carrito.value.map(i => `${i.cantidad}x ${i.titulo}`).join(', ')
    const nroTicket = `POS-${Date.now().toString().slice(-6)}`

    if (pagoMixto.value && cuentaSecundariaId.value && cuentaSecundariaId.value !== targetCuenta) {
      const m1 = Math.min(total.value, Math.max(0, Number(montoPrincipal.value) || 0))
      const m2 = restantePagoMixto.value
      if (m1 > 0) {
        await props.registrarMovimiento({
          cuentaId: targetCuenta,
          tipo: 'ingreso',
          monto: m1,
          concepto: `POS ${nroTicket} (Parte 1)${cli ? ` (${cli.nombre})` : ''}: ${resumenItems}`,
          categoria: 'Venta POS',
          categoriaTributaria: ivaPct.value > 0 ? 'gravada_iva' : 'exenta',
          ivaPorcentaje: Number(ivaPct.value) || 0,
          comprobanteNro: nroTicket
        })
      }
      if (m2 > 0) {
        await props.registrarMovimiento({
          cuentaId: cuentaSecundariaId.value,
          tipo: 'ingreso',
          monto: m2,
          concepto: `POS ${nroTicket} (Parte 2)${cli ? ` (${cli.nombre})` : ''}: ${resumenItems}`,
          categoria: 'Venta POS',
          categoriaTributaria: ivaPct.value > 0 ? 'gravada_iva' : 'exenta',
          ivaPorcentaje: 0,
          comprobanteNro: nroTicket
        })
      }
    } else {
      await props.registrarMovimiento({
        cuentaId: targetCuenta,
        tipo: 'ingreso',
        monto: total.value,
        concepto: `POS ${nroTicket}${cli ? ` (${cli.nombre})` : ''}: ${resumenItems}`,
        categoria: 'Venta POS',
        categoriaTributaria: ivaPct.value > 0 ? 'gravada_iva' : 'exenta',
        ivaPorcentaje: Number(ivaPct.value) || 0,
        ivaMonto: ivaMonto.value,
        subtotal: Math.round(subtotal.value * 100) / 100,
        comprobanteNro: nroTicket
      })
    }

    for (const item of carrito.value) {
      if (item.raw && typeof item.raw.stock === 'number' && item.raw.stock > 0) {
        await actualizarProducto(item.raw.id, {
          ...item.raw,
          stock: Math.max(0, item.raw.stock - item.cantidad)
        }).catch(() => {})
      }
    }

    ticketReciente.value = {
      nro: nroTicket,
      fecha: new Date().toLocaleString('es-VE'),
      cliente: cli ? `${cli.nombre} ${cli.apellido || ''}`.trim() : 'Cliente mostrador',
      items: [...carrito.value],
      subtotal: subtotal.value,
      iva: ivaMonto.value,
      total: total.value
    }

    carrito.value = []
    pagoMixto.value = false
    montoPrincipal.value = ''
    toast.success(`Venta ${nroTicket} cobrada correctamente`)
  } catch (err) {
    toast.error(err?.message || 'Error al procesar venta POS')
  } finally {
    cobrando.value = false
  }
}

onMounted(() => {
  iniciarEscuchaCatalogo()
  if (!cuentaId.value && props.cuentas.length > 0) {
    cuentaId.value = props.cuentas[0].id
  }
  if (!cuentaSecundariaId.value && props.cuentas.length > 1) {
    cuentaSecundariaId.value = props.cuentas[1].id
  }
})

onBeforeUnmount(() => {
  detenerEscucha()
  detenerScanner()
})
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <!-- Buscador + Scanner + Catálogo rápido -->
    <div class="lg:col-span-7 space-y-4">
      <div class="bg-white rounded-3xl border border-brand-border p-4 space-y-3 shadow-xs">
        <div class="flex flex-col sm:flex-row gap-2">
          <div class="relative flex-1">
            <i class="bi bi-upc-scan absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary"></i>
            <input
              v-model="busqueda"
              type="text"
              @keydown.enter.prevent="procesarCodigo(busqueda)"
              placeholder="Buscar producto o escanear código de barras / QR (Enter)..."
              class="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-brand-surface border border-brand-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            />
          </div>
          <button
            type="button"
            @click="abrirScanner"
            class="px-4 py-2.5 rounded-xl bg-brand-ink hover:bg-brand-ink-soft text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <i class="bi bi-camera-fill"></i>
            <span>Escanear cámara</span>
          </button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-104 overflow-y-auto pt-1">
          <button
            v-for="prod in productosFiltrados"
            :key="prod.id"
            type="button"
            @click="agregarAlCarrito(prod)"
            class="p-3 rounded-2xl border border-brand-border hover:border-brand-primary bg-brand-surface/70 hover:bg-brand-primary-soft/40 text-left transition flex flex-col justify-between gap-2 cursor-pointer"
          >
            <div class="flex items-start justify-between gap-1">
              <p class="text-xs font-extrabold text-brand-ink line-clamp-2">{{ prod.titulo }}</p>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-brand-border text-gray-500">
                {{ prod.stock }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm font-black text-brand-primary">${{ Number(prod.precio || 0).toFixed(2) }}</span>
              <span v-if="prod.codigo_barras" class="text-[9px] font-mono text-gray-400 truncate max-w-20">
                {{ prod.codigo_barras }}
              </span>
            </div>
          </button>

          <p v-if="productosFiltrados.length === 0" class="col-span-full text-center text-xs text-gray-400 py-8">
            No hay productos que coincidan en tu Catálogo.
          </p>
        </div>
      </div>
    </div>

    <!-- Carrito / Ticket POS -->
    <div class="lg:col-span-5 space-y-4">
      <div class="bg-white rounded-3xl border border-brand-border p-5 space-y-4 shadow-xs">
        <div class="flex items-center justify-between border-b border-brand-border pb-3">
          <h3 class="text-sm font-extrabold text-brand-ink flex items-center gap-2">
            <i class="bi bi-cart-check-fill text-brand-primary"></i>
            <span>Ticket de Venta POS</span>
          </h3>
          <button
            v-if="carrito.length > 0"
            type="button"
            @click="carrito = []"
            class="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
          >
            Vaciar
          </button>
        </div>

        <div v-if="carrito.length === 0" class="py-8 text-center text-xs text-gray-400">
          Toca un producto o escanea su código para iniciar la venta.
        </div>

        <div v-else class="space-y-2.5 max-h-56 overflow-y-auto">
          <div
            v-for="(item, idx) in carrito"
            :key="item.id"
            class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-brand-surface border border-brand-border"
          >
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold text-brand-ink truncate">{{ item.titulo }}</p>
              <p class="text-[11px] text-gray-500">${{ item.precio.toFixed(2) }} c/u</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                @click="item.cantidad > 1 ? (item.cantidad -= 1) : carrito.splice(idx, 1)"
                class="w-6 h-6 rounded-lg bg-white border border-brand-border text-xs font-bold cursor-pointer"
              >
                -
              </button>
              <span class="text-xs font-extrabold w-5 text-center">{{ item.cantidad }}</span>
              <button
                type="button"
                @click="item.cantidad += 1"
                class="w-6 h-6 rounded-lg bg-white border border-brand-border text-xs font-bold cursor-pointer"
              >
                +
              </button>
            </div>
            <span class="text-xs font-extrabold text-brand-ink w-16 text-right">
              ${{ (item.precio * item.cantidad).toFixed(2) }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-brand-border">
          <div>
            <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Cuenta / Caja</label>
            <select v-model="cuentaId" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold">
              <option v-for="c in cuentas" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.moneda }})</option>
            </select>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">IVA (%)</label>
            <select v-model.number="ivaPct" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold">
              <option :value="0">0% (Exento)</option>
              <option :value="16">16% (General)</option>
              <option :value="19">19%</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[10px] font-bold uppercase text-gray-500 mb-1">Cliente (opcional)</label>
            <select v-model="clienteId" class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-bold">
              <option value="">Cliente mostrador</option>
              <option v-for="cl in clientes" :key="cl.id" :value="cl.id">{{ cl.nombre }} {{ cl.apellido }}</option>
            </select>
          </div>

          <div v-if="cuentas.length > 1" class="sm:col-span-2 space-y-2 pt-1">
            <label class="flex items-center gap-2 text-xs font-bold text-brand-ink cursor-pointer">
              <input v-model="pagoMixto" type="checkbox" class="rounded accent-brand-primary" />
              <span>Pago mixto / dividido entre 2 cuentas</span>
            </label>

            <div v-if="pagoMixto" class="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-brand-surface border border-brand-border">
              <div>
                <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Abono cuenta 1</label>
                <input
                  v-model.number="montoPrincipal"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold"
                />
              </div>
              <div>
                <label class="block text-[10px] font-bold text-gray-500 uppercase mb-1">Restante cuenta 2</label>
                <select v-model="cuentaSecundariaId" class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold">
                  <option v-for="c in cuentas" :key="c.id" :value="c.id">{{ c.nombre }} ({{ c.moneda }})</option>
                </select>
                <p class="text-[10px] font-bold text-brand-primary mt-1 tabular-nums">
                  Cobra: {{ restantePagoMixto.toFixed(2) }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-brand-surface border border-brand-border space-y-1 text-xs">
          <div class="flex justify-between text-gray-500">
            <span>Subtotal</span>
            <span>${{ subtotal.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between text-gray-500">
            <span>IVA ({{ ivaPct }}%)</span>
            <span>${{ ivaMonto.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between text-base font-black text-brand-ink pt-1 border-t border-brand-border">
            <span>Total a cobrar</span>
            <span class="text-brand-primary">${{ total.toFixed(2) }}</span>
          </div>
        </div>

        <button
          type="button"
          :disabled="carrito.length === 0 || cobrando || cuentas.length === 0"
          @click="cobrarVenta"
          class="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition disabled:opacity-50 cursor-pointer"
        >
          <i class="bi bi-cash-coin mr-1.5"></i>{{ cobrando ? 'Procesando...' : `Cobrar $${total.toFixed(2)}` }}
        </button>

        <div v-if="ticketReciente" class="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
          <p class="font-extrabold text-emerald-900">Último ticket: {{ ticketReciente.nro }}</p>
          <p class="text-emerald-700">{{ ticketReciente.cliente }} · Total ${{ ticketReciente.total.toFixed(2) }}</p>
        </div>
      </div>
    </div>

    <!-- Modal cámara QR / Barras -->
    <div
      v-if="scannerAbierto"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 pt-safe-4 pb-safe-4"
      @click.self="detenerScanner"
    >
      <div class="w-full max-w-md bg-white rounded-3xl p-5 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-extrabold text-brand-ink">Escanear código de barras o QR</h4>
          <button type="button" @click="detenerScanner" class="text-gray-500 cursor-pointer">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div class="relative w-full rounded-2xl overflow-hidden bg-black min-h-56">
          <div
            v-if="scannerCargando"
            class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-white/80 text-xs"
          >
            <i class="bi bi-arrow-repeat animate-spin text-xl"></i>
            <span>Cargando escáner de cámara...</span>
          </div>
          <div id="wanter-pos-scanner" class="w-full min-h-56"></div>
        </div>
        <p v-if="scannerError" class="text-xs text-rose-600 font-semibold">{{ scannerError }}</p>
      </div>
    </div>
  </div>
</template>
