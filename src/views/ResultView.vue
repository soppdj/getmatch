<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { ArrowLeft, CheckCircle, XCircle, AlertCircle, MinusCircle, Download, Share2, RotateCw, Printer, Trophy, Target, BarChart2 } from 'lucide-vue-next'
import confetti from 'canvas-confetti'

const route = useRoute()
const router = useRouter()
const store = useAppStore()

const session = ref(null)
const showConfetti = ref(false)

onMounted(async () => {
  const id = route.params.sessionId
  if (!id) {
    router.push({ name: 'home' })
    return
  }
  try {
    await store.loadExamSession(id)
    session.value = store.currentSession
    if (session.value?.status === 'completed' && session.value.results.score >= 80) {
      triggerConfetti()
    }
  } catch (err) {
    alert('Gagal memuat hasil: ' + err.message)
    router.push({ name: 'home' })
  }
})

function triggerConfetti() {
  showConfetti.value = true
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#22c55e', '#16a34a', '#4ade80', '#86efac']
  })
  setTimeout(() => { showConfetti.value = false }, 3000)
}

function getScoreColor(score) {
  if (score >= 80) return 'text-success'
  if (score >= 60) return 'text-warning'
  return 'text-danger'
}

function getStatusIcon(result) {
  if (result.isCorrect) return CheckCircle
  if (result.isEmpty) return MinusCircle
  if (result.isMultiple) return AlertCircle
  return XCircle
}

function getStatusClass(result) {
  if (result.isCorrect) return 'text-success bg-success/10 border-success/20'
  if (result.isEmpty) return 'text-text-tertiary bg-bg-secondary border-border-subtle'
  if (result.isMultiple) return 'text-warning bg-warning/10 border-warning/20'
  return 'text-danger bg-danger/10 border-danger/20'
}

function getStatusLabel(result) {
  if (result.isCorrect) return 'Benar'
  if (result.isEmpty) return 'Kosong'
  if (result.isMultiple) return 'Multi'
  return 'Salah'
}

async function shareResult() {
  if (!session.value) return

  const text = `Hasil Ujian ${session.value.studentName}
` +
    `Kelas: ${session.value.studentClass}
` +
    `Skor: ${session.value.results.score}%
` +
    `Benar: ${session.value.results.correct} | Salah: ${session.value.results.wrong} | Kosong: ${session.value.results.empty}
` +
    `Kunci: ${session.value.answerKeyName}
` +
    `---
Dikoreksi dengan GetMatch`

  if (navigator.share) {
    try {
      await navigator.share({ title: 'Hasil Ujian GetMatch', text })
    } catch (e) {
      copyToClipboard(text)
    }
  } else {
    copyToClipboard(text)
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    alert('Hasil disalin ke clipboard!')
  })
}

function printResult() {
  window.print()
}

function retakeExam() {
  router.push({ name: 'home' })
}
</script>

<template>
  <div class="min-h-screen bg-bg-primary">
    <header class="sticky top-0 z-sticky bg-bg-tertiary/95 backdrop-blur-sm border-b border-border-subtle safe-area-top">
      <div class="max-w-2xl mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <button @click="router.push({ name: 'home' })" class="btn btn-ghost btn-icon btn-sm">
            <ArrowLeft class="w-5 h-5" />
          </button>
          <h1 class="text-lg font-bold text-text-primary">Hasil Ujian</h1>
          <div class="flex items-center gap-2">
            <button @click="shareResult" class="btn btn-ghost btn-icon btn-sm" title="Bagikan">
              <Share2 class="w-5 h-5" />
            </button>
            <button @click="printResult" class="btn btn-ghost btn-icon btn-sm" title="Cetak">
              <Printer class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </header>

    <main class="max-w-2xl mx-auto px-4 py-6 pb-24 safe-area-bottom">
      <div v-if="session" class="animate-in stagger-in" style="--stagger-delay: 50ms;">
        <div class="card card-elevated mb-4">
          <div class="card-body text-center py-8">
            <div class="flex items-center justify-center gap-2 mb-4">
              <Trophy class="w-8 h-8" :class="session.results.score >= 80 ? 'text-warning' : session.results.score >= 60 ? 'text-info' : 'text-text-tertiary'" />
              <h2 class="text-2xl font-bold text-text-primary">{{ session.studentName }}</h2>
            </div>
            <p class="text-sm text-text-tertiary mb-4">{{ session.studentClass }} • {{ session.answerKeyName }}</p>

            <div class="relative w-48 h-48 mx-auto mb-4">
              <svg class="w-full h-full transform -rotate-90">
                <circle
                  class="text-border-subtle"
                  cx="96" cy="96" r="80"
                  fill="none" stroke="currentColor" stroke-width="12"
                />
                <circle
                  :class="getScoreColor(session.results.score)"
                  cx="96" cy="96" r="80"
                  fill="none" stroke="currentColor" stroke-width="12"
                  stroke-linecap="round"
                  :stroke-dasharray="502.4"
                  :stroke-dashoffset="502.4 - (session.results.score / 100 * 502.4)"
                  style="transition: stroke-dashoffset 1s ease-out"
                />
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center">
                <span class="text-4xl font-bold text-text-primary">{{ session.results.score }}%</span>
                <span class="text-xs text-text-tertiary">Skor Akhir</span>
              </div>
            </div>

            <div class="grid grid-cols-3 gap-4 text-center">
              <div class="p-3 bg-success/10 rounded-xl">
                <p class="text-2xl font-bold text-success">{{ session.results.correct }}</p>
                <p class="text-xs text-text-tertiary">Benar</p>
              </div>
              <div class="p-3 bg-danger/10 rounded-xl">
                <p class="text-2xl font-bold text-danger">{{ session.results.wrong }}</p>
                <p class="text-xs text-text-tertiary">Salah</p>
              </div>
              <div class="p-3 bg-bg-secondary rounded-xl">
                <p class="text-2xl font-bold text-text-tertiary">{{ session.results.empty }}</p>
                <p class="text-xs text-text-tertiary">Kosong</p>
              </div>
            </div>
          </div>
        </div>

        <div class="card mb-4">
          <div class="card-header">
            <h3 class="card-header-title flex items-center gap-2">
              <BarChart2 class="w-5 h-5 text-primary" />
              Detail Jawaban
            </h3>
            <span class="badge badge-primary">25 Soal</span>
          </div>
          <div class="card-body p-0">
            <div class="grid grid-cols-5 gap-0 divide-y divide-border-subtle">
              <template v-for="i in 25" :key="i">
                <div
                  class="relative p-3 text-center hover:bg-secondary-50 transition-colors"
                  :class="getStatusClass(session.results.detail[i])"
                >
                  <span class="block text-xs font-medium text-text-tertiary mb-1">{{ i }}</span>
                  <component
                    :is="getStatusIcon(session.results.detail[i])"
                    class="w-5 h-5 mx-auto mb-1"
                  />
                  <span class="text-xs font-medium" v-if="session.results.detail[i]">
                    {{ session.results.detail[i].detected || '-' }}
                  </span>
                  <span class="text-xs text-text-tertiary" v-else>-</span>
                </div>
              </template>
            </div>
          </div>
        </div>

        <div class="card mb-4">
          <div class="card-header">
            <h3 class="card-header-title flex items-center gap-2">
              <Target class="w-5 h-5 text-primary" />
              Analisis Per Opsi
            </h3>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-4 gap-3">
              <div v-for="opt in ['A', 'B', 'C', 'D']" :key="opt" class="text-center p-3 bg-bg-secondary rounded-xl">
                <span class="text-2xl font-bold text-primary">{{ opt }}</span>
                <p class="text-xs text-text-tertiary">
                  {{ session.results.detail ? Object.values(session.results.detail).filter(r => r.detected === opt).length : 0 }} jawaban
                </p>
              </div>
            </div>
          </div>
        </div>

        <div class="flex gap-3 animate-in">
          <button @click="retakeExam" class="btn btn-primary flex-1 btn-lg">
            <RotateCw class="w-5 h-5" /> Koreksi Ujian Lain
          </button>
          <button @click="shareResult" class="btn btn-outline flex-1 btn-lg">
            <Share2 class="w-5 h-5" /> Bagikan
          </button>
        </div>
      </div>

      <div v-else class="flex items-center justify-center h-64">
        <div class="text-center">
          <Loader2 class="w-10 h-10 text-primary animate-spin mx-auto mb-3" />
          <p class="text-text-secondary">Memuat hasil...</p>
        </div>
      </div>
    </main>
  </div>
</template>
