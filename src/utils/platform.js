import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'

export function isNativeMobile() {
  return Capacitor.isNativePlatform()
}

export function getPlatformName() {
  return Capacitor.getPlatform() // 'web' | 'android' | 'ios'
}

export function syncNativeSafeAreaVars() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  try {
    const raw = window.WanterSafeArea?.getInsetsJson?.()
    if (!raw) return
    const parsed = JSON.parse(raw)
    const root = document.documentElement
    if (typeof parsed.top === 'number') root.style.setProperty('--safe-area-top', `${parsed.top}px`)
    if (typeof parsed.bottom === 'number') root.style.setProperty('--safe-area-bottom', `${parsed.bottom}px`)
    if (typeof parsed.left === 'number') root.style.setProperty('--safe-area-left', `${parsed.left}px`)
    if (typeof parsed.right === 'number') root.style.setProperty('--safe-area-right', `${parsed.right}px`)
  } catch {
    // Fallback automático a env(safe-area-inset-*)
  }
}

export async function setStatusBarAppearance(isDarkBackground = true) {
  if (!isNativeMobile()) return
  try {
    await StatusBar.setStyle({ style: isDarkBackground ? Style.Dark : Style.Light })
  } catch {
    // Ignorar en entornos sin soporte
  }
}

export async function initNativeShell() {
  syncNativeSafeAreaVars()
  if (!isNativeMobile()) return

  try {
    await StatusBar.setStyle({ style: Style.Dark })
    await StatusBar.setBackgroundColor({ color: '#18181B' })
  } catch (err) {
    console.warn('StatusBar no disponible:', err)
  }

  try {
    await SplashScreen.hide()
  } catch (err) {
    console.warn('SplashScreen hide:', err)
  }
}
