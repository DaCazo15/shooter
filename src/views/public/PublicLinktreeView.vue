<script setup>
import { onMounted, computed, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useCmdStore } from '../../stores/cmdStore'
import { buildPublicStoreLinks, getHostnameSubdomain, isWanterzHost } from '../../utils/subdomain'
import { getStoreTheme, getStoreThemeCssVars } from '../../config/storeThemes'
import { DEFAULT_AVATAR_URL } from '../../utils/constants'
import gsap from 'gsap'

const route = useRoute()
const cmdStore = useCmdStore()

const storeTheme = computed(() => getStoreTheme(cmdStore.temaId))
const storeThemeVars = computed(() => getStoreThemeCssVars(cmdStore.temaId))
const storeLinks = computed(() => buildPublicStoreLinks(route.params.subdominio || cmdStore.subdominio || cmdStore.tituloSitio))
const enDominioWanterz = computed(() => isWanterzHost())

const enlacesActivos = computed(() => {
  if (!cmdStore.linktree?.enlaces) return []
  return cmdStore.linktree.enlaces.filter(e => e.activo !== false)
})

const animarEntrada = () => {
  nextTick(() => {
    // Animación de entrada de avatar y biografía
    gsap.fromTo('.gsap-linktree-header', 
      { y: 30, opacity: 0 },
      { duration: 0.8, y: 0, opacity: 1, ease: 'power3.out' }
    )

    // Animación en cascada de los botones de enlaces
    gsap.fromTo('.gsap-link-item',
      { y: 20, opacity: 0 },
      {
        duration: 0.6,
        y: 0,
        opacity: 1,
        stagger: 0.08,
        delay: 0.15,
        ease: 'back.out(1.5)'
      }
    )
  })
}

const cargarLinktree = async () => {
  const sub = route.params.subdominio || getHostnameSubdomain() || 'wanter'
  if (sub) {
    await cmdStore.cargarDeFirestore(sub)
  }
  animarEntrada()
}

onMounted(() => {
  cargarLinktree()
})

watch(() => route.params.subdominio, () => {
  cargarLinktree()
})

const getIcono = (enlace) => {
  if (enlace.icono) return enlace.icono
  if (enlace.red === 'whatsapp' || enlace.url?.includes('wa.me')) return 'bi bi-whatsapp'
  if (enlace.red === 'instagram' || enlace.url?.includes('instagram.com')) return 'bi bi-instagram'
  if (enlace.red === 'tiktok' || enlace.url?.includes('tiktok.com')) return 'bi bi-tiktok'
  if (enlace.red === 'facebook' || enlace.url?.includes('facebook.com')) return 'bi bi-facebook'
  if (enlace.red === 'telegram' || enlace.url?.includes('t.me')) return 'bi bi-telegram'
  return 'bi bi-link-45deg'
}

const getUrlDestino = (url) => {
  if (!url) return '#'
  if (url.startsWith('#') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:') || url.startsWith('tel:')) {
    return url
  }
  return `https://${url}`
}
</script>

<template>
  <div
    class="min-h-screen flex flex-col justify-between p-4 sm:p-6 pt-safe-4 pb-safe-4 antialiased transition-colors duration-300"
    :style="{ ...storeThemeVars, backgroundColor: cmdStore.linktree?.colorFondo || storeTheme.linktree.colorFondo }"
  >
    <!-- Contenedor Central -->
    <div class="w-full max-w-md mx-auto pt-8 pb-12 flex flex-col items-center text-center space-y-6">
      <!-- Encabezado / Avatar y Bio con GSAP -->
      <div class="gsap-linktree-header space-y-3 flex flex-col items-center">
        <div class="relative">
          <img
            :src="cmdStore.linktree?.avatarUrl || DEFAULT_AVATAR_URL"
            alt="Avatar"
            class="w-24 h-24 rounded-full object-cover border-4 border-store-primary-light shadow-xl"
          />
          <span class="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-2 border-store-ink rounded-full"></span>
        </div>

        <div>
          <h1 class="text-xl font-bold font-serif-title text-store-bg">
            {{ cmdStore.linktree?.titulo || cmdStore.linktree?.tituloPerfil || cmdStore.tituloSitio || 'Wanter Store' }}
          </h1>
          <p class="text-xs text-store-bg/70 mt-1.5 max-w-xs mx-auto leading-relaxed">
            {{ cmdStore.linktree?.bio || cmdStore.linktree?.biografia || 'Accede a nuestro catálogo exclusivo, pedidos personalizados y canales de atención.' }}
          </p>
        </div>
      </div>

      <!-- Spinner si está cargando de red -->
      <div v-if="cmdStore.cargando" class="py-8 flex justify-center items-center text-store-bg">
        <i class="bi bi-arrow-repeat animate-spin text-2xl"></i>
      </div>

      <!-- Enlaces con Animación GSAP -->
      <div v-else class="w-full space-y-3 pt-2">
        <a
          v-for="enlace in enlacesActivos"
          :key="enlace.id"
          :href="getUrlDestino(enlace.url)"
          target="_blank"
          rel="noopener noreferrer"
          class="gsap-link-item group w-full p-4 rounded-2xl flex items-center justify-between transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg"
          :style="{
            backgroundColor: cmdStore.linktree?.colorBoton || storeTheme.linktree.colorBoton,
            color: cmdStore.linktree?.colorTextoBoton || storeTheme.linktree.colorTextoBoton
          }"
        >
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-sm shadow-xs">
              <i :class="getIcono(enlace)"></i>
            </div>
            <span class="text-xs font-bold text-left tracking-wide">{{ enlace.etiqueta || enlace.titulo || 'Enlace' }}</span>
          </div>

          <i class="bi bi-arrow-up-right text-xs opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition"></i>
        </a>

        <!-- Botón Ver Web Principal -->
        <a
          v-if="enDominioWanterz"
          :href="storeLinks.webUrl"
          class="gsap-link-item block w-full p-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-store-bg text-xs font-bold transition text-center border border-white/10"
        >
          <i class="bi bi-globe me-1.5"></i> Visitar Tienda Completa
        </a>
        <RouterLink
          v-else
          :to="{ name: 'public-web', params: { subdominio: storeLinks.slug } }"
          class="gsap-link-item block w-full p-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-store-bg text-xs font-bold transition text-center border border-white/10"
        >
          <i class="bi bi-globe me-1.5"></i> Visitar Tienda Completa
        </RouterLink>
      </div>
    </div>

    <!-- Insignia obligatoria Wanter en esquina inferior derecha (14px minimalista) -->
    <div class="w-full flex justify-end pt-3">
      <RouterLink
        to="/"
        class="text-[14px] leading-none font-bold lowercase tracking-tight text-store-bg/65 hover:text-store-bg transition"
        aria-label="Wanter"
      >
        wanter
      </RouterLink>
    </div>
  </div>
</template>
