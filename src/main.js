import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { useAuthStore } from './stores/authStore'
import { useToast } from './composables/useToast'
import { initNativeShell } from './utils/platform'

// styles
import './assets/main.css'

const app = createApp(App)

app.config.errorHandler = (err) => {
  console.error('Error global en Wanter:', err)
  const toast = useToast()
  toast.error(err?.message || 'Ocurrió un error inesperado.')
}

// Pinia setup
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
app.use(pinia)

// Router setup
app.use(router)

// Iniciar sincronización de sesión con Supabase Auth
useAuthStore(pinia).initAuth()

app.mount('#app')
initNativeShell()
