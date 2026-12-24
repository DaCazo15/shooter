<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useToast } from '../../../composables/useToast'

const props = defineProps({
  metodo: {
    type: Object,
    required: true
  },
  datosReceptor: {
    type: Object,
    default: () => ({})
  },
  montoUsd: {
    type: Number,
    required: true
  },
  referencia: {
    type: String,
    required: true
  },
  archivo: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:referencia', 'update:archivo'])

const toast = useToast()
const previewUrl = ref('')

watch(
  () => props.archivo,
  (nuevoArchivo) => {
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value)
      previewUrl.value = ''
    }
    if (nuevoArchivo && typeof URL?.createObjectURL === 'function') {
      previewUrl.value = URL.createObjectURL(nuevoArchivo)
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
})

const camposReceptor = computed(() => {
  const r = props.datosReceptor || {}
  const list = []
  if (r.banco) list.push({ label: 'Banco', value: r.banco })
  if (r.titular) list.push({ label: 'Titular', value: r.titular })
  if (r.cedula_rif) list.push({ label: 'Cédula / RIF', value: r.cedula_rif })
  if (r.telefono) list.push({ label: 'Teléfono', value: r.telefono })
  if (r.numero_cuenta) list.push({ label: 'Cuenta', value: r.numero_cuenta })
  if (r.identificador_crypto) list.push({ label: 'ID / Wallet', value: r.identificador_crypto })
  if (r.red_crypto) list.push({ label: 'Red', value: r.red_crypto })
  return list
})

const copiarDato = async (label, value) => {
  try {
    await navigator.clipboard.writeText(String(value))
    toast.success(`${label} copiado`)
  } catch {
    toast.info(String(value))
  }
}

const onFileChange = (event) => {
  const file = event.target?.files?.[0] || null
  if (!file) return
  emit('update:archivo', file)
}
</script>

<template>
  <div class="space-y-3">
    <!-- Datos de pago del receptor (1 solo nivel plano) -->
    <div class="p-3.5 rounded-2xl bg-white border border-brand-border space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-extrabold text-brand-ink">Datos para {{ metodo.nombre }}</span>
        <span class="text-xs font-extrabold text-brand-primary">${{ montoUsd }}</span>
      </div>

      <div v-if="camposReceptor.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div
          v-for="item in camposReceptor"
          :key="item.label"
          class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-brand-surface border border-brand-border/60"
        >
          <div class="min-w-0">
            <span class="block text-[10px] text-gray-500">{{ item.label }}</span>
            <span class="block font-bold text-brand-ink truncate">{{ item.value }}</span>
          </div>
          <button
            type="button"
            @click="copiarDato(item.label, item.value)"
            class="text-[11px] font-bold text-brand-primary hover:underline shrink-0 cursor-pointer"
          >
            Copiar
          </button>
        </div>
      </div>

      <p v-else class="text-[11px] text-gray-500">
        Datos receptores configurables en Supabase (<code class="font-mono text-[10px]">config_cobro_plataforma</code>). Realiza el pago con fecha de hoy y adjunta tu capture abajo.
      </p>
    </div>

    <!-- Número de referencia + Capture en el mismo formulario -->
    <div class="p-3.5 rounded-2xl bg-white border border-brand-border space-y-3">
      <div>
        <label for="pasarela-referencia" class="block text-xs font-bold text-brand-ink mb-1">
          Número de referencia / TXID
        </label>
        <input
          id="pasarela-referencia"
          data-testid="pasarela-referencia-input"
          :value="referencia"
          type="text"
          inputmode="text"
          maxlength="64"
          placeholder="Ej. 00482915 o hash TXID"
          @input="$emit('update:referencia', $event.target.value)"
          class="w-full px-3 py-2 rounded-xl border border-brand-border bg-brand-surface text-xs font-semibold text-brand-ink focus:bg-white focus:ring-2 focus:ring-brand-primary focus:outline-none"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-brand-ink mb-1">
          Capture o comprobante del pago
        </label>

        <label
          v-if="!archivo"
          class="flex items-center justify-center gap-2 px-3 py-4 rounded-xl border border-dashed border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-gray-600 cursor-pointer transition"
        >
          <i class="bi bi-image text-base text-brand-primary"></i>
          <span>Subir captura (JPG, PNG o WebP)</span>
          <input
            data-testid="pasarela-comprobante-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            @change="onFileChange"
          />
        </label>

        <div
          v-else
          class="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-brand-border bg-brand-surface"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <img
              v-if="previewUrl"
              :src="previewUrl"
              alt="Vista previa comprobante"
              class="w-11 h-11 rounded-lg object-cover border border-brand-border shrink-0"
            />
            <div class="min-w-0">
              <p class="text-xs font-bold text-brand-ink truncate">{{ archivo.name }}</p>
              <p class="text-[10px] text-emerald-700 font-semibold">Comprobante listo para revisión</p>
            </div>
          </div>

          <button
            type="button"
            @click="$emit('update:archivo', null)"
            class="px-2.5 py-1 rounded-lg bg-white border border-brand-border text-[11px] font-bold text-gray-600 hover:text-red-600 cursor-pointer shrink-0"
          >
            Cambiar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
