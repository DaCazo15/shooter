<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useClientes } from '../../../composables/useClientes'
import { useToast } from '../../../composables/useToast'
import AccountPosTicketModal from './AccountPosTicketModal.vue'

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
const ticketModalAbierto = ref(false)
const ticketReciente = ref(null)

watch(
  () => props.cuentas,
  (lista) => {
    if (!cuentaId.value && lista.length > 0) cuentaId.value = lista[0].id
    if (!cuentaSecundariaId.value && lista.length > 1) cuentaSecundariaId.value = lista[1].id
  },
  { immediate: true }
)

const totalItemsCarrito = computed(() =>
  carrito.value.reduce((acc, it) => acc + (Number(it.cantidad) || 0), 0)
)

const abrirTicketVenta = () => {
  if (carrito.value.length === 0) return
  ticketReciente.value = null
  ticketModalAbierto.value = true
}

const cerrarTicketVenta = () => {
  ticketModalAbierto.value = false
  ticketReciente.value = null
}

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
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5">
    <!-- Buscador + Scanner + Catálogo rápido -->
    <div class="lg:col-span-7">
      <div class="bg-white rounded-2xl sm:rounded-3xl border border-brand-border p-3.5 sm:p-4 space-y-3 shadow-xs">
        <div class="flex items-center gap-2">
          <div class="relative flex-1 min-w-0">
            <i class="bi bi-upc-scan absolute left-3 top-1/2 -translate-y-1/2 text-brand-primary text-xs"></i>
            <input
              v-model="busqueda"
              type="text"
              @keydown.enter.prevent="procesarCodigo(busqueda)"
              placeholder="Buscar o escanear código..."
              class="w-full pl-8 pr-3 py-2 rounded-xl bg-brand-surface border border-brand-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            />
          </div>
          <button
            type="button"
            @click="abrirScanner"
            title="Escanear con cámara"
            class="px-3 py-2 rounded-xl bg-brand-ink hover:bg-brand-ink-soft text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer"
          >
            <i class="bi bi-camera-fill"></i>
            <span class="hidden sm:inline">Escanear</span>
          </button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 h-56 sm:h-72 lg:h-104 overflow-y-auto overscroll-contain content-start pr-0.5">
          <button
            v-for="prod in productosFiltrados"
            :key="prod.id"
            type="button"
            @click="agregarAlCarrito(prod)"
            class="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border border-brand-border hover:border-brand-primary bg-brand-surface/70 hover:bg-brand-primary-soft/40 text-left transition flex flex-col justify-between gap-1.5 cursor-pointer"
          >
            <div class="flex items-start justify-between gap-1">
              <p class="text-xs font-extrabold text-brand-ink line-clamp-2">{{ prod.titulo }}</p>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-brand-border text-gray-500 shrink-0">
                {{ prod.stock }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs sm:text-sm font-black text-brand-primary">${{ Number(prod.precio || 0).toFixed(2) }}</span>
              <span v-if="prod.codigo_barras" class="text-[9px] font-mono text-gray-400 truncate max-w-16">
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

    <!-- Lista fija del Carrito de Venta -->
    <div class="lg:col-span-5">
      <div class="bg-white rounded-2xl sm:rounded-3xl border border-brand-border p-3.5 sm:p-5 flex flex-col gap-3 shadow-xs">
        <div class="flex items-center justify-between border-b border-brand-border pb-2.5">
          <div class="flex items-center gap-2 min-w-0">
            <i class="bi bi-cart3 text-brand-primary text-base"></i>
            <h3 class="text-sm font-extrabold text-brand-ink truncate">Carrito de Venta</h3>
            <span
              v-if="totalItemsCarrito > 0"
              class="px-2 py-0.5 rounded-lg bg-brand-primary-soft text-brand-primary text-[10px] font-extrabold"
            >
              {{ totalItemsCarrito }}
            </span>
          </div>
          <button
            v-if="carrito.length > 0"
            type="button"
            @click="carrito = []"
            class="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer shrink-0"
          >
            Vaciar
          </button>
        </div>

        <!-- Contenedor de tamaño fijo con scroll interno -->
        <div class="h-48 sm:h-64 lg:h-72 overflow-y-auto overscroll-contain pr-0.5">
          <div v-if="carrito.length === 0" class="h-full flex flex-col items-center justify-center text-center px-3 text-gray-400 space-y-1.5">
            <i class="bi bi-bag-plus text-2xl text-gray-300"></i>
            <p class="text-xs font-medium">
              Toca un producto o escanea su código para agregarlo al carrito.
            </p>
          </div>

          <div v-else class="space-y-2">
            <div
              v-for="(item, idx) in carrito"
              :key="item.id"
              class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-brand-surface border border-brand-border"
            >
              <div class="min-w-0 flex-1">
                <p class="text-xs font-bold text-brand-ink truncate">{{ item.titulo }}</p>
                <p class="text-[11px] text-gray-500">${{ item.precio.toFixed(2) }} c/u</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  @click="item.cantidad > 1 ? (item.cantidad -= 1) : carrito.splice(idx, 1)"
                  class="w-6 h-6 rounded-lg bg-white border border-brand-border text-xs font-bold cursor-pointer"
                >
                  -
                </button>
                <span class="text-xs font-extrabold w-5 text-center tabular-nums">{{ item.cantidad }}</span>
                <button
                  type="button"
                  @click="item.cantidad += 1"
                  class="w-6 h-6 rounded-lg bg-white border border-brand-border text-xs font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
              <span class="text-xs font-extrabold text-brand-ink w-14 text-right tabular-nums shrink-0">
                ${{ (item.precio * item.cantidad).toFixed(2) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Resumen compacto + Botón Finalizar Venta -->
        <div class="pt-2.5 border-t border-brand-border space-y-2.5">
          <div class="flex items-center justify-between text-xs px-1">
            <span class="font-semibold text-gray-500">Subtotal del carrito</span>
            <span class="text-base font-black text-brand-ink tabular-nums">${{ subtotal.toFixed(2) }}</span>
          </div>

          <button
            type="button"
            data-testid="pos-finalizar-venta-btn"
            :disabled="carrito.length === 0 || cuentas.length === 0"
            @click="abrirTicketVenta"
            class="w-full py-2.5 sm:py-3 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold shadow-sm transition disabled:opacity-45 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <i class="bi bi-receipt"></i>
            <span>Finalizar Venta</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Ticket de Venta -->
    <AccountPosTicketModal
      :mostrar="ticketModalAbierto"
      :carrito="carrito"
      :cuentas="cuentas"
      :clientes="clientes"
      v-model:cuentaId="cuentaId"
      v-model:cuentaSecundariaId="cuentaSecundariaId"
      v-model:pagoMixto="pagoMixto"
      v-model:montoPrincipal="montoPrincipal"
      v-model:clienteId="clienteId"
      v-model:ivaPct="ivaPct"
      :subtotal="subtotal"
      :ivaMonto="ivaMonto"
      :total="total"
      :restantePagoMixto="restantePagoMixto"
      :cobrando="cobrando"
      :ticketReciente="ticketReciente"
      @cerrar="cerrarTicketVenta"
      @cobrar="cobrarVenta"
      @nueva-venta="cerrarTicketVenta"
    />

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
