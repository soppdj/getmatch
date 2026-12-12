import { ref, onUnmounted } from 'vue'

export function useCamera() {
  const video = ref(null)
  const stream = ref(null)
  const error = ref(null)
  const isActive = ref(false)
  const facingMode = ref('environment')

  const startCamera = async (preferBack = true) => {
    if (stream.value) {
      stopCamera()
    }

    facingMode.value = preferBack ? 'environment' : 'user'

    try {
      error.value = null
      stream.value = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode.value,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      })
      if (video.value) {
        video.value.srcObject = stream.value
        await video.value.play()
        isActive.value = true
      }
    } catch (err) {
      error.value = err.message || 'Tidak dapat mengakses kamera'
      isActive.value = false
      console.error('Camera error:', err)
    }
  }

  const stopCamera = () => {
    if (stream.value) {
      stream.value.getTracks().forEach(track => track.stop())
      stream.value = null
    }
    if (video.value) {
      video.value.srcObject = null
    }
    isActive.value = false
  }

  const switchCamera = async () => {
    await startCamera(facingMode.value !== 'environment')
  }

  const captureFrame = () => {
    if (!video.value || video.value.readyState < 2) return null

    const canvas = document.createElement('canvas')
    canvas.width = video.value.videoWidth
    canvas.height = video.value.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video.value, 0, 0)
    return canvas
  }

  const getVideoConstraints = () => ({
    facingMode: facingMode.value,
    width: { ideal: 1920 },
    height: { ideal: 1080 }
  })

  onUnmounted(() => {
    stopCamera()
  })

  return {
    video,
    stream,
    error,
    isActive,
    facingMode,
    startCamera,
    stopCamera,
    switchCamera,
    captureFrame,
    getVideoConstraints
  }
}
