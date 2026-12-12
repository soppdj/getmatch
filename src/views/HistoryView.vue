<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ArrowLeft, Trash2, Search, Filter, Calendar, User, Award, Download, Share2, X } from 'lucide-vue-next'
import { format } from 'date-fns'

const store = useAppStore()
const router = useRouter()
const { examHistory, deleteExamSession, clearHistory } = storeToRefs(store)

const searchQuery = ref('')
const filterStudent = ref('')
const sortBy = ref('dateDesc')

const students = computed(() => {
  const names = new Set()
  examHistory.value.forEach(h => names.add(h.studentName))
  return Array.from(names).sort()
})

const filteredHistory = computed(() => {
  let result = [...examHistory.value]

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(h =>
      h.studentName.toLowerCase().includes(q) ||
      h.studentClass.toLowerCase().includes(q) ||
      h.answerKeyName.toLowerCase().includes(q)
    )
  }

  if (filterStudent.value) {
    result = result.filter(h => h.studentName === filterStudent.value)
  }

  switch (sortBy.value) {
    case 'dateAsc':
      result.sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt))
      break
    case 'scoreDesc':
      result.sort((a, b) => b.results.score - a.results.score)
      break
    case 'scoreAsc':
      result.sort((a, b) => a.results.score - b.results.score)
      break
    default:
      result.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
  }

  return result
})

const stats = computed(() => {
  if (examHistory.value.length === 0) return null
  const total = examHistory.value.length
  const avgScore = examHistory.value.reduce((s, h) => s + h.results.score, 0) / total
  const highest = Math.max(...examHistory.value.map(h => h.results.score))
  const passRate = examHistory.value.filter(h => h.results.score >= 60).length / total * 100
  return { total, avgScore: Math.round(avgScore), highest, passRate: Math.round(passRate) }
})

onMounted(async () => {
  await store.init()
  await store.loadHistory()
})

async function deleteHistory(id) {
  if (!confirm('Hapus riwayat ini?')) return
  try {
    await store.deleteExamSession(id)
  } catch (err) {
    alert('Gagal menghapus: ' + err.message)
  }
}

async function clearAllHistory() {
  if (!confirm('Hapus SEMUA riwayat ujian? Tindakan ini tidak bisa dibatalkan.')) return
  try {
    await store.clearHistory()
  } catch (err) {
    alert('Gagal menghapus: ' + err.message)
  }
}

function formatDate(dateStr) {
  return format(new Date(dateStr), 'dd MMM yyyy, HH:mm')
}

function getScoreClass(score) {
  if (score >= 80) return 'text-success'
  if (score >= 60) return 'text-warning'
  return 'text-danger'
}
</script>

<template>
  <div class="min-h-screen bg-bg-primary">
    <header class="sticky top-0 z-sticky bg-bg-tertiary/95 backdrop-blur-sm border-b border-border-subtle safe-area-top">
      <div class="max-w-2xl mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <button @click="router.back()" class="btn btn-ghost btn-icon btn-sm">
            <ArrowLeft class="w-5 h-5" />
          </button>
          <h1 class="text-lg font-bold text-text-primary">Riwayat Ujian</h1>
          <button v-if="examHistory.length > 0" @click="clearAllHistory" class="btn btn-ghost btn-icon btn-sm text-danger" title="Hapus Semua">
            <Trash2 class="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-2xl mx-auto px-4 py-6 pb-24 safe-area-bottom">
      <div v-if="stats" class="grid grid-cols-4 gap-3 mb-6 animate-in">
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold text-primary">{{ stats.total }}</p>
          <p class="text-xs text-text-tertiary">Total Ujian</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold text-info">{{ stats.avgScore }}%</p>
          <p class="text-xs text-text-tertiary">Rata-rata</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold text-warning">{{ stats.highest }}%</p>
          <p class="text-xs text-text-tertiary">Tertinggi</p>
        </div>
        <div class="card p-4 text-center">
          <p class="text-2xl font-bold text-success">{{ stats.passRate }}%</p>
          <p class="text-xs text-text-tertiary">Lulus (≥60%)</p>
        </div>
      </div>

      <div class="card mb-4 animate-in">
        <div class="card-body p-4 space-y-3">
          <div class="relative">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-tertiary" />
            <input
              v-model="searchQuery"
              type="text"
              class="input pl-10"
              placeholder="Cari nama, kelas, kunci jawaban..."
            />
          </div>
          <div class="flex gap-2">
            <select v-model="filterStudent" class="input select flex-1">
              <option value="">Semua Siswa</option>
              <option v-for="name in students" :key="name" :value="name">{{ name }}</option>
            </select>
            <select v-model="sortBy" class="input select w-36">
              <option value="dateDesc">Terbaru</option>
              <option value="dateAsc">Terlama</option>
              <option value="scoreDesc">Skor Tertinggi</option>
              <option value="scoreAsc">Skor Terendah</option>
            </select>
          </div>
        </div>
      </div>

      <div v-if="filteredHistory.length === 0" class="empty-state animate-in">
        <Calendar class="w-16 h-16 text-text-tertiary" />
        <h3 class="empty-state-title">{{ examHistory.length === 0 ? 'Belum ada riwayat' : 'Tidak ada hasil pencarian' }}</h3>
        <p class="empty-state-description">
          {{ examHistory.length === 0 ? 'Hasil ujian yang selesai akan muncul di sini' : 'Coba ubah filter pencarian' }}
        </p>
        <router-link v-if="examHistory.length === 0" to="/" class="btn btn-primary empty-state-action">
          <Award class="w-4 h-4" /> Mulai Koreksi
        </router-link>
      </div>

      <div v-else class="space-y-3 animate-in stagger-in" style="--stagger-delay: 50ms;">
        <div v-for="item in filteredHistory" :key="item.id" class="card card-interactive">
          <div class="card-body">
            <div class="flex items-start justify-between gap-4">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <h3 class="font-medium text-text-primary truncate">{{ item.studentName }}</h3>
                  <Award class="w-4 h-4 text-warning" />
                </div>
                <div class="flex items-center gap-3 text-sm text-text-tertiary flex-wrap">
                  <span class="flex items-center gap-1"><User class="w-3 h-3" /> {{ item.studentClass }}</span>
                  <span class="flex items-center gap-1"><Calendar class="w-3 h-3" /> {{ formatDate(item.completedAt) }}</span>
                  <span class="flex items-center gap-1" title="{{ item.answerKeyName }}">{{ item.answerKeyName }}</span>
                </div>
              </div>
              <div class="flex items-center gap-3 shrink-0">
                <div class="text-right">
                  <p class="text-2xl font-bold" :class="getScoreClass(item.results.score)">{{ item.results.score }}%</p>
                  <p class="text-xs text-text-tertiary">{{ item.results.correct }}B {{ item.results.wrong }}S {{ item.results.empty }}K</p>
                </div>
                <button @click.stop="router.push({ name: 'result', params: { sessionId: item.id } })" class="btn btn-ghost btn-icon btn-sm">
                  <ChevronRight class="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
