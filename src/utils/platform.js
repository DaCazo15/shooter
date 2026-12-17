import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'

export function isNativeMobile() {
  return Capacitor.isNativePlatform()
}

export function getPlatformName() {
  return Capacitor.getPlatform() // 'web' | 'android' | 'ios'
}

export async function initNativeShell() {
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
