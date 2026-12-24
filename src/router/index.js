import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { getHostnameSubdomainInfo } from '../utils/subdomain'
import { isChunkLoadError, recoverFromChunkError } from '../utils/chunkRecovery'
import { setStatusBarAppearance } from '../utils/platform'
import { isDeviceOffline } from '../utils/offlineSync'
import { useOfflineSync } from '../composables/useOfflineSync'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: () => {
        // Si se accede mediante subdominio (<empresa>.wanterz.com o <empresa>-link.wanterz.com)
        const hostInfo = getHostnameSubdomainInfo()
        if (hostInfo?.subdominio) {
          return {
            name: hostInfo.mode === 'linktree' ? 'public-linktree' : 'public-web',
            params: { subdominio: hostInfo.subdominio }
          }
        }

        // Si es la app principal, dirigir al dashboard operativo según conectividad
        const authStore = useAuthStore()
        if (authStore.isAuthenticated) {
          return isDeviceOffline() ? '/dashboard/pedidos' : '/dashboard/calculadora'
        }
        return '/intro'
      }
    },
    {
      path: '/intro',
      name: 'intro',
      component: () => import('../views/onboarding/IntroView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/onboarding',
      name: 'onboarding',
      component: () => import('../views/onboarding/OnboardingView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/registro',
      name: 'register',
      component: () => import('../views/auth/RegisterView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/auth/LoginView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/recuperar',
      name: 'reset-password',
      component: () => import('../views/auth/ResetPasswordView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/dashboard',
      component: () => import('../views/dashboard/DashboardLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: () => ({ name: isDeviceOffline() ? 'dashboard-pedidos' : 'dashboard-calculadora' })
        },
        {
          path: 'calculadora',
          name: 'dashboard-calculadora',
          component: () => import('../components/features/calculadora/CalculadoraComponent.vue'),
          meta: { requiresAuth: true, requiresOnline: true }
        },
        {
          path: 'pedidos',
          name: 'dashboard-pedidos',
          component: () => import('../components/features/pedidos/PedidosComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'builder',
          name: 'dashboard-builder',
          component: () => import('../components/features/cmd/CmdComponent.vue'),
          meta: { requiresAuth: true, requiresOnline: true }
        },
        {
          path: 'cmd',
          redirect: { name: 'dashboard-builder' }
        },
        {
          path: 'catalogo',
          name: 'dashboard-catalogo',
          component: () => import('../components/features/catalogo/CatalogoComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'clientes',
          name: 'dashboard-clientes',
          component: () => import('../components/features/clientes/ClientesComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'agenda',
          name: 'dashboard-agenda',
          component: () => import('../components/features/agenda/AgendaComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'taller',
          name: 'dashboard-taller',
          component: () => import('../components/features/taller/TallerComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'inventario',
          name: 'dashboard-inventario',
          component: () => import('../components/features/inventario/InventarioComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'cuentas',
          name: 'dashboard-cuentas',
          component: () => import('../components/features/account/AccountComponent.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'perfil',
          name: 'dashboard-perfil',
          component: () => import('../views/dashboard/ProfileView.vue'),
          meta: { requiresAuth: true }
        },
        {
          path: 'suscripcion',
          name: 'dashboard-suscripcion',
          component: () => import('../components/features/suscripcion/SuscripcionComponent.vue'),
          meta: { requiresAuth: true, requiresOnline: true }
        },
        {
          path: 'suscripcion/pago',
          name: 'dashboard-suscripcion-pago',
          component: () => import('../components/features/suscripcion/SuscripcionPasarelaComponent.vue'),
          meta: { requiresAuth: true, requiresOnline: true }
        },
        {
          path: 'configuracion',
          name: 'dashboard-configuracion',
          component: () => import('../components/features/configuracion/ConfiguracionComponent.vue'),
          meta: { requiresAuth: true }
        }
      ]
    },
    // Vistas públicas para el sitio web y linktree del usuario (NO requieren autenticación)
    {
      path: '/web/:subdominio?',
      name: 'public-web',
      component: () => import('../views/public/PublicWebView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/bio/:subdominio?',
      name: 'public-linktree',
      component: () => import('../views/public/PublicLinktreeView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/linktree/:subdominio?',
      redirect: to => ({
        name: 'public-linktree',
        params: { subdominio: to.params.subdominio }
      })
    },
    // Error 404
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/errors/NotFoundView.vue'),
      meta: { requiresAuth: false }
    }
  ]
})

// Navigation guard con seguridad estricta sincronizada con Firebase Auth
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  await authStore.initAuth()

  // 1. Si la ruta requiere autenticación y el usuario NO está autenticado -> a Login
  if (to.matched.some(record => record.meta.requiresAuth)) {
    if (!authStore.isAuthenticated) {
      return next({ name: 'login', query: { redirect: to.fullPath } })
    }
  }

  // 2. Si el usuario ya está autenticado e intenta acceder a login -> a Dashboard
  if (to.matched.some(record => record.meta.requiresGuest)) {
    if (authStore.isAuthenticated) {
      return next({ name: isDeviceOffline() ? 'dashboard-pedidos' : 'dashboard-calculadora' })
    }
  }

  // 3. Secciones exclusivas de red o IA quedan clausuradas al perder conexión
  if (to.matched.some(record => record.meta.requiresOnline) && isDeviceOffline()) {
    const { notifyOfflineRequired } = useOfflineSync()
    notifyOfflineRequired()
    if (from.name && !from.matched.some(record => record.meta.requiresOnline)) {
      return next(false)
    }
    return next({ name: 'dashboard-pedidos' })
  }

  // 4. Rutas públicas (web, bio/linktree, not-found) se permiten libremente sin login
  next()
})

const LIGHT_HEADER_ROUTES = new Set(['intro', 'onboarding', 'dashboard-taller', 'public-web', 'public-linktree', 'not-found'])
router.afterEach((to) => {
  const isLight = LIGHT_HEADER_ROUTES.has(String(to.name || ''))
  setStatusBarAppearance(!isLight)
})

// Recarga automática única si un chunk lazy quedó obsoleto tras un nuevo deploy
router.onError((error, to) => {
  if (isChunkLoadError(error)) {
    recoverFromChunkError(to?.fullPath)
  }
})

export default router
