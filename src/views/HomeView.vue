<script setup>
import { ref, onMounted } from 'vue'
import { useAppStore } from '@/stores/app'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { Camera, FileText, History, Settings, Plus, Edit, Trash2, Play, CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-vue-next'

const store = useAppStore()
const router = useRouter()
const {
  examSessions, answerKeys, examHistory, currentAnswerKey,
  createExamSession, deleteExamSession,
  loading
} = storeToRefs(store)

const newSessionName = ref('')
const newSessionClass = ref('')
const showCreateSession = ref(false)
const selectedKeyId = ref('')

onMounted(async () => {
  await store.init()
  if (store.currentAnswerKey) selectedKeyId.value = store.currentAnswerKey.id
})

async function createSession() {
  if (!newSessionName.value.trim()) return
  try {
    const selectedKey = answerKeys.value.find(k => k.id === selectedKeyId.value)
    await store.createExamSession({
      studentName: newSessionName.value.trim(),
      studentClass: newSessionClass.value.trim() || '-',
      answerKeyId: selectedKeyId.value,
      questionsPerPage: selectedKey?.questionsPerPage || 10
    })
    newSessionName.value = ''
    newSessionClass.value = ''
    showCreateSession.value = false
    router.push({ name: 'scanner', params: { sessionId: store.currentSession.id } })
  } catch (err) {
    alert('Gagal membuat sesi: ' + err.message)
  }
}

function getStatusBadge(session) {
  if (session.status === 'completed') {
    return { class: 'badge-success', icon: CheckCircle, label: 'Selesai' }
  }
  if (session.status === 'in_progress') {
    const answered = Object.keys(session.answeredQuestions || {}).length
    return { class: 'badge-warning', icon: Clock, label: `${answered}/25` }
  }
  return { class: 'badge-gray', icon: AlertCircle, label: 'Baru' }
}

function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div class="min-h-screen bg-bg-primary">
    <header class="sticky top-0 z-sticky bg-bg-tertiary/95 backdrop-blur-sm border-b border-border-subtle safe-area-top">
      <div class="max-w-2xl mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Camera class="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 class="text-xl font-bold text-text-primary">GetMatch</h1>
              <p class="text-xs text-text-tertiary">Koreksi Ujian Otomatis</p>
            </div>
          </div>
          <button @click="showCreateSession = true" class="btn btn-primary btn-sm">
            <Plus class="w-4 h-4" />
            <span class="hidden sm:inline">Sesi Baru</span>
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-2xl mx-auto px-4 py-6 pb-24 safe-area-bottom">
      <div v-if="store.currentAnswerKey" class="card mb-4 animate-in">
        <div class="card-body">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-2">
              <FileText class="w-5 h-5 text-primary" />
              <span class="font-medium text-text-primary">Kunci Jawaban Aktif</span>
            </div>
            <span class="badge badge-primary">{{ store.currentAnswerKey.questionCount }} Soal</span>
          </div>
          <p class="text-sm text-text-secondary">{{ store.currentAnswerKey.name }}</p>
          <p class="text-xs text-text-tertiary mt-1">{{ store.currentAnswerKey.description }}</p>
        </div>
      </div>

      <div v-else class="card mb-4 animate-in border-warning">
        <div class="card-body text-center py-6">
          <AlertCircle class="w-8 h-8 text-warning mx-auto mb-2" />
          <p class="text-text-secondary mb-3">Belum ada kunci jawaban</p>
          <router-link to="/answer-keys" class="btn btn-primary btn-sm">
            <Plus class="w-3 h-3" /> Buat Kunci Jawaban
          </router-link>
        </div>
      </div>

      <section class="animate-in stagger-in" style="--stagger-delay: 50ms;">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-text-primary">Sesi Ujian</h2>
          <span class="badge badge-gray">{{ examSessions.length }}</span>
        </div>

        <div v-if="examSessions.length === 0" class="empty-state">
          <div class="empty-state-icon">
            <FileText class="w-12 h-12 text-text-tertiary" />
          </div>
          <h3 class="empty-state-title">Belum ada sesi ujian</h3>
          <p class="empty-state-description">Buat sesi baru untuk memulai koreksi ujian siswa</p>
          <button @click="showCreateSession = true" class="btn btn-primary empty-state-action">
            <Plus class="w-4 h-4" /> Buat Sesi Baru
          </button>
        </div>

        <div v-else class="space-y-3">
          <div v-for="session in examSessions" :key="session.id" class="card card-interactive" @click="router.push({ name: 'scanner', params: { sessionId: session.id } })">
            <div class="card-body">
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <h3 class="font-medium text-text-primary truncate">{{ session.studentName }}</h3>
                    <component :is="getStatusBadge(session).icon" :class="getStatusBadge(session).class.replace('badge-', 'text-').replace('badge', '')" class="w-4 h-4" />
                    <span :class="getStatusBadge(session).class">{{ getStatusBadge(session).label }}</span>
                  </div>
                  <p class="text-sm text-text-tertiary">{{ session.studentClass }} • {{ formatDate(session.updatedAt) }}</p>
                  <p v-if="session.answerKeyName" class="text-xs text-text-tertiary mt-1">{{ session.answerKeyName }}</p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <Play class="w-5 h-5 text-primary" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="mt-8 animate-in">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-text-primary">Riwayat Terbaru</h2>
          <router-link to="/history" class="text-sm text-primary hover:underline">Lihat Semua</router-link>
        </div>

        <div v-if="examHistory.length === 0" class="empty-state py-8">
          <History class="w-12 h-12 text-text-tertiary" />
          <h3 class="empty-state-title">Belum ada riwayat</h3>
          <p class="empty-state-description">Hasil ujian yang selesai akan muncul di sini</p>
        </div>

        <div v-else class="space-y-2">
          <div v-for="item in examHistory.slice(0, 5)" :key="item.id" class="card">
            <div class="card-body-compact">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <CheckCircle class="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p class="font-medium text-text-primary">{{ item.studentName }}</p>
                    <p class="text-xs text-text-tertiary">{{ item.studentClass }} • {{ formatDate(item.completedAt) }}</p>
                  </div>
                </div>
                <div class="text-right">
                  <p class="font-bold text-lg text-primary">{{ item.results.score }}%</p>
                  <p class="text-xs text-text-tertiary">{{ item.results.correct }}B {{ item.results.wrong }}S {{ item.results.empty }}K</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <div v-if="showCreateSession" class="fixed inset-0 z-modal-backdrop bg-black/50 backdrop-blur-sm" @click="showCreateSession = false">
      <div class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-modal bg-bg-tertiary rounded-2xl w-full max-w-md mx-4 shadow-xl animate-in" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">Buat Sesi Ujian Baru</h3>
          <button @click="showCreateSession = false" class="modal-close">
            <XCircle class="w-5 h-5" />
          </button>
        </div>
        <div class="modal-body space-y-4">
          <div class="form-field">
            <label class="label label-required">Nama Siswa</label>
            <input v-model="newSessionName" type="text" class="input" placeholder="Contoh: Ahmad Fauzi" autofocus />
          </div>
          <div class="form-field">
            <label class="label">Kelas (opsional)</label>
            <input v-model="newSessionClass" type="text" class="input" placeholder="Contoh: 9A / X IPA 1" />
          </div>
          <div class="form-field">
            <label class="label label-required">Kunci Jawaban</label>
            <select v-model="selectedKeyId" class="input select">
              <option v-for="key in answerKeys" :key="key.id" :value="key.id">{{ key.name }} ({{ key.questionCount }} soal)</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="showCreateSession = false" class="btn btn-secondary">Batal</button>
          <button @click="createSession" :disabled="!newSessionName.trim() || loading" class="btn btn-primary">
            <Plus class="w-4 h-4" /> Mulai Koreksi
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
