<script setup>
import { ref, computed } from 'vue'
import { useCmdStore } from '../../../stores/cmdStore'
import { getStoreTheme } from '../../../config/storeThemes'
import { buildPublicStoreLinks } from '../../../utils/subdomain'

const props = defineProps({
  previewMode: { type: String, default: 'web' }, // 'web' | 'linktree'
  selectedSection: { type: String, default: 'hero' },
  productos: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:previewMode', 'select-section'])

const cmdStore = useCmdStore()
const viewport = ref('mobile') // 'mobile' | 'desktop'

const themeColors = computed(() => getStoreTheme(cmdStore.temaId).colors)
const storeLinks = computed(() => buildPublicStoreLinks(cmdStore.tituloSitio || cmdStore.subdominio))
const bloquesActivos = computed(() => cmdStore.bloquesWeb.filter(b => b.activo))
const productosDemo = computed(() => {
  if (props.productos.length > 0) return props.productos.slice(0, 4)
  return [
    { id: 'prev_1', titulo: 'Producto Ejemplo 1', precio: 24, imagen: '' },
    { id: 'prev_2', titulo: 'Producto Ejemplo 2', precio: 18, imagen: '' }
  ]
})
</script>

<template>
  <div class="space-y-3">
    <!-- Barra de vista previa (Web / Linktree + Móvil / Escritorio) -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="inline-flex p-1 bg-white border border-brand-border rounded-xl">
        <button
          type="button"
          @click="$emit('update:previewMode', 'web')"
          class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer"
          :class="previewMode === 'web' ? 'bg-brand-primary text-white' : 'text-gray-500 hover:text-brand-ink'"
        >
          <i class="bi bi-window mr-1"></i>Sitio Web
        </button>
        <button
          type="button"
          @click="$emit('update:previewMode', 'linktree')"
          class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer"
          :class="previewMode === 'linktree' ? 'bg-brand-primary text-white' : 'text-gray-500 hover:text-brand-ink'"
        >
          <i class="bi bi-diagram-2 mr-1"></i>Linktree
        </button>
      </div>

      <div class="hidden sm:inline-flex p-1 bg-white border border-brand-border rounded-xl">
        <button
          type="button"
          @click="viewport = 'mobile'"
          class="px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer"
          :class="viewport === 'mobile' ? 'bg-brand-ink text-white' : 'text-gray-500'"
          title="Vista móvil"
        >
          <i class="bi bi-phone"></i>
        </button>
        <button
          type="button"
          @click="viewport = 'desktop'"
          class="px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer"
          :class="viewport === 'desktop' ? 'bg-brand-ink text-white' : 'text-gray-500'"
          title="Vista escritorio"
        >
          <i class="bi bi-laptop"></i>
        </button>
      </div>
    </div>

    <!-- Marco centrado del preview interactivo -->
    <div
      class="mx-auto transition-all duration-300 rounded-3xl border border-brand-border shadow-xl overflow-hidden bg-white"
      :class="viewport === 'mobile' ? 'max-w-[390px]' : 'max-w-4xl'"
    >
      <!-- Barra URL simulada -->
      <div class="px-3.5 py-2 bg-brand-surface border-b border-brand-border flex items-center justify-between text-[11px] text-gray-500">
        <div class="flex items-center gap-1.5 truncate">
          <i class="bi bi-lock-fill text-emerald-600 text-[10px]"></i>
          <span class="truncate font-semibold">
            {{ previewMode === 'linktree' ? storeLinks.linktreeHost : storeLinks.webHost }}
          </span>
        </div>
        <span class="text-[10px] font-bold text-brand-primary shrink-0">Toca un bloque para editar</span>
      </div>

      <!-- PREVIEW: SITIO WEB -->
      <div
        v-if="previewMode === 'web'"
        class="text-left"
        :style="{ backgroundColor: themeColors.bg, color: themeColors.ink }"
      >
        <!-- Header público -->
        <div
          class="px-4 py-3 flex items-center justify-between border-b"
          :style="{ backgroundColor: themeColors.surface, borderColor: themeColors.border }"
        >
          <span class="font-extrabold text-sm truncate">{{ cmdStore.tituloSitio || 'Mi Tienda' }}</span>
          <div class="flex items-center gap-2">
            <span
              v-if="cmdStore.tipoSitio === 'ecommerce'"
              class="px-2 py-1 rounded-lg text-[10px] font-bold text-white flex items-center gap-1"
              :style="{ backgroundColor: themeColors.primary }"
            >
              <i class="bi bi-bag"></i> Carrito (0)
            </span>
            <span v-else class="text-[10px] font-bold opacity-70">Vitrina</span>
          </div>
        </div>

        <!-- Bloques activos en orden -->
        <div v-for="bloque in bloquesActivos" :key="bloque.id">
          <!-- Cinta -->
          <div
            v-if="bloque.id === 'cinta'"
            @click="emit('select-section', 'cinta')"
            class="px-3 py-1.5 text-center text-[11px] font-semibold cursor-pointer transition hover:opacity-90"
            :class="selectedSection === 'cinta' ? 'ring-2 ring-inset ring-brand-primary' : ''"
            :style="{ backgroundColor: bloque.contenido.bgColor, color: bloque.contenido.textColor }"
          >
            {{ bloque.contenido.texto || 'Mensaje promocional...' }}
          </div>

          <!-- Hero -->
          <div
            v-else-if="bloque.id === 'hero'"
            @click="emit('select-section', 'hero')"
            class="relative px-5 py-10 text-center text-white bg-cover bg-center cursor-pointer transition"
            :class="selectedSection === 'hero' ? 'ring-2 ring-inset ring-brand-primary' : ''"
            :style="{
              backgroundImage: bloque.contenido.imagenFondo
                ? `linear-gradient(${themeColors.heroOverlay}, ${themeColors.heroOverlay}), url(${bloque.contenido.imagenFondo})`
                : `linear-gradient(135deg, ${themeColors.ink}, ${themeColors.primary})`
            }"
          >
            <h2 class="text-lg font-extrabold leading-tight">
              {{ bloque.contenido.titulo || 'Título principal' }}
            </h2>
            <p class="text-xs opacity-90 mt-1.5 max-w-sm mx-auto">
              {{ bloque.contenido.subtitulo || 'Describe tu marca o propuesta.' }}
            </p>
            <div class="mt-4 flex flex-wrap justify-center gap-2">
              <span
                class="px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-white"
                :style="{ backgroundColor: themeColors.primary }"
              >
                {{ bloque.contenido.textoBoton || 'Ver Catálogo' }}
              </span>
              <span
                v-if="bloque.contenido.mostrarBotonWhatsApp"
                class="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white/15 border border-white/30"
              >
                <i class="bi bi-whatsapp mr-1"></i>{{ bloque.contenido.textoWhatsApp || 'WhatsApp' }}
              </span>
            </div>
          </div>

          <!-- Carrusel Destacados -->
          <div
            v-else-if="bloque.id === 'carrusel'"
            @click="emit('select-section', 'carrusel')"
            class="p-4 cursor-pointer transition"
            :class="selectedSection === 'carrusel' ? 'ring-2 ring-inset ring-brand-primary' : ''"
            :style="{ backgroundColor: themeColors.surfaceAlt }"
          >
            <p class="text-xs font-extrabold">{{ bloque.contenido.titulo }}</p>
            <p class="text-[11px] opacity-70">{{ bloque.contenido.subtitulo }}</p>
          </div>

          <!-- Catálogo -->
          <div
            v-else-if="bloque.id === 'catalogo'"
            @click="emit('select-section', 'catalogo')"
            class="p-4 space-y-3 cursor-pointer transition"
            :class="selectedSection === 'catalogo' ? 'ring-2 ring-inset ring-brand-primary' : ''"
          >
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-extrabold">{{ bloque.contenido.titulo || 'Catálogo' }}</h3>
              <span v-if="bloque.contenido.mostrarBuscador" class="text-[10px] opacity-60">
                <i class="bi bi-search mr-1"></i>Buscar
              </span>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div
                v-for="prod in productosDemo"
                :key="prod.id"
                class="p-2.5 rounded-xl border flex flex-col justify-between gap-2"
                :style="{ backgroundColor: themeColors.surface, borderColor: themeColors.border }"
              >
                <div
                  class="h-20 rounded-lg bg-cover bg-center flex items-center justify-center text-gray-400"
                  :style="{
                    backgroundColor: themeColors.surfaceAlt,
                    backgroundImage: prod.imagen ? `url(${prod.imagen})` : 'none'
                  }"
                >
                  <i v-if="!prod.imagen" class="bi bi-image text-lg"></i>
                </div>
                <div>
                  <p class="text-[11px] font-bold truncate">{{ prod.titulo }}</p>
                  <p class="text-xs font-extrabold" :style="{ color: themeColors.primary }">
                    ${{ Number(prod.precio || 0).toFixed(2) }}
                  </p>
                </div>
                <span
                  class="py-1 rounded-lg text-center text-[10px] font-bold text-white"
                  :style="{ backgroundColor: themeColors.primary }"
                >
                  {{ cmdStore.tipoSitio === 'ecommerce' ? 'Agregar' : 'Pedir' }}
                </span>
              </div>
            </div>
          </div>

          <!-- CTA -->
          <div
            v-else-if="bloque.id === 'cta'"
            @click="emit('select-section', 'cta')"
            class="p-5 text-center space-y-2 cursor-pointer transition"
            :class="selectedSection === 'cta' ? 'ring-2 ring-inset ring-brand-primary' : ''"
            :style="{ backgroundColor: themeColors.surfaceAlt }"
          >
            <h3 class="text-sm font-extrabold">{{ bloque.contenido.titulo }}</h3>
            <p class="text-[11px] opacity-75">{{ bloque.contenido.descripcion }}</p>
            <span
              class="inline-block px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-white"
              :style="{ backgroundColor: themeColors.primary }"
            >
              {{ bloque.contenido.textoBoton }}
            </span>
          </div>
        </div>

        <!-- Footer -->
        <div
          @click="emit('select-section', 'footer')"
          class="p-4 border-t text-xs space-y-1 cursor-pointer transition"
          :class="selectedSection === 'footer' ? 'ring-2 ring-inset ring-brand-primary' : ''"
          :style="{ backgroundColor: themeColors.ink, color: '#F9F9F6', borderColor: themeColors.border }"
        >
          <p class="font-extrabold">{{ cmdStore.footerConfig.nombreMarca || cmdStore.tituloSitio }}</p>
          <p class="text-[11px] opacity-75">{{ cmdStore.footerConfig.descripcion }}</p>
          <p class="text-[10px] opacity-60">{{ cmdStore.footerConfig.horario }}</p>
        </div>
      </div>

      <!-- PREVIEW: LINKTREE -->
      <div
        v-else
        @click="emit('select-section', 'linktree')"
        class="p-6 text-center space-y-4 min-h-[380px] cursor-pointer"
        :style="{ backgroundColor: cmdStore.linktree.colorFondo, color: '#FFFFFF' }"
      >
        <div class="w-16 h-16 mx-auto rounded-2xl bg-white/15 flex items-center justify-center text-2xl font-extrabold">
          {{ (cmdStore.tituloSitio || 'W')[0].toUpperCase() }}
        </div>
        <div>
          <h3 class="text-base font-extrabold">{{ cmdStore.tituloSitio || 'Mi Marca' }}</h3>
          <p class="text-xs opacity-80 mt-1">{{ cmdStore.linktree.bio || 'Bio de tu perfil Linktree' }}</p>
        </div>
        <div class="space-y-2.5 max-w-xs mx-auto pt-2">
          <div
            v-for="enlace in (cmdStore.linktree.enlaces || []).filter(e => e.activo !== false)"
            :key="enlace.id || enlace.titulo"
            class="py-2.5 px-4 rounded-xl text-xs font-bold shadow-xs"
            :style="{ backgroundColor: cmdStore.linktree.colorBoton, color: cmdStore.linktree.colorTextoBoton }"
          >
            {{ enlace.titulo }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
