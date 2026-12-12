<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { useCamera } from '@/composables/useCamera'
import { useAnswerProcessor } from '@/composables/useAnswerProcessor'
import { Camera, RotateCw, X, Check, ChevronLeft, ChevronRight, Pause, Play, Image, Grid, AlertCircle, Loader2, Zap, HelpCircle } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const store = useAppStore()

const { video, startCamera, stopCamera, switchCamera, captureFrame, isActive, error: cameraError } = useCamera()
const { isProcessing, progress, processAnswerSheet, OPTIONS } = useAnswerProcessor()

const session = ref(null)
const currentPage = ref(1)
const questionsPerPage = ref(10)
const showResult = ref(false)
const scanResult = ref(null)
const showOverlay = ref(true)
const flashOn = ref(false)
const showHelp = ref(false)

const answeredQuestions = computed(() => session.value?.answeredQuestions || {})
const answeredCount = computed(() => Object.keys(answeredQuestions.value).length)
const questionCount = computed(() => store.currentAnswerKey?.questionCount || 25)
const remainingCount = computed(() => questionCount.value - answeredCount.value)

const totalPages = computed(() => Math.ceil(questionCount.value / questionsPerPage.value))

const pageRanges = computed(() => {
  const ranges = []
  for (let p = 1; p <= totalPages.value; p++) {
    const start = (p - 1) * questionsPerPage.value + 1
    const end = Math.min(p * questionsPerPage.value, questionCount.value)
    ranges.push({ page: p, start, end, label: `${start}-${end}` })
  }
  return ranges
})

const currentRange = computed(() => pageRanges.value.find(r => r.page === currentPage.value) || pageRanges.value[0])

const pageProgress = computed(() => {
  const range = currentRange.value
  let answered = 0
  for (let i = range.start; i <= range.end; i++) {
    if (answeredQuestions.value[i]) answered++
  }
  return { answered, total: range.end - range.start + 1 }
})

async function loadSession() {
  const id = route.params.sessionId
  if (!id) {
    router.push({ name: 'home' })
    return
  }
  try {
    await store.loadExamSession(id)
    session.value = store.currentSession
    if (session.value) {
      currentPage.value = session.value.currentPage || 1
      questionsPerPage.value = session.value.questionsPerPage || 10
    }
    await startCamera(true)
  } catch (err) {
    alert('Gagal memuat sesi: ' + err.message)
    router.push({ name: 'home' })
  }
}

async function handleScan() {
  if (!video.value || isProcessing.value) return

  const canvas = captureFrame()
  if (!canvas) {
    alert('Kamera belum siap')
    return
  }

  if (!store.currentAnswerKey) {
    alert('Kunci jawaban tidak tersedia')
    return
  }

  const questionCount = store.currentAnswerKey.questionCount || 25
  const { results, stats } = processAnswerSheet(canvas, store.currentAnswerKey.answers, questionCount)

  const pageAnswers = {}
  Object.entries(results).forEach(([num, result]) => {
    const qNum = parseInt(num)
    if (qNum >= currentRange.value.start && qNum <= currentRange.value.end) {
      pageAnswers[qNum] = result.detected
    }
  })

  if (Object.keys(pageAnswers).length === 0) {
    alert('Tidak terdeteksi jawaban di halaman ini. Pastikan kamera mengarah ke lembar soal dengan benar.')
    return
  }

  await store.updateSessionAnswers(pageAnswers)
  session.value = store.currentSession

  scanResult.value = { results, stats, pageAnswers }
  showResult.value = true
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    showResult.value = false
    scanResult.value = null
  }
}

function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--
    showResult.value = false
    scanResult.value = null
  }
}

async function finishSession() {
  if (!session.value) return

  const questionCount = store.currentAnswerKey?.questionCount || 25
  const allAnswered = Object.keys(session.value.answeredQuestions || {}).length
  if (allAnswered < questionCount) {
    if (!confirm(`Masih ada ${questionCount - allAnswered} soal yang belum terjawab. Yakin ingin selesai?`)) {
      return
    }
  }

  const { results, stats } = scanResult.value || { results: {}, stats: {} }
  if (Object.keys(results).length === 0 && store.currentAnswerKey) {
    const canvas = captureFrame()
    if (canvas) {
      const fullResult = processAnswerSheet(canvas, store.currentAnswerKey.answers, questionCount)
      await store.completeSession(fullResult.stats)
    }
  } else {
    await store.completeSession(stats)
  }

  router.push({ name: 'result', params: { sessionId: session.value.id } })
}

function getQuestionStatus(num) {
  const answered = answeredQuestions.value[num]
  if (!answered) return 'empty'
  const result = scanResult.value?.results?.[num]
  if (!result) return 'answered'
  if (result.isCorrect) return 'correct'
  if (result.isEmpty) return 'empty'
  if (result.isMultiple) return 'multiple'
  return 'wrong'
}

function getStatusClass(status) {
  const classes = {
    correct: 'bg-success text-white border-success',
    wrong: 'bg-danger text-white border-danger',
    empty: 'bg-bg-secondary text-text-tertiary border-border-subtle',
    multiple: 'bg-warning text-white border-warning',
    answered: 'bg-info text-white border-info'
  }
  return classes[status] || classes.empty
}

onMounted(() => {
  loadSession()
})

onUnmounted(() => {
  stopCamera()
})

watch(() => route.params.sessionId, () => {
  loadSession()
})
</script>

<template>
  <div class="min-h-screen bg-black">
    <header class="fixed top-0 left-0 right-0 z-fixed bg-black/80 backdrop-blur-md border-b border-white/10 safe-area-top">
      <div class="max-w-xl mx-auto px-4 py-3">
        <div class="flex items-center justify-between">
          <button @click="router.push({ name: 'home' })" class="btn btn-ghost btn-icon btn-sm text-white/80 hover:text-white">
            <ChevronLeft class="w-5 h-5" />
          </button>
          <div class="flex-1 text-center px-8">
            <h1 class="text-sm font-semibold text-white truncate">{{ session?.studentName || 'Memuat...' }}</h1>
            <p class="text-xs text-white/60">{{ session?.studentClass || '' }} • Halaman {{ currentPage }} / {{ totalPages }}</p>
          </div>
          <button @click="showHelp = true" class="btn btn-ghost btn-icon btn-sm text-white/80 hover:text-white">
            <HelpCircle class="w-5 h-5" />
          </button>
        </div>

        <div class="mt-3 flex items-center justify-between text-xs">
          <div class="flex items-center gap-2 text-white/70">
            <span class="w-16 text-right">{{ currentRange.start }}</span>
            <div class="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                class="h-full bg-primary transition-all duration-300"
                :style="{ width: pageProgress.total > 0 ? (pageProgress.answered / pageProgress.total * 100) + '%' : '0%' }"
              />
            </div>
            <span class="w-16">{{ currentRange.end }}</span>
          </div>
          <span class="text-white/60">{{ pageProgress.answered }}/{{ pageProgress.total }} terjawab</span>
        </div>
      </div>
    </header>

    <main class="relative pt-28 pb-32">
      <div class="relative aspect-[3/4] max-w-xl mx-auto">
        <video
          ref="video"
          class="w-full h-full object-cover"
          playsinline
          webkit-playsinline
          muted
        />

        <div v-if="cameraError" class="absolute inset-0 flex items-center justify-center bg-black/90 z-10">
          <div class="text-center p-4">
            <AlertCircle class="w-12 h-12 text-warning mx-auto mb-3" />
            <p class="text-white mb-2">{{ cameraError }}</p>
            <button @click="startCamera(true)" class="btn btn-primary btn-sm">
              <RotateCw class="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        </div>

        <div v-if="!cameraError && !isActive" class="absolute inset-0 flex items-center justify-center bg-black/90 z-10">
          <button @click="startCamera(true)" class="btn btn-primary btn-lg">
            <Camera class="w-6 h-6" /> Buka Kamera
          </button>
        </div>

        <div v-if="showOverlay && isActive && !cameraError" class="absolute inset-0 pointer-events-none">
          <div class="absolute inset-4 border-2 border-primary/50 rounded-xl" />
          <div class="absolute inset-8 border border-primary/30 rounded-lg" />
          <div class="absolute bottom-4 left-1/2 -translate-x-1/2 text-center text-white/80 text-xs">
            Arahkan kamera ke lembar soal halaman {{ currentPage }} ({{ currentRange.start }}-{{ currentRange.end }})
          </div>
        </div>

        <div v-if="scanResult && showResult" class="absolute inset-0 bg-black/95 z-20 flex items-center justify-center p-4">
          <div class="w-full max-w-md bg-bg-tertiary rounded-2xl p-6 animate-in">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-semibold text-text-primary">Hasil Scan Halaman {{ currentPage }}</h3>
              <button @click="showResult = false" class="btn btn-ghost btn-icon btn-sm"><X class="w-5 h-5" /></button>
            </div>
            <div class="grid grid-cols-3 gap-3 mb-4">
              <div class="text-center p-3 bg-success/10 rounded-xl">
                <p class="text-2xl font-bold text-success">{{ scanResult.stats.correct }}</p>
                <p class="text-xs text-text-tertiary">Benar</p>
              </div>
              <div class="text-center p-3 bg-danger/10 rounded-xl">
                <p class="text-2xl font-bold text-danger">{{ scanResult.stats.wrong }}</p>
                <p class="text-xs text-text-tertiary">Salah</p>
              </div>
              <div class="text-center p-3 bg-bg-secondary rounded-xl">
                <p class="text-2xl font-bold text-text-tertiary">{{ scanResult.stats.empty }}</p>
                <p class="text-xs text-text-tertiary">Kosong</p>
              </div>
            </div>
            <div class="space-y-2 max-h-48 overflow-y-auto mb-4">
              <div v-for="num in [...Array(currentRange.end - currentRange.start + 1)].map((_, i) => i + currentRange.start)" :key="num" class="flex items-center justify-between px-3 py-2 bg-bg-secondary rounded-lg">
                <span class="text-sm font-medium text-text-primary">{{ num }}</span>
                <span :class="['px-2 py-0.5 rounded-full text-xs font-medium', getStatusClass(getQuestionStatus(num))]">
                  {{ answeredQuestions[num] || '-' }}
                </span>
              </div>
            </div>
            <div class="flex gap-3">
              <button @click="showResult = false" class="btn btn-secondary flex-1">Scan Ulang</button>
              <button @click="nextPage" v-if="currentPage < totalPages" class="btn btn-primary flex-1">Halaman Berikutnya</button>
              <button @click="finishSession" v-if="currentPage === totalPages" class="btn btn-success flex-1">
                <Check class="w-4 h-4" /> Selesai & Lihat Hasil
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="absolute bottom-0 left-0 right-0 z-fixed bg-black/90 backdrop-blur-md border-t border-white/10 safe-area-bottom p-4">
        <div class="max-w-xl mx-auto">
          <div class="flex items-center justify-between gap-4 mb-4">
            <button @click="prevPage" :disabled="currentPage === 1" class="btn btn-outline btn-sm flex-1">
              <ChevronLeft class="w-4 h-4" /> Sebelumnya
            </button>
            <div class="flex items-center gap-2 flex-1 justify-center">
              <button v-for="range in pageRanges" :key="range.page"
                @click="currentPage = range.page; showResult = false"
                class="px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
                :class="currentPage === range.page ? 'bg-primary text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'"
              >
                {{ range.label }}
              </button>
            </div>
            <button @click="nextPage" :disabled="currentPage === totalPages" class="btn btn-outline btn-sm flex-1 justify-end">
              Selanjutnya <ChevronRight class="w-4 h-4" />
            </button>
          </div>

          <div class="flex items-center justify-center gap-4">
            <button @click="switchCamera" class="btn btn-outline btn-icon btn-lg" title="Ganti Kamera">
              <RotateCw class="w-5 h-5" />
            </button>
            <button @click="handleScan" :disabled="isProcessing || !isActive" class="btn btn-primary btn-xl w-full max-w-xs">
              <Loader2 v-if="isProcessing" class="w-5 h-5 animate-spin" />
              <Camera v-else class="w-5 h-5" />
              <span>{{ isProcessing ? 'Memproses...' : 'Scan Halaman Ini' }}</span>
            </button>
            <button @click="toggleFlash" class="btn btn-outline btn-icon btn-lg" title="Flash">
              <Zap :class="flashOn ? 'text-yellow-400' : ''" class="w-5 h-5" />
            </button>
          </div>

          <p class="text-center text-xs text-white/50 mt-3">Total: {{ answeredCount }}/{{ questionCount }} soal terjawab • {{ remainingCount }} tersisa</p>
        </div>
      </div>
    </main>

    <div v-if="showHelp" class="fixed inset-0 z-modal-backdrop bg-black/50 backdrop-blur-sm" @click="showHelp = false">
      <div class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-modal bg-bg-tertiary rounded-2xl w-full max-w-md mx-4 shadow-xl animate-in" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">Panduan Scan</h3>
          <button @click="showHelp = false" class="modal-close"><X class="w-5 h-5" /></button>
        </div>
        <div class="modal-body space-y-4 text-sm">
          <div class="flex items-start gap-3 p-3 bg-primary/5 rounded-xl">
            <Camera class="w-6 h-6 text-primary mt-0.5 shrink-0" />
            <div>
              <p class="font-medium text-text-primary">Posisi Kamera</p>
              <p class="text-text-secondary">Arahkan kamera tegak lurus ke lembar soal, jarak ~30-40cm. Pastikan pencahayaan cukup.</p>
            </div>
          </div>
          <div class="flex items-start gap-3 p-3 bg-info/5 rounded-xl">
            <Image class="w-6 h-6 text-info mt-0.5 shrink-0" />
            <div>
              <p class="font-medium text-text-primary">Format Jawaban</p>
              <p class="text-text-secondary">Siswa menyilang (X) huruf pilihan (A/B/C/D) di samping nomor soal. Pastikan tanda silang jelas dan tebal.</p>
            </div>
          </div>
          <div class="flex items-start gap-3 p-3 bg-warning/5 rounded-xl">
            <Grid class="w-6 h-6 text-warning mt-0.5 shrink-0" />
            <div>
              <p class="font-medium text-text-primary">Multi-Halaman</p>
              <p class="text-text-secondary">Ujian 25 soal dibagi 3 halaman. Scan halaman per halaman. Jawaban tersimpan otomatis saat ganti halaman.</p>
            </div>
          </div>
          <div class="flex items-start gap-3 p-3 bg-success/5 rounded-xl">
            <Check class="w-6 h-6 text-success mt-0.5 shrink-0" />
            <div>
              <p class="font-medium text-text-primary">Tips Terbaik</p>
              <ul class="text-text-secondary list-disc list-inside mt-1 space-y-1">
                <li>Gunakan kertas putih polos, hindari kertas bergaris tebal</li>
                <li>Pencil 2B/pen gel hitam memberikan kontras terbaik</li>
                <li>Hindari bayangan tangan di atas lembar soal</li>
                <li>Pastikan seluruh area soal masuk ke frame kamera</li>
              </ul>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="showHelp = false" class="btn btn-primary w-full">Mengerti</button>
        </div>
      </div>
    </div>
  </div>
</template>
