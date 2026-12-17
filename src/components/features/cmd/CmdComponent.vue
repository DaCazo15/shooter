<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useCmdStore } from '../../../stores/cmdStore'
import { useAuthStore } from '../../../stores/authStore'
import { resolverUid } from '../../../utils/resolverUid'
import CmdWebSections from './CmdWebSections.vue'
import CmdFooterSettings from './CmdFooterSettings.vue'
import CmdLinktreeSettings from './CmdLinktreeSettings.vue'
import CmdLegalSettings from './CmdLegalSettings.vue'
import CmdThemeSelector from './CmdThemeSelector.vue'

const route = useRoute()
const cmdStore = useCmdStore()
const authStore = useAuthStore()

const pestanaActiva = ref('editor') // 'editor' | 'footer' | 'linktree' | 'legal'
const guardadoExitoso = ref(false)

const sincronizarPestanaDesdeRuta = () => {
  if (route.query?.tab && ['editor', 'footer', 'linktree', 'legal'].includes(route.query.tab)) {
    pestanaActiva.value = route.query.tab
  }
}

onMounted(() => {
  const uid = resolverUid(authStore.user?.uid)
  cmdStore.cargarDeFirestore(uid)
  sincronizarPestanaDesdeRuta()
})

watch(() => route.query?.tab, () => {
  sincronizarPestanaDesdeRuta()
})

const handleGuardar = async () => {
  const uid = resolverUid(authStore.user?.uid)
  const ok = await cmdStore.guardarEnFirestore(uid)
  if (ok) {
    guardadoExitoso.value = true
    setTimeout(() => {
      guardadoExitoso.value = false
    }, 3500)
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-brand-border shadow-xs">
      <div>
        <div class="flex items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-md bg-brand-surface-alt text-brand-primary text-[11px] font-bold uppercase tracking-wider">
            CMD Builder & CMS
          </span>
        </div>
        <h1 class="text-2xl font-bold font-serif-title text-brand-ink mt-1">Constructor de Sitio Web & CMS</h1>
        <p class="text-xs text-gray-500">Personaliza tu web, Linktree, footer y políticas legales, todo en un solo lugar.</p>
      </div>

      <div class="flex items-center gap-3">
        <router-link
          :to="{ name: 'public-web', params: { subdominio: cmdStore.subdominio || 'wanter' } }"
          target="_blank"
          class="px-4 py-2 bg-brand-surface-alt hover:bg-brand-border text-brand-primary font-bold text-xs rounded-xl transition flex items-center gap-1.5"
        >
          <i class="bi bi-box-arrow-up-right"></i> Ver Web en Vivo
        </router-link>

        <button
          @click="handleGuardar"
          :disabled="cmdStore.guardando"
          class="px-6 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
        >
          <i v-if="cmdStore.guardando" class="bi bi-arrow-repeat animate-spin"></i>
          <i v-else class="bi bi-cloud-arrow-up-fill"></i>
          <span>{{ cmdStore.guardando ? 'Guardando...' : 'Publicar Cambios' }}</span>
        </button>
      </div>
    </div>

    <div v-if="guardadoExitoso" class="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
      <i class="bi bi-check-circle-fill text-emerald-600"></i>
      ¡Configuración publicada y sincronizada con éxito! Los cambios ya son visibles en tu enlace público.
    </div>

    <!-- Pestañas de Modo -->
    <div class="flex flex-wrap gap-2 border-b border-brand-border pb-2">
      <button
        @click="pestanaActiva = 'editor'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
        :class="pestanaActiva === 'editor' ? 'bg-brand-ink text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-layout-text-window-reverse"></i> Secciones de la Web
      </button>

      <button
        @click="pestanaActiva = 'footer'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
        :class="pestanaActiva === 'footer' ? 'bg-brand-ink text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-symmetry-horizontal"></i> Footer de la Web
      </button>

      <button
        @click="pestanaActiva = 'linktree'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
        :class="pestanaActiva === 'linktree' ? 'bg-brand-ink text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-diagram-2"></i> Perfil Linktree
      </button>

      <button
        @click="pestanaActiva = 'legal'"
        class="px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2"
        :class="pestanaActiva === 'legal' ? 'bg-brand-ink text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-brand-surface-alt'"
      >
        <i class="bi bi-shield-check"></i> Términos & Legal
      </button>
    </div>

    <!-- Ajustes Globales de Subdominio y Tienda (visibles en las pestañas web/footer/linktree) -->
    <div v-if="pestanaActiva !== 'legal'" class="bg-white p-5 rounded-2xl border border-brand-border shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre / Título de la Tienda</label>
        <input
          v-model="cmdStore.tituloSitio"
          type="text"
          placeholder="Wanter Atelier"
          class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-semibold"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Subdominio / Slug de la Tienda</label>
        <div class="flex items-center">
          <span class="px-3 py-2 bg-gray-100 border border-r-0 border-brand-border text-gray-500 text-xs rounded-l-xl">
            wanter.com/web/
          </span>
          <input
            v-model="cmdStore.subdominio"
            type="text"
            placeholder="mitienda"
            class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-r-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold text-brand-primary"
          />
        </div>
      </div>
    </div>

    <!-- Selector de Tema Visual de la Tienda Pública -->
    <CmdThemeSelector v-if="pestanaActiva !== 'legal'" />

    <!-- 1. PESTAÑA: SECCIONES DE LA WEB -->
    <CmdWebSections v-if="pestanaActiva === 'editor'" />

    <!-- 2. PESTAÑA: FOOTER DE LA WEB -->
    <CmdFooterSettings v-if="pestanaActiva === 'footer'" />

    <!-- 3. PESTAÑA: LINKTREE -->
    <CmdLinktreeSettings v-if="pestanaActiva === 'linktree'" />

    <!-- 4. PESTAÑA: TÉRMINOS & LEGAL -->
    <CmdLegalSettings v-if="pestanaActiva === 'legal'" />
  </div>
</template>
