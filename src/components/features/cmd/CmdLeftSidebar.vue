<script setup>
import { computed, ref } from 'vue'
import { STORE_THEMES } from '../../../config/storeThemes'
import { useCmdStore } from '../../../stores/cmdStore'
import { useAuthStore } from '../../../stores/authStore'
import { useToast } from '../../../composables/useToast'
import { useBusinessNameCheck } from '../../../composables/useBusinessNameCheck'
import BusinessNameAvailability from '../../ui/BusinessNameAvailability.vue'
import { buildPublicStoreLinks } from '../../../utils/subdomain'

defineProps({
  open: { type: Boolean, default: false },
  seccionActiva: { type: String, default: 'hero' }
})

const emit = defineEmits(['close', 'open-inspector', 'set-preview-mode'])

const cmdStore = useCmdStore()
const authStore = useAuthStore()
const toast = useToast()
const storeLinks = computed(() => buildPublicStoreLinks(cmdStore.tituloSitio || cmdStore.subdominio))
const copiadoTipo = ref('')

const {
  checking: checkingBrand,
  available: brandAvailable,
  reason: brandReason,
  suggestions: brandSuggestions,
  verificarAhora: verificarMarcaAhora,
  programarVerificacion: programarVerificacionMarca
} = useBusinessNameCheck({ getExcludeUid: () => authStore.user?.uid || null })

const actualizarNombreEmpresa = (val) => {
  cmdStore.actualizarNombreEmpresa(val)
  programarVerificacionMarca(cmdStore.tituloSitio)
}

const elegirSugerenciaEmpresa = (alt) => {
  cmdStore.actualizarNombreEmpresa(alt)
  verificarMarcaAhora(cmdStore.tituloSitio)
}

const copiarEnlace = async (tipo, url) => {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
    } else if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    copiadoTipo.value = tipo
    toast.success('Enlace copiado al portapapeles')
    setTimeout(() => {
      if (copiadoTipo.value === tipo) copiadoTipo.value = ''
    }, 1800)
  } catch {
    toast.error('No se pudo copiar el enlace')
  }
}

const seleccionarSeccion = (id, previewMode = 'web') => {
  if (previewMode) emit('set-preview-mode', previewMode)
  emit('open-inspector', id)
  emit('close')
}
</script>

<template>
  <div>
    <div
      v-if="open"
      @click="$emit('close')"
      class="fixed inset-0 bg-black/45 backdrop-blur-xs z-50"
    ></div>

    <transition name="cmd-slide-left">
      <aside
        v-if="open"
        data-testid="cmd-left-sidebar"
        class="fixed inset-y-0 left-0 z-50 w-[86vw] max-w-sm bg-white border-r border-brand-border shadow-2xl flex flex-col pt-safe pb-safe"
      >
        <!-- Cabecera -->
        <div class="px-4 py-3.5 border-b border-brand-border bg-brand-surface flex items-center justify-between">
          <h3 class="text-sm font-extrabold text-brand-ink flex items-center gap-2">
            <i class="bi bi-layout-sidebar text-brand-primary"></i>
            <span>Estructura &amp; Diseño</span>
          </h3>
          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt text-gray-500 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar estructura"
          >
            <i class="bi bi-x-lg text-sm"></i>
          </button>
        </div>

        <!-- Contenido scrollable -->
        <div class="flex-1 overflow-y-auto p-4 space-y-5">
          <!-- Identidad y Dominios Automáticos -->
          <section class="space-y-3">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">Identidad de Empresa</p>
            <div>
              <label class="block text-xs font-bold text-gray-700 mb-1">Nombre de la Empresa</label>
              <input
                :value="cmdStore.tituloSitio"
                @input="actualizarNombreEmpresa($event.target.value)"
                type="text"
                placeholder="Wanter Atelier"
                class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold"
              />
              <p class="text-[10px] text-gray-400 mt-1">Solo letras, números y espacios (los espacios se convierten en -).</p>
              <BusinessNameAvailability
                :checking="checkingBrand"
                :available="brandAvailable"
                :reason="brandReason"
                :suggestions="brandSuggestions"
                @select="elegirSugerenciaEmpresa"
              />
            </div>

            <div class="p-3 bg-brand-surface border border-brand-border rounded-xl space-y-2" data-testid="auto-subdomains-preview">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">Enlaces Automáticos</p>
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="text-gray-500 font-semibold shrink-0">Web:</span>
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="font-bold text-brand-primary truncate">https://{{ storeLinks.webHost }}</span>
                  <button
                    type="button"
                    data-testid="copy-web-link"
                    @click="copiarEnlace('web', storeLinks.webUrl)"
                    title="Copiar enlace web"
                    aria-label="Copiar enlace web"
                    class="w-6 h-6 rounded-lg border border-brand-border bg-white hover:bg-brand-surface-alt text-gray-600 hover:text-brand-primary flex items-center justify-center shrink-0 transition cursor-pointer"
                  >
                    <i :class="copiadoTipo === 'web' ? 'bi bi-check2 text-emerald-600' : 'bi bi-clipboard'" class="text-[11px]"></i>
                  </button>
                </div>
              </div>
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="text-gray-500 font-semibold shrink-0">Linktree:</span>
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="font-bold text-brand-primary truncate">https://{{ storeLinks.linktreeHost }}</span>
                  <button
                    type="button"
                    data-testid="copy-linktree-link"
                    @click="copiarEnlace('linktree', storeLinks.linktreeUrl)"
                    title="Copiar enlace Linktree"
                    aria-label="Copiar enlace Linktree"
                    class="w-6 h-6 rounded-lg border border-brand-border bg-white hover:bg-brand-surface-alt text-gray-600 hover:text-brand-primary flex items-center justify-center shrink-0 transition cursor-pointer"
                  >
                    <i :class="copiadoTipo === 'linktree' ? 'bi bi-check2 text-emerald-600' : 'bi bi-clipboard'" class="text-[11px]"></i>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- Modelo de Sitio Web -->
          <section class="space-y-2 pt-3 border-t border-brand-border">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">Modelo de Sitio</p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="site-mode-landing"
                @click="cmdStore.cambiarTipoSitio('landing')"
                class="p-2.5 rounded-xl border-2 text-left transition cursor-pointer"
                :class="cmdStore.tipoSitio === 'landing'
                  ? 'border-brand-primary bg-brand-primary-soft/45'
                  : 'border-brand-border bg-brand-surface hover:bg-brand-surface-alt'"
              >
                <div class="flex items-center gap-1.5 text-xs font-extrabold text-brand-ink">
                  <i class="bi bi-layout-wtf text-brand-primary"></i>
                  <span>Landing</span>
                </div>
                <p class="text-[10px] text-gray-500 mt-0.5 leading-snug">Vitrina + consulta WhatsApp</p>
              </button>

              <button
                type="button"
                data-testid="site-mode-ecommerce"
                @click="cmdStore.cambiarTipoSitio('ecommerce')"
                class="p-2.5 rounded-xl border-2 text-left transition cursor-pointer"
                :class="cmdStore.tipoSitio === 'ecommerce'
                  ? 'border-brand-primary bg-brand-primary-soft/45'
                  : 'border-brand-border bg-brand-surface hover:bg-brand-surface-alt'"
              >
                <div class="flex items-center gap-1.5 text-xs font-extrabold text-brand-ink">
                  <i class="bi bi-cart-check-fill text-brand-primary"></i>
                  <span>Ecommerce</span>
                </div>
                <p class="text-[10px] text-gray-500 mt-0.5 leading-snug">Carrito + pedido WhatsApp</p>
              </button>
            </div>
          </section>

          <!-- Tema Visual -->
          <section class="space-y-2 pt-3 border-t border-brand-border">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">Paleta de Tienda</p>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="theme in STORE_THEMES"
                :key="theme.id"
                type="button"
                @click="cmdStore.aplicarTemaPreset(theme.id)"
                class="p-2.5 rounded-xl border text-left transition cursor-pointer space-y-1.5"
                :class="cmdStore.temaId === theme.id
                  ? 'border-brand-primary bg-brand-primary-soft/50 ring-1 ring-brand-primary/30'
                  : 'border-brand-border bg-brand-surface hover:bg-brand-surface-alt'"
              >
                <div class="flex items-center justify-between gap-1">
                  <span class="text-[11px] font-bold text-brand-ink truncate">{{ theme.nombre }}</span>
                  <i
                    v-if="cmdStore.temaId === theme.id"
                    class="bi bi-check-circle-fill text-brand-primary text-xs shrink-0"
                  ></i>
                </div>
                <div class="flex items-center gap-1">
                  <span class="w-4 h-4 rounded-md border border-black/10" :style="{ backgroundColor: theme.colors.bg }"></span>
                  <span class="w-4 h-4 rounded-md border border-black/10" :style="{ backgroundColor: theme.colors.surfaceAlt }"></span>
                  <span class="w-4 h-4 rounded-md border border-black/10" :style="{ backgroundColor: theme.colors.primary }"></span>
                </div>
              </button>
            </div>
          </section>

          <!-- Bloques de la Web -->
          <section class="space-y-2 pt-3 border-t border-brand-border">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">Capas de la Web</p>
            <div class="space-y-1.5">
              <div
                v-for="(bloque, index) in cmdStore.bloquesWeb"
                :key="bloque.id"
                class="p-2 rounded-xl border flex items-center justify-between gap-2 transition"
                :class="seccionActiva === bloque.id ? 'border-brand-primary bg-brand-primary-soft/30' : 'border-brand-border bg-brand-surface'"
              >
                <div class="flex items-center gap-2 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    :checked="bloque.activo"
                    @change="cmdStore.toggleBloqueWeb(bloque.id)"
                    class="w-3.5 h-3.5 accent-brand-primary rounded cursor-pointer shrink-0"
                  />
                  <button
                    type="button"
                    @click="seleccionarSeccion(bloque.id, 'web')"
                    class="text-left text-xs font-bold text-brand-ink truncate cursor-pointer flex items-center gap-1.5"
                    :class="{ 'line-through text-gray-400': !bloque.activo }"
                  >
                    <i :class="bloque.icono || 'bi bi-layers'" class="text-brand-primary"></i>
                    <span class="truncate">{{ bloque.tipo }}</span>
                  </button>
                </div>

                <div class="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    :disabled="index === 0"
                    @click="cmdStore.moverBloqueWeb(index, -1)"
                    class="p-1 text-gray-400 hover:text-brand-primary disabled:opacity-20 cursor-pointer"
                    title="Subir"
                  >
                    <i class="bi bi-arrow-up-short text-base"></i>
                  </button>
                  <button
                    type="button"
                    :disabled="index === cmdStore.bloquesWeb.length - 1"
                    @click="cmdStore.moverBloqueWeb(index, 1)"
                    class="p-1 text-gray-400 hover:text-brand-primary disabled:opacity-20 cursor-pointer"
                    title="Bajar"
                  >
                    <i class="bi bi-arrow-down-short text-base"></i>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <!-- Secciones adicionales -->
          <section class="space-y-2 pt-3 border-t border-brand-border">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">Secciones Adicionales</p>
            <div class="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                @click="seleccionarSeccion('footer', 'web')"
                class="px-3 py-2.5 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink flex items-center justify-between cursor-pointer"
              >
                <span><i class="bi bi-symmetry-horizontal text-brand-primary mr-2"></i>Footer de la Web</span>
                <i class="bi bi-chevron-right text-gray-400"></i>
              </button>

              <button
                type="button"
                @click="seleccionarSeccion('linktree', 'linktree')"
                class="px-3 py-2.5 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink flex items-center justify-between cursor-pointer"
              >
                <span><i class="bi bi-diagram-2 text-brand-primary mr-2"></i>Perfil Linktree</span>
                <i class="bi bi-chevron-right text-gray-400"></i>
              </button>

              <button
                type="button"
                @click="seleccionarSeccion('legal', '')"
                class="px-3 py-2.5 rounded-xl border border-brand-border bg-brand-surface hover:bg-brand-surface-alt text-xs font-bold text-brand-ink flex items-center justify-between cursor-pointer"
              >
                <span><i class="bi bi-shield-check text-brand-primary mr-2"></i>Términos &amp; Legal</span>
                <i class="bi bi-chevron-right text-gray-400"></i>
              </button>
            </div>
          </section>
        </div>

        <div class="p-3 border-t border-brand-border bg-brand-surface">
          <button
            type="button"
            @click="$emit('close')"
            class="w-full py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-extrabold cursor-pointer"
          >
            Ver Preview
          </button>
        </div>
      </aside>
    </transition>
  </div>
</template>

<style scoped>
.cmd-slide-left-enter-active,
.cmd-slide-left-leave-active {
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.cmd-slide-left-enter-from,
.cmd-slide-left-leave-to {
  transform: translateX(-100%);
}
</style>
