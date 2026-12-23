/**
 * Utilidad multiplataforma para exportar archivos generados (PNG, PDF, XLSX)
 * en Desktop, navegadores móviles (Android Chrome / iOS Safari) y APK nativo Capacitor.
 */

export function dataUrlToBlob(dataUrl = '') {
  const str = String(dataUrl || '')
  const [header, base64 = ''] = str.split(',')
  const mimeMatch = header.match(/data:([^;]+);base64/i)
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const commaIdx = result.indexOf(',')
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result)
    }
    reader.onerror = () => reject(new Error('No se pudo preparar el archivo para exportar'))
    reader.readAsDataURL(blob)
  })
}

function isIosBrowser() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return /iPad|iPhone|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua))
}

function triggerAnchorDownload(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    try {
      document.body.removeChild(a)
    } catch {
      // noop
    }
    URL.revokeObjectURL(url)
  }, 4000)
}

export async function exportBlobFile(
  blob,
  fileName,
  { mimeType = '', shareTitle = 'Exportar archivo', shareText = '' } = {}
) {
  if (!blob) throw new Error('Archivo vacío para exportar')
  const safeName = String(fileName || 'archivo-wanter').trim() || 'archivo-wanter'
  const effectiveMime = mimeType || blob.type || 'application/octet-stream'

  // 1. APK Android nativo (Capacitor): guarda directo en Descargas/Wanter vía MediaStore
  if (typeof window !== 'undefined' && window.WanterDownloads?.saveBase64File) {
    const base64 = await blobToBase64(blob)
    const rawRes = window.WanterDownloads.saveBase64File(safeName, effectiveMime, base64)
    let parsed = null
    try {
      parsed = JSON.parse(rawRes)
    } catch {
      // Ignorar si no es JSON válido
    }
    if (!parsed?.ok) {
      throw new Error(parsed?.error || 'No se pudo guardar el archivo en Descargas')
    }
    return {
      method: 'android_downloads',
      fileName: safeName,
      location: parsed.location || `Descargas/Wanter/${safeName}`
    }
  }

  // 2. iOS Safari: <a download> suele abrir vista previa sin guardar; usar Share Sheet si está disponible
  if (
    isIosBrowser() &&
    typeof navigator !== 'undefined' &&
    typeof File !== 'undefined' &&
    navigator.canShare
  ) {
    try {
      const file = new File([blob], safeName, { type: effectiveMime })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: shareTitle,
          text: shareText || safeName,
          files: [file]
        })
        return { method: 'web_share', fileName: safeName, location: '' }
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { method: 'cancelled', fileName: safeName, location: '' }
      }
    }
  }

  // 3. Navegador Desktop y Android Chrome: Blob URL + <a> en DOM + revocación diferida
  if (typeof document !== 'undefined') {
    triggerAnchorDownload(blob, safeName)
  }

  return { method: 'browser_download', fileName: safeName, location: 'Descargas' }
}
