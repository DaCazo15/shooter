<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { useCmdStore } from '../../stores/cmdStore'
import { useOfflineSync } from '../../composables/useOfflineSync'
import { buildPublicStoreLinks, isWanterzHost } from '../../utils/subdomain'
import NavbarLogo from './navbar/NavbarLogo.vue'
import NavbarQuickActions from './navbar/NavbarQuickActions.vue'
import NavbarNotifications from './navbar/NavbarNotifications.vue'
import NavbarProfileDropdown from './navbar/NavbarProfileDropdown.vue'

const router = useRouter()
const authStore = useAuthStore()
const cmdStore = useCmdStore()
const { isOnline, notifyOfflineRequired } = useOfflineSync()

const handleLogout = async () => {
  await authStore.logout()
  router.push({ name: 'login' })
}

const abrirWeb = () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  const links = buildPublicStoreLinks(cmdStore.tituloSitio || cmdStore.subdominio)
  window.open(isWanterzHost() ? links.webUrl : links.webPath, '_blank')
}

const abrirLinktree = () => {
  if (!isOnline.value) {
    notifyOfflineRequired()
    return
  }
  const links = buildPublicStoreLinks(cmdStore.tituloSitio || cmdStore.subdominio)
  window.open(isWanterzHost() ? links.linktreeUrl : links.linktreePath, '_blank')
}
</script>

<template>
  <header class="bg-brand-ink text-white border-b border-brand-ink-soft sticky top-0 z-40 shadow-sm pt-safe">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <NavbarLogo />

        <div class="flex items-center gap-2.5 sm:gap-3">
          <NavbarQuickActions
            :offline="!isOnline"
            @open-web="abrirWeb"
            @open-linktree="abrirLinktree"
          />
          <NavbarNotifications />
          <NavbarProfileDropdown
            :user="authStore.user"
            @logout="handleLogout"
          />
        </div>
      </div>
    </div>
  </header>
</template>
