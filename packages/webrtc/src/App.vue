<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { HIDTransportKey, loadWasm } from '@openterface/core'
import { Layout } from '@openterface/control-ui'
import { useWebRtcTransport } from '@openterface/webrtc-core'

const transport = useWebRtcTransport()
provide(HIDTransportKey, transport)

onMounted(async () => {
  try {
    await loadWasm()
    console.log('[App] WASM loaded')
  } catch (err) {
    console.error('[App] WASM load failed:', err)
  }
  // Auto-connect to Android server
  await transport.connect()
})

onUnmounted(() => {
  transport.disconnect()
})
</script>

<template>
  <Layout
    :show-camera-selector="false"
    :remote-stream="transport.remoteStream?.value ?? undefined"
  />
</template>