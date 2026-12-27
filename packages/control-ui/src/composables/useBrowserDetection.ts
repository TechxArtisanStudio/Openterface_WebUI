// Build target injected by Vite (e.g. 'android', 'web').
// Declare it for the compiler; the actual value is defined at build time.
declare const __BUILD_TARGET__: string | undefined

export function useBrowserDetection() {
  if (typeof window === 'undefined') {
    return {
      serial: false,
      mediaDevices: false,
      pointerLock: false,
      clipboard: false,
      fullSupport: false,
      missingApis: [] as string[],
    }
  }

  // For Android builds, the WebRTC client doesn't need Web Serial or MediaDevices —
  // HID goes over DataChannel and video comes from the RTCPeerConnection.
  const isAndroid = typeof __BUILD_TARGET__ !== 'undefined' && __BUILD_TARGET__ === 'android'

  const serial = isAndroid || 'serial' in navigator
  const mediaDevices = isAndroid || !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function')
  const pointerLock = isAndroid || 'pointerLockElement' in document
  const clipboard = isAndroid || 'clipboard' in navigator
  const imageCapture = isAndroid || 'ImageCapture' in window

  const missingApis: string[] = []
  if (!serial) missingApis.push('WebSerial')
  if (!mediaDevices) missingApis.push('MediaDevices')
  if (!pointerLock) missingApis.push('Pointer Lock')
  if (!clipboard) missingApis.push('Clipboard API')

  // Full KVM requires at minimum WebSerial and MediaDevices
  const fullSupport = isAndroid || (serial && mediaDevices)

  return {
    serial,
    mediaDevices,
    pointerLock,
    clipboard,
    imageCapture,
    fullSupport,
    missingApis,
  }
}
