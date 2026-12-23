<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useCmdStore } from '../../../stores/cmdStore'
import { useAuthStore } from '../../../stores/authStore'
import { useCatalogo } from '../../../composables/useCatalogo'
import { useWhatsApp } from '../../../composables/useWhatsApp'
import { useOfflineSync } from '../../../composables/useOfflineSync'
import { useToast } from '../../../composables/useToast'
import { resolverUid } from '../../../utils/resolverUid'
import CmdVerificationGate from './CmdVerificationGate.vue'
import CmdLeftSidebar from './CmdLeftSidebar.vue'
import CmdRightInspector from './CmdRightInspector.vue'
import CmdLivePreview from './CmdLivePreview.vue'

const route = useRoute()
const cmdStore = useCmdStore()
const authStore = useAuthStore()
const { catalogo, iniciarEscuchaCatalogo, detenerEscucha: detenerCatalogo } = useCatalogo()
const { whatsappConfigurado } = useWhatsApp()
const { isOnline, notifyOfflineRequired } = useOfflineSync()
const toast = useToast()

const seccionActiva = ref('hero')
const previewMode = ref('web') // 'web' | 'linktree'
const leftSidebarAbierto = ref(false)
const rightInspectorAbierto = ref(false)
const guardadoExitoso = ref(false)
const previewRef = ref(null)

const scrollAPreview = () => {
  nextTick(() => {
    const el = previewRef.value
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  })
}

const etiquetaSeccionActiva = computed(() => {
  if (seccionActiva.value === 'footer') return 'Footer'
  if (seccionActiva.value === 'linktree') return 'Linktree'
  if (seccionActiva.value === 'legal') return 'Legal'
  const bloque = cmdStore.bloquesWeb.find(b => b.id === seccionActiva.value)
  return bloque?.tipo?.split(' ')[0] || 'Sección'
})

const abrirInspector = (seccionId) => {
  seccionActiva.value = seccionId
  if (seccionId === 'linktree') previewMode.value = 'linktree'
  else if (seccionId !== 'legal') previewMode.value = 'web'
  leftSidebarAbierto.value = false
  rightInspectorAbierto.value = true
}

const sincronizarPestanaDesdeRuta = () => {
  const tab = String(route.query?.tab || '')
  if (tab === 'footer' || tab === 'linktree' || tab === 'legal') {
    abrirInspector(tab)
  } else if (tab === 'editor') {
    previewMode.value = 'web'
  }
}

onMounted(async () => {
  const uid = resolverUid(authStore.user?.uid)
  iniciarEscuchaCatalogo()
  await cmdStore.cargarDeFirestore(uid)
  if (authStore.user?.businessName && authStore.user.businessName !== 'Mi Negocio') {
    const necesitaSyncEmpresa =
      !cmdStore.tituloSitio || cmdStore.tituloSitio === 'Wanter Atelier' || cmdStore.subdominio === 'wanter'
    if (necesitaSyncEmpresa) {
      cmdStore.actualizarNombreEmpresa(authStore.user.businessName)
      if (uid) {
        await cmdStore.guardarEnFirestore(uid)
      }
    }
  }
  if (!cmdStore.footerConfig?.whatsapp && authStore.user?.whatsapp) {
    cmdStore.footerConfig.whatsapp = authStore.user.whatsapp
  }
  sincronizarPestanaDesdeRuta()
})

onBeforeUnmount(() => {
  detenerCatalogo()
})

watch(() => route.query?.tab, () => {
  sincronizarPestanaDesdeRuta()
})

watch(isOnline, (online) => {
  if (!online) {
    leftSidebarAbierto.value = false
    rightInspectorAbierto.value = false
  }
})

const handleGuardar = async () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  const uid = resolverUid(authStore.user?.uid)
  const cleanTitulo = (cmdStore.tituloSitio || '').trim()
  try {
    if (cleanTitulo && cleanTitulo !== authStore.user?.businessName) {
      await authStore.updateProfile({ businessName: cleanTitulo })
    }
    const ok = await cmdStore.guardarEnFirestore(uid)
    if (ok) {
      guardadoExitoso.value = true
      setTimeout(() => {
        guardadoExitoso.value = false
      }, 3500)
    } else if (cmdStore.errorGuardado) {
      toast.error(cmdStore.errorGuardado)
    }
  } catch (err) {
    toast.error(err?.message || 'No se pudo publicar la configuración')
  }
}
</script>

<template>
  <CmdVerificationGate v-if="!authStore.canUseCmd" />
  <div v-else class="space-y-4">
    <!-- Cabecera compacta + Publicar -->
    <div class="flex flex-wrap items-center justify-between gap-2.5">
      <h1 class="text-xl sm:text-2xl font-extrabold text-brand-ink flex items-center gap-2">
        <span class="w-9 h-9 rounded-xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-base shrink-0" aria-hidden="true">
          <i class="bi bi-window-sidebar"></i>
        </span>
        <span>Constructor de Sitio Web</span>
      </h1>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="handleGuardar"
          :disabled="cmdStore.guardando || !isOnline"
          class="px-4 py-2 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
          :class="!isOnline
            ? 'bg-zinc-300 text-zinc-500 cursor-not-allowed grayscale'
            : 'bg-brand-primary hover:bg-brand-primary-hover text-white cursor-pointer disabled:opacity-50'"
        >
          <i v-if="!isOnline" class="bi bi-wifi-off"></i>
          <i v-else-if="cmdStore.guardando" class="bi bi-arrow-repeat animate-spin"></i>
          <i v-else class="bi bi-cloud-arrow-up-fill"></i>
          <span>{{ !isOnline ? 'Sin conexión' : cmdStore.guardando ? 'Guardando...' : 'Publicar Cambios' }}</span>
        </button>
      </div>
    </div>

    <!-- Aviso si perdió internet estando dentro del Constructor -->
    <div
      v-if="!isOnline"
      data-testid="cmd-offline-lock-banner"
      class="p-3.5 bg-zinc-100 text-zinc-700 border border-zinc-300 rounded-2xl text-xs font-semibold flex items-center gap-2.5"
    >
      <i class="bi bi-wifi-off text-zinc-500 text-base shrink-0"></i>
      <span>
        Sin conexión a internet. Esta sección quedó inhabilitada; si sales de aquí no podrás volver a entrar hasta reconectarte.
      </span>
    </div>

    <div
      :inert="!isOnline"
      class="space-y-4 transition-opacity"
      :class="!isOnline ? 'pointer-events-none opacity-50 grayscale select-none' : ''"
    >

    <!-- Confirmación -->
    <div v-if="guardadoExitoso" class="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
      <i class="bi bi-check-circle-fill text-emerald-600"></i>
      <span>¡Configuración publicada y sincronizada con éxito!</span>
    </div>

    <!-- Alerta WhatsApp faltante en Ecommerce -->
    <div
      v-if="cmdStore.tipoSitio === 'ecommerce' && !whatsappConfigurado"
      data-testid="whatsapp-missing-alert"
      class="p-3.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
    >
      <div class="flex items-start gap-2">
        <i class="bi bi-exclamation-triangle-fill text-amber-600 text-sm mt-0.5 shrink-0"></i>
        <p class="text-[11px] leading-snug">
          <strong class="block text-xs">Falta tu número de WhatsApp para recibir pedidos</strong>
          Configúralo en el Footer para cerrar ventas por chat.
        </p>
      </div>
      <button
        type="button"
        @click="abrirInspector('footer')"
        class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition shrink-0 cursor-pointer"
      >
        Configurar WhatsApp
      </button>
    </div>

    <!-- Barra flotante de controles (izq: Estructura / der: Inspector) -->
    <div class="sticky top-18 z-30 flex items-center justify-between gap-2">
      <button
        type="button"
        data-testid="cmd-left-btn"
        @click="rightInspectorAbierto = false; leftSidebarAbierto = true"
        class="px-3.5 py-2.5 rounded-2xl bg-white hover:bg-brand-surface-alt border border-brand-border shadow-md text-xs font-extrabold text-brand-ink transition flex items-center gap-2 cursor-pointer"
      >
        <i class="bi bi-layout-sidebar text-brand-primary"></i>
        <span>Estructura &amp; Diseño</span>
      </button>

      <button
        type="button"
        data-testid="cmd-right-btn"
        @click="leftSidebarAbierto = false; rightInspectorAbierto = true"
        class="px-3.5 py-2.5 rounded-2xl bg-brand-primary hover:bg-brand-primary-hover text-white shadow-md text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
      >
        <i class="bi bi-sliders"></i>
        <span>Editar: {{ etiquetaSeccionActiva }}</span>
      </button>
    </div>

    <!-- Centro: Vista previa en vivo -->
    <div ref="previewRef" class="scroll-mt-32">
      <CmdLivePreview
        v-model:preview-mode="previewMode"
        :selected-section="seccionActiva"
        :productos="catalogo"
        @select-section="abrirInspector"
      />
    </div>

    <!-- Sidebar Izquierdo (Estructura, Modelo, Tema, Capas) -->
    <CmdLeftSidebar
      :open="leftSidebarAbierto"
      :seccion-activa="seccionActiva"
      @close="leftSidebarAbierto = false"
      @open-inspector="abrirInspector"
      @set-preview-mode="(m) => { if (m) previewMode = m }"
    />

    <!-- Sidebar Derecho (Inspector del bloque / Footer / Linktree / Legal) -->
    <CmdRightInspector
      :open="rightInspectorAbierto"
      :seccion-id="seccionActiva"
      @close="rightInspectorAbierto = false"
      @scroll-preview="scrollAPreview"
    />
    </div>
  </div>
</template>
