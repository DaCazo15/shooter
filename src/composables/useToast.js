import { ref } from 'vue'

const toasts = ref([])

export function useToast() {
  const showToast = (message, type = 'info', duration = 3500) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    toasts.value.push({ id, message, type })

    setTimeout(() => {
      dismissToast(id)
    }, duration)
  }

  const dismissToast = (id) => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  return {
    toasts,
    showToast,
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error', 4500),
    warning: (msg) => showToast(msg, 'warning', 4500),
    info: (msg) => showToast(msg, 'info'),
    dismissToast
  }
}
