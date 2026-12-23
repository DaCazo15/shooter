<script setup>
import { ref, watch } from 'vue'
import { STICKERS_SVG } from './tallerConstants'
import { buscarImagenesPublicas, generarQrConLogo } from '../../../composables/useTaller'
import { useOfflineSync } from '../../../composables/useOfflineSync'

const { isOnline, notifyOfflineRequired } = useOfflineSync()

const props = defineProps({
  mode: { type: String, default: '' }, // 'url' | 'stock' | 'stickers' | 'qr' | ''
  businessLogo: { type: String, default: '/logo.png' }
})

const emit = defineEmits(['close', 'insert-image-url', 'insert-sticker', 'insert-qr'])

const imageUrl = ref('')
const stockQuery = ref('jewelry handmade craft')
const stockResults = ref([])
const searchingStock = ref(false)
const stockError = ref('')

const qrInput = ref('https://wanterz.com')
const qrLoading = ref(false)
const qrError = ref('')

const buscarStock = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  if (!stockQuery.value.trim()) return
  searchingStock.value = true
  stockError.value = ''
  try {
    stockResults.value = await buscarImagenesPublicas(stockQuery.value)
  } catch (err) {
    stockError.value = err?.message || 'Error consultando Openverse'
  } finally {
    searchingStock.value = false
  }
}

watch(
  () => props.mode,
  (m) => {
    if (m === 'stock' && stockResults.value.length === 0) {
      buscarStock()
    }
    if (m === 'url') {
      imageUrl.value = ''
    }
    qrError.value = ''
  }
)

const submitUrl = () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  const clean = imageUrl.value.trim()
  if (!clean) return
  emit('insert-image-url', clean)
  emit('close')
}

const submitQr = async () => {
  if (!qrInput.value.trim()) return
  qrLoading.value = true
  qrError.value = ''
  try {
    const src = await generarQrConLogo(qrInput.value, props.businessLogo || '/logo.png')
    emit('insert-qr', { qrData: qrInput.value.trim(), src })
    emit('close')
  } catch (err) {
    qrError.value = err?.message || 'No se pudo generar el QR'
  } finally {
    qrLoading.value = false
  }
}
</script>

<template>
  <div
    v-if="mode"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 pt-safe-4 pb-safe-4"
    @click.self="$emit('close')"
  >
    <div class="w-full max-w-xl bg-white rounded-3xl border border-brand-border shadow-2xl overflow-hidden max-h-full flex flex-col">
      <div class="px-5 py-4 border-b border-brand-border bg-brand-surface flex items-center justify-between shrink-0">
        <h3 class="text-sm font-extrabold text-brand-ink">
          <template v-if="mode === 'url'">Insertar imagen por URL</template>
          <template v-else-if="mode === 'stock'">Banco de imágenes públicas (Openverse)</template>
          <template v-else-if="mode === 'stickers'">Biblioteca de Stickers e Íconos SVG</template>
          <template v-else-if="mode === 'qr'">Generar código QR con logo de empresa</template>
        </h3>
        <button
          type="button"
          @click="$emit('close')"
          class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt flex items-center justify-center text-gray-500 cursor-pointer"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <!-- URL directa -->
      <form v-if="mode === 'url'" @submit.prevent="submitUrl" class="p-5 space-y-4">
        <div v-if="!isOnline" class="px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-700 text-[11px] font-semibold flex items-center gap-2">
          <i class="bi bi-wifi-off text-zinc-500 text-sm shrink-0"></i>
          <span>Sin conexión a internet. Esta herramienta quedó inhabilitada hasta reconectarte.</span>
        </div>
        <div :inert="!isOnline" :class="!isOnline ? 'opacity-50 grayscale pointer-events-none select-none' : ''">
          <label class="block text-xs font-bold text-gray-600 mb-1">URL de la imagen *</label>
          <input
            v-model="imageUrl"
            type="url"
            required
            :disabled="!isOnline"
            placeholder="https://images.unsplash.com/..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
          <p class="text-[11px] text-gray-400 mt-1">
            En Taller todas las imágenes se enlazan por URL (o desde el banco público) para mantener el lienzo ligero.
          </p>
        </div>

        <div v-if="imageUrl && isOnline" class="rounded-2xl border border-brand-border bg-brand-surface p-3 flex justify-center">
          <img :src="imageUrl" alt="Vista previa" class="max-h-40 rounded-xl object-contain" />
        </div>

        <div class="flex justify-end gap-2">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl border border-brand-border text-xs font-bold text-gray-600 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="!isOnline"
            class="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold cursor-pointer disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed"
          >
            Insertar en lienzo
          </button>
        </div>
      </form>

      <!-- Banco Openverse -->
      <div v-else-if="mode === 'stock'" class="p-5 space-y-4">
        <div v-if="!isOnline" class="px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-700 text-[11px] font-semibold flex items-center gap-2">
          <i class="bi bi-wifi-off text-zinc-500 text-sm shrink-0"></i>
          <span>Sin conexión a internet. El banco de imágenes quedó inhabilitado hasta reconectarte.</span>
        </div>
        <form @submit.prevent="buscarStock" class="flex gap-2" :inert="!isOnline" :class="!isOnline ? 'opacity-50 grayscale pointer-events-none select-none' : ''">
          <input
            v-model="stockQuery"
            type="text"
            :disabled="!isOnline"
            placeholder="Buscar fotos libres (gift, coffee, jewelry, flowers)..."
            class="flex-1 px-3.5 py-2 rounded-xl border border-brand-border text-xs font-semibold"
          />
          <button
            type="submit"
            :disabled="searchingStock || !isOnline"
            class="px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold cursor-pointer disabled:bg-zinc-300 disabled:text-zinc-500 disabled:cursor-not-allowed"
          >
            {{ searchingStock ? 'Buscando...' : 'Buscar' }}
          </button>
        </form>

        <p v-if="stockError" class="text-xs text-rose-600 font-semibold">{{ stockError }}</p>

        <div class="grid grid-cols-3 gap-2.5 max-h-80 overflow-y-auto">
          <button
            v-for="img in stockResults"
            :key="img.id"
            type="button"
            @click="$emit('insert-image-url', img.url); $emit('close')"
            class="group relative aspect-square rounded-2xl overflow-hidden border border-brand-border hover:border-brand-primary cursor-pointer"
          >
            <img :src="img.thumbnail" :alt="img.titulo" class="w-full h-full object-cover" />
            <span class="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[9px] px-1.5 py-0.5 truncate opacity-0 group-hover:opacity-100 transition">
              {{ img.autor }}
            </span>
          </button>
        </div>
      </div>

      <!-- Stickers SVG -->
      <div v-else-if="mode === 'stickers'" class="p-5">
        <div class="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-80 overflow-y-auto">
          <button
            v-for="stk in STICKERS_SVG"
            :key="stk.id"
            type="button"
            @click="$emit('insert-sticker', stk.id); $emit('close')"
            class="p-3 rounded-2xl border border-brand-border hover:border-brand-primary hover:bg-brand-primary-soft/50 flex flex-col items-center gap-2 transition cursor-pointer"
          >
            <svg :viewBox="stk.viewBox" class="w-8 h-8 fill-brand-accent">
              <path :d="stk.path" />
            </svg>
            <span class="text-[11px] font-bold text-brand-ink">{{ stk.label }}</span>
          </button>
        </div>
      </div>

      <!-- Generador QR -->
      <form v-else-if="mode === 'qr'" @submit.prevent="submitQr" class="p-5 space-y-4">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">
            URL o texto del código QR *
          </label>
          <textarea
            v-model="qrInput"
            rows="2"
            required
            placeholder="https://mitienda.wanter.app o información de contacto / catálogo"
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm"
          ></textarea>
          <p class="text-[11px] text-gray-500 mt-1">
            Se incrustará automáticamente el logo de tu empresa en el centro con corrección de errores nivel H.
          </p>
        </div>

        <p v-if="qrError" class="text-xs text-rose-600 font-semibold">{{ qrError }}</p>

        <div class="flex justify-end gap-2">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl border border-brand-border text-xs font-bold text-gray-600 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="qrLoading"
            class="px-5 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold cursor-pointer"
          >
            {{ qrLoading ? 'Generando...' : 'Generar QR e insertar' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
