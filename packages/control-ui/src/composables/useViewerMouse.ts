import { ref, reactive, inject } from 'vue'
import { HIDTransportKey } from '@openterface/core'
import { useHidCommands } from '@openterface/core'

export function useViewerMouse() {
  const videoEl = ref<HTMLVideoElement | null>(null)
  const enabled = ref(false)
  const mouse = reactive({ x: 0, y: 0 })
  let lastX = 0
  let lastY = 0
  let lastContainerRect: { left: number; top: number; width: number; height: number } | null = null

  const transport = inject(HIDTransportKey)!
  const { sendMouseAbsolute } = useHidCommands()

  function handleClick(e: MouseEvent): void {
    if (!enabled.value || !transport.isConnected.value) return
    updatePosition(e)
    const { pixelX, pixelY, absX, absY } = getAbsoluteCoords()
    mouse.x = pixelX
    mouse.y = pixelY
    sendMouseAbsolute(mapButton(e.button), absX, absY, 0)
  }

  function handleMouseUp(e: MouseEvent): void {
    if (!enabled.value || !transport.isConnected.value) return
    updatePosition(e)
    const { pixelX, pixelY, absX, absY } = getAbsoluteCoords()
    mouse.x = pixelX
    mouse.y = pixelY
    sendMouseAbsolute(0, absX, absY, 0)
  }

  function handleMouseMove(e: MouseEvent): void {
    updatePosition(e)
    if (!enabled.value || !transport.isConnected.value) {
      return
    }

    const { pixelX, pixelY, absX, absY } = getAbsoluteCoords()
    mouse.x = pixelX
    mouse.y = pixelY
    // Use the live button state from the event, not just isPressed: if the
    // mouseup happened outside the video (window lost it), the drag must end
    // on the next move instead of staying stuck with a held button.
    sendMouseAbsolute(mapButtons(e.buttons), absX, absY, 0)
  }

  function handleWheel(e: WheelEvent): void {
    if (!enabled.value || !transport.isConnected.value) return
    e.preventDefault()
    e.stopPropagation()
    const delta = e.deltaY > 0 ? 0xff : 0x01
    sendMouseAbsolute(0, 0, 0, delta)
  }

  function updatePosition(e: MouseEvent): void {
    lastX = e.clientX
    lastY = e.clientY
    const container = videoEl.value?.parentElement
    if (container) {
      const r = container.getBoundingClientRect()
      lastContainerRect = { left: r.left, top: r.top, width: r.width, height: r.height }
    }
  }

  function getAbsoluteCoords(): { pixelX: number; pixelY: number; absX: number; absY: number } {
    if (!videoEl.value) return { pixelX: 0, pixelY: 0, absX: 0, absY: 0 }
    const rect = lastContainerRect ?? videoEl.value.getBoundingClientRect()
    const nativeW = videoEl.value.videoWidth
    const nativeH = videoEl.value.videoHeight

    if (!nativeW || !nativeH) return { pixelX: 0, pixelY: 0, absX: 0, absY: 0 }

    const nativeAspect = nativeW / nativeH
    const containerAspect = rect.width / rect.height

    let renderW: number
    let renderH: number

    if (containerAspect > nativeAspect) {
      renderH = rect.height
      renderW = renderH * nativeAspect
    } else {
      renderW = rect.width
      renderH = renderW / nativeAspect
    }

    const offsetX = (rect.width - renderW) / 2
    const offsetY = (rect.height - renderH) / 2

    const rawX = lastX - rect.left - offsetX
    const rawY = lastY - rect.top - offsetY

    const pixelX = Math.round(Math.max(0, Math.min(nativeW, rawX / renderW * nativeW)))
    const pixelY = Math.round(Math.max(0, Math.min(nativeH, rawY / renderH * nativeH)))

    return {
      pixelX,
      pixelY,
      absX: Math.round(pixelX / nativeW * 4095),
      absY: Math.round(pixelY / nativeH * 4095),
    }
  }

  function requestPointerLock(): void {
    const target = videoEl.value
    if (target) {
      target.requestPointerLock()
    }
  }

  function exitPointerLock(): void {
    document.exitPointerLock()
  }

  return {
    enabled,
    mouse,
    videoEl,
    handleClick,
    handleMouseUp,
    handleMouseMove,
    handleWheel,
    requestPointerLock,
    exitPointerLock,
  }
}

function mapButton(browserButton: number): number {
  const map: Record<number, number> = { 0: 1, 1: 4, 2: 2 }
  return map[browserButton] ?? 0
}

function mapButtons(browserButtons: number): number {
  let mask = 0
  if (browserButtons & 1) mask |= 1   // left
  if (browserButtons & 4) mask |= 2   // middle
  if (browserButtons & 2) mask |= 4   // right
  return mask
}
