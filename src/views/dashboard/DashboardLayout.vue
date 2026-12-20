<script setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminNav from '../../components/layout/AdminNav.vue'
import AdminTabs from '../../components/layout/AdminTabs.vue'
import AdminBottomNav from '../../components/layout/AdminBottomNav.vue'
import AdminFooter from '../../components/layout/AdminFooter.vue'
import CopilotoComponent from '../../components/copiloto/CopilotoComponent.vue'
import { isCalcChatFullscreen } from '../../composables/useCalculadoraChats'
import { setStatusBarAppearance } from '../../utils/platform'

const route = useRoute()
const isTallerStudio = computed(() => route.name === 'dashboard-taller')
const hideChrome = computed(() => isCalcChatFullscreen.value || isTallerStudio.value)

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
