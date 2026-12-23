<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminNav from '../../components/layout/AdminNav.vue'
import AdminTabs from '../../components/layout/AdminTabs.vue'
import AdminBottomNav from '../../components/layout/AdminBottomNav.vue'
import AdminFooter from '../../components/layout/AdminFooter.vue'
import CopilotoComponent from '../../components/copiloto/CopilotoComponent.vue'
import { isCalcChatFullscreen } from '../../composables/useCalculadoraChats'
import { useOfflineSync } from '../../composables/useOfflineSync'
import { setStatusBarAppearance } from '../../utils/platform'

const route = useRoute()
const isTallerStudio = computed(() => route.name === 'dashboard-taller')
const hideChrome = computed(() => isCalcChatFullscreen.value || isTallerStudio.value)

const { isOnline, pendingCount, isSyncing, refreshPendingCount, syncNow } = useOfflineSync()

onMounted(async () => {
  await refreshPendingCount()
  if (isOnline.value) {
    syncNow({ silent: true })
  }
})

watch(hideChrome, (hidden) => {
  setStatusBarAppearance(!hidden)
})
</script>

<template>
  <div
    class="flex flex-col bg-brand-surface"
    :class="isCalcChatFullscreen ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'"
  >
    <AdminNav v-if="!hideChrome" />
    <AdminTabs v-if="!hideChrome" />

    <div
      v-if="!isOnline || pendingCount > 0 || isSyncing"
      class="w-full px-4 py-1.5 text-xs font-medium flex flex-wrap items-center justify-center gap-2 border-b transition-colors"
      :class="!isOnline
        ? 'bg-amber-500/15 text-amber-900 border-amber-500/30'
        : isSyncing
          ? 'bg-sky-500/15 text-sky-900 border-sky-500/30'
          : 'bg-emerald-500/15 text-emerald-900 border-emerald-500/30'"
    >
      <span
        class="inline-block w-2 h-2 rounded-full"
        :class="!isOnline ? 'bg-amber-500 animate-pulse' : isSyncing ? 'bg-sky-500 animate-ping' : 'bg-emerald-500'"
      ></span>
      <span v-if="!isOnline">
        Modo sin conexión · Los cambios se guardan localmente
        <template v-if="pendingCount > 0"> ({{ pendingCount }} pendiente{{ pendingCount === 1 ? '' : 's' }})</template>
      </span>
      <span v-else-if="isSyncing">
        Sincronizando {{ pendingCount }} cambio{{ pendingCount === 1 ? '' : 's' }} con Wanter Cloud...
      </span>
      <span v-else>
        {{ pendingCount }} cambio{{ pendingCount === 1 ? '' : 's' }} por sincronizar
      </span>
      <button
        v-if="isOnline && pendingCount > 0 && !isSyncing"
        type="button"
        class="px-2.5 py-0.5 rounded-full bg-brand-primary text-white text-[11px] font-semibold hover:opacity-90 transition cursor-pointer"
        @click="syncNow({ silent: false })"
      >
        Sincronizar ahora
      </button>
    </div>

    <main
      class="flex-1 w-full mx-auto"
      :class="isCalcChatFullscreen
        ? 'max-w-4xl min-h-0 flex flex-col overflow-hidden p-0'
        : isTallerStudio
          ? 'w-full flex flex-col pb-safe'
          : 'max-w-7xl p-4 pb-24 sm:p-6 md:pb-8 lg:p-8'"
    >
      <router-view v-slot="{ Component }">
        <transition name="fade-slide" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <div v-if="!hideChrome" class="hidden md:block">
      <AdminFooter />
    </div>

    <AdminBottomNav v-if="!hideChrome" />

    <!-- Copiloto IA Global para todo el Dashboard -->
    <CopilotoComponent v-show="!hideChrome" />
  </div>
</template>

<style scoped>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
