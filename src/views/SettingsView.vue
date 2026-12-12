<script setup>
import { ref, onMounted } from 'vue'
import { useAppStore } from '@/stores/app'
import { useRouter } from 'vue-router'
import { ArrowLeft, Moon, Sun, Monitor, Save, Trash2, AlertCircle, Info, Camera } from 'lucide-vue-next'

const store = useAppStore()
const router = useRouter()

const theme = ref('system')
const cameraFacing = ref('environment')
const autoSave = ref(true)
const showOverlay = ref(true)
const vibrationFeedback = ref(true)

onMounted(async () => {
  await store.init()
  theme.value = await store.getSetting('theme') || 'system'
  cameraFacing.value = await store.getSetting('cameraFacingMode') || 'environment'
  autoSave.value = await store.getSetting('autoSave') !== false
  showOverlay.value = await store.getSetting('showOverlay') !== false
  vibrationFeedback.value = await store.getSetting('vibrationFeedback') !== false
})

async function saveSettings() {
  await Promise.all([
    store.setSetting('theme', theme.value),
    store.setSetting('cameraFacingMode', cameraFacing.value),
    store.setSetting('autoSave', autoSave.value),
    store.setSetting('showOverlay', showOverlay.value),
    store.setSetting('vibrationFeedback', vibrationFeedback.value)
  ])
  alert('Pengaturan disimpan!')
}

async function clearAllData() {
  if (!confirm('PERINGATAN: Ini akan menghapus SEMUA data (kunci jawaban, sesi, riwayat, pengaturan). Tindakan ini TIDAK BISA DIBATALKAN. Lanjutkan?')) return
  if (!confirm('YAKIN SEKALI? Semua data akan hilang permanen.')) return

  try {
    const db = await (await import('@/utils/db')).getDB()
    await db.clear('answerKeys')
    await db.clear('examSessions')
    await db.clear('examHistory')
    await db.clear('settings')
    await store.init()
    alert('Semua data telah dihapus. Aplikasi akan di-reset.')
    router.push({ name: 'home' })
  } catch (err) {
    alert('Gagal menghapus: ' + err.message)
  }
}
</script>

<template>
  <div class="min-h-screen bg-bg-primary">
    <header class="sticky top-0 z-sticky bg-bg-tertiary/95 backdrop-blur-sm border-b border-border-subtle safe-area-top">
      <div class="max-w-xl mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <button @click="router.back()" class="btn btn-ghost btn-icon btn-sm">
            <ArrowLeft class="w-5 h-5" />
          </button>
          <h1 class="text-lg font-bold text-text-primary">Pengaturan</h1>
          <div class="w-8" />
        </div>
      </div>
    </header>

    <main class="max-w-xl mx-auto px-4 py-6 pb-24 safe-area-bottom space-y-6">
      <section class="animate-in">
        <h2 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
          <Monitor class="w-5 h-5 text-primary" />
          Tampilan
        </h2>
        <div class="card">
          <div class="card-body space-y-4">
            <div class="form-field">
              <label class="label">Tema</label>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="t in [{val:'light',icon:Sun,label:'Terang'},{val:'dark',icon:Moon,label:'Gelap'},{val:'system',icon:Monitor,label:'Sistem'}]"
                  :key="t.val"
                  @click="theme = t.val"
                  class="btn btn-outline flex flex-col items-center gap-2 py-4"
                  :class="theme === t.val ? 'btn-primary border-primary bg-primary/5' : ''"
                >
                  <component :is="t.icon" class="w-5 h-5" />
                  <span class="text-sm">{{ t.label }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="animate-in">
        <h2 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
          <Camera class="w-5 h-5 text-primary" />
          Kamera & Scan
        </h2>
        <div class="card">
          <div class="card-body space-y-4">
            <div class="form-field">
              <label class="label">Kamera Default</label>
              <select v-model="cameraFacing" class="input select">
                <option value="environment">Belakang (Rear)</option>
                <option value="user">Depan (Front)</option>
              </select>
            </div>
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-text-primary">Overlay Panduan</p>
                <p class="text-sm text-text-tertiary">Tampilkan garis bantu saat scan</p>
              </div>
              <button
                @click="showOverlay = !showOverlay"
                class="relative w-12 h-7 rounded-full border-2 transition-all"
                :class="showOverlay ? 'bg-primary border-primary' : 'bg-border-default border-border-default'"
              >
                <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform" :class="showOverlay ? 'translate-x-5' : ''" />
              </button>
            </div>
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-text-primary">Getaran Feedback</p>
                <p class="text-sm text-text-tertiary">Getaran saat scan berhasil</p>
              </div>
              <button
                @click="vibrationFeedback = !vibrationFeedback"
                class="relative w-12 h-7 rounded-full border-2 transition-all"
                :class="vibrationFeedback ? 'bg-primary border-primary' : 'bg-border-default border-border-default'"
              >
                <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform" :class="vibrationFeedback ? 'translate-x-5' : ''" />
              </button>
            </div>
            <div class="flex items-center justify-between">
              <div>
                <p class="font-medium text-text-primary">Simpan Otomatis</p>
                <p class="text-sm text-text-tertiary">Simpan jawaban otomatis saat pindah halaman</p>
              </div>
              <button
                @click="autoSave = !autoSave"
                class="relative w-12 h-7 rounded-full border-2 transition-all"
                :class="autoSave ? 'bg-primary border-primary' : 'bg-border-default border-border-default'"
              >
                <span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform" :class="autoSave ? 'translate-x-5' : ''" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="animate-in">
        <h2 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
          <Info class="w-5 h-5 text-primary" />
          Tentang Aplikasi
        </h2>
        <div class="card">
          <div class="card-body space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Versi</span>
              <span class="font-mono text-text-primary">1.0.0</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Mode</span>
              <span class="badge badge-primary">Offline PWA</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Penyimpanan</span>
              <span class="text-text-primary">IndexedDB (Lokal)</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-text-secondary">Kamera</span>
              <span class="text-text-primary">WebRTC / MediaDevices API</span>
            </div>
            <div class="pt-4 border-t border-border-subtle">
              <p class="text-sm text-text-tertiary text-center">
                GetMatch v1.0.0 — Koreksi Ujian Otomatis<br />
                Dibangun dengan Vue 3 + Vite + Tailwind CSS + PWA
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="animate-in border-t border-border-subtle pt-6">
        <h2 class="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2 text-danger">
          <AlertCircle class="w-5 h-5" />
          Zona Bahaya
        </h2>
        <div class="card border-danger/20">
          <div class="card-body">
            <button @click="clearAllData" class="btn btn-danger w-full btn-lg">
              <Trash2 class="w-5 h-5" /> Hapus SEMUA Data
            </button>
            <p class="text-xs text-text-tertiary text-center mt-3">
              Menghapus semua kunci jawaban, sesi ujian, riwayat, dan pengaturan. Tidak bisa dibatalkan.
            </p>
          </div>
        </div>
      </section>

      <div class="flex gap-3 animate-in">
        <button @click="saveSettings" class="btn btn-primary flex-1 btn-lg">
          <Save class="w-5 h-5" /> Simpan Pengaturan
        </button>
      </div>
    </main>
  </div>
</template>
