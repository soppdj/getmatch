<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { Plus, Edit, Trash2, Save, X, Check, Copy, FileText, ArrowLeft, Upload, Download, FileSpreadsheet, Table, Printer } from 'lucide-vue-next'

const store = useAppStore()
const router = useRouter()
const { answerKeys } = storeToRefs(store)

const showForm = ref(false)
const showTemplateModal = ref(false)
const showPrintModal = ref(false)
const printKey = ref(null)
const editingKey = ref(null)
const formData = ref({
  name: '',
  description: '',
  questionCount: 25,
  questionsPerPage: 10,
  answers: {}
})

const OPTIONS = ['A', 'B', 'C', 'D']

// Predefined templates
const TEMPLATES = [
  {
    id: 'template-1',
    name: 'Template Standar 25 Soal (A-B-C-D)',
    description: 'Pola berulang A-B-C-D untuk 25 soal',
    questionCount: 25,
    questionsPerPage: 10,
    answers: {
      1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'A',
      6: 'B', 7: 'C', 8: 'D', 9: 'A', 10: 'B',
      11: 'C', 12: 'D', 13: 'A', 14: 'B', 15: 'C',
      16: 'D', 17: 'A', 18: 'B', 19: 'C', 20: 'D',
      21: 'A', 22: 'B', 23: 'C', 24: 'D', 25: 'A'
    }
  },
  {
    id: 'template-2',
    name: 'Template Campuran (Seperti Gambar)',
    description: 'Kunci jawaban campuran B-B-B-B-D, A-B-C-A-B, B-C-A-C-A, C-A-A-A-B, A-B-C-C-C',
    questionCount: 25,
    questionsPerPage: 10,
    answers: {
      1: 'B', 2: 'A', 3: 'B', 4: 'C', 5: 'A',
      6: 'B', 7: 'B', 8: 'C', 9: 'A', 10: 'B',
      11: 'B', 12: 'C', 13: 'A', 14: 'A', 15: 'C',
      16: 'B', 17: 'A', 18: 'C', 19: 'A', 20: 'C',
      21: 'D', 22: 'B', 23: 'A', 24: 'B', 25: 'C'
    }
  }
]

onMounted(async () => {
  await store.init()
  resetForm()
})

function resetForm() {
  editingKey.value = null
  formData.value = {
    name: '',
    description: '',
    questionCount: 25,
    questionsPerPage: 10,
    answers: {}
  }
  for (let i = 1; i <= 25; i++) {
    formData.value.answers[i] = 'A'
  }
  showForm.value = false
}

async function saveKey() {
  if (!formData.value.name.trim()) {
    alert('Nama kunci jawaban wajib diisi')
    return
  }

  try {
    if (editingKey.value) {
      await store.updateAnswerKey(editingKey.value.id, {
        name: formData.value.name.trim(),
        description: formData.value.description.trim(),
        questionCount: formData.value.questionCount,
        questionsPerPage: formData.value.questionsPerPage,
        answers: { ...formData.value.answers }
      })
    } else {
      await store.createAnswerKey({
        name: formData.value.name.trim(),
        description: formData.value.description.trim(),
        questionCount: formData.value.questionCount,
        questionsPerPage: formData.value.questionsPerPage,
        answers: { ...formData.value.answers }
      })
    }
    resetForm()
  } catch (err) {
    alert('Gagal menyimpan: ' + err.message)
  }
}

function editKey(key) {
  editingKey.value = key
  formData.value = {
    name: key.name,
    description: key.description || '',
    questionCount: key.questionCount,
    questionsPerPage: key.questionsPerPage || 10,
    answers: { ...key.answers }
  }
  showForm.value = true
}

async function deleteKey(id) {
  if (!confirm('Hapus kunci jawaban ini?')) return
  try {
    await store.deleteAnswerKey(id)
  } catch (err) {
    alert('Gagal menghapus: ' + err.message)
  }
}

function setAnswer(num, option) {
  formData.value.answers[num] = option
}

function duplicateKey(key) {
  editingKey.value = null
  formData.value = {
    name: key.name + ' (Salinan)',
    description: key.description || '',
    questionCount: key.questionCount,
    questionsPerPage: key.questionsPerPage || 10,
    answers: { ...key.answers }
  }
  showForm.value = true
}

function useAsDefault(key) {
  store.setCurrentAnswerKey(key)
  alert('Kunci jawaban dijadikan default')
}

function getOptionClass(num, option) {
  const isSelected = formData.value.answers[num] === option
  return [
    'w-8 h-8 rounded-lg border-2 font-medium text-sm transition-all',
    isSelected
      ? 'bg-primary border-primary text-white shadow-primary'
      : 'bg-bg-tertiary border-border-default text-text-secondary hover:bg-primary/5 hover:border-primary/50'
  ]
}

// Template functions
function useTemplate(template) {
  editingKey.value = null
  formData.value = {
    name: template.name,
    description: template.description,
    questionCount: template.questionCount,
    questionsPerPage: template.questionsPerPage || 10,
    answers: { ...template.answers }
  }
  showTemplateModal.value = false
  showForm.value = true
}

function applyTemplateToForm(template) {
  formData.value.questionCount = template.questionCount
  formData.value.questionsPerPage = template.questionsPerPage || 10
  formData.value.answers = { ...template.answers }
}

function handleFileUpload(event) {
  const file = event.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      let data
      if (file.name.endsWith('.json')) {
        data = JSON.parse(e.target.result)
      } else if (file.name.endsWith('.csv')) {
        data = parseCSV(e.target.result)
      } else {
        alert('Format file tidak didukung. Gunakan .json atau .csv')
        return
      }
      
      if (data.answers && data.questionCount) {
        applyTemplateToForm(data)
        showTemplateModal.value = false
        showForm.value = true
      } else {
        alert('Format template tidak valid. Harus memiliki questionCount dan answers')
      }
    } catch (err) {
      alert('Gagal membaca file: ' + err.message)
    }
  }
  reader.readAsText(file)
  event.target.value = ''
}

function parseCSV(text) {
  const lines = text.trim().split('\n')
  const headers = lines[0].split(',').map(h => h.trim())
  const answers = {}
  let questionCount = 0
  
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim())
    if (cols.length >= 2) {
      const num = parseInt(cols[0])
      const ans = cols[1].toUpperCase()
      if (!isNaN(num) && OPTIONS.includes(ans)) {
        answers[num] = ans
        questionCount = Math.max(questionCount, num)
      }
    }
  }
  
  return { questionCount, answers }
}

function printTemplate(key) {
  printKey.value = key
  showPrintModal.value = true
}

function getPrintPages(key) {
  if (!key) return []
  const questionCount = key.questionCount || 25
  const questionsPerPage = key.questionsPerPage || 10
  const totalPages = Math.ceil(questionCount / questionsPerPage)
  const pages = []
  for (let p = 1; p <= totalPages; p++) {
    const start = (p - 1) * questionsPerPage + 1
    const end = Math.min(p * questionsPerPage, questionCount)
    const questions = []
    for (let i = start; i <= end; i++) {
      questions.push(i)
    }
    pages.push({ page: p, start, end, questions })
  }
  return pages
}

function doPrint() {
  window.print()
}

function exportTemplate(key) {
  const data = {
    name: key.name,
    description: key.description,
    questionCount: key.questionCount,
    answers: key.answers
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${key.name.replace(/\s+/g, '_')}_template.json`
  a.click()
  URL.revokeObjectURL(url)
}

function exportCSV(key) {
  let csv = 'nomor,jawaban\n'
  for (let i = 1; i <= key.questionCount; i++) {
    csv += `${i},${key.answers[i] || 'A'}\n`
  }
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${key.name.replace(/\s+/g, '_')}_template.csv`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="min-h-screen bg-bg-primary">
    <header class="sticky top-0 z-sticky bg-bg-tertiary/95 backdrop-blur-sm border-b border-border-subtle safe-area-top">
      <div class="max-w-3xl mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <button @click="router.back()" class="btn btn-ghost btn-icon btn-sm">
            <ArrowLeft class="w-5 h-5" />
          </button>
          <h1 class="text-lg font-bold text-text-primary">Kelola Kunci Jawaban</h1>
          <div class="flex items-center gap-2">
            <button @click="showTemplateModal = true" class="btn btn-outline btn-sm" title="Template">
              <Table class="w-4 h-4" /> Template
            </button>
            <button @click="printTemplate(store.currentAnswerKey)" v-if="store.currentAnswerKey" class="btn btn-outline btn-sm" title="Cetak Lembar Jawaban">
              <FileText class="w-4 h-4" /> Cetak
            </button>
            <button @click="showForm = true; editingKey = null; resetForm()" class="btn btn-primary btn-sm">
              <Plus class="w-4 h-4" /> Baru
            </button>
          </div>
        </div>
      </div>
    </header>

    <main class="max-w-3xl mx-auto px-4 py-6 pb-24 safe-area-bottom">
      <div v-if="answerKeys.length === 0" class="empty-state animate-in">
        <FileText class="w-16 h-16 text-text-tertiary" />
        <h3 class="empty-state-title">Belum ada kunci jawaban</h3>
        <p class="empty-state-description">Buat kunci jawaban pertama untuk memulai koreksi ujian</p>
        <button @click="showForm = true" class="btn btn-primary empty-state-action">
          <Plus class="w-4 h-4" /> Buat Kunci Jawaban
        </button>
      </div>

      <div v-else class="space-y-3 animate-in stagger-in" style="--stagger-delay: 50ms;">
        <div v-for="key in answerKeys" :key="key.id" class="card card-elevated">
          <div class="card-body">
            <div class="flex items-start justify-between mb-4">
              <div class="flex-1">
                <div class="flex items-center gap-2 mb-1">
                  <h3 class="font-semibold text-text-primary">{{ key.name }}</h3>
                  <span v-if="store.currentAnswerKey?.id === key.id" class="badge badge-success">Default</span>
                </div>
                <p class="text-sm text-text-tertiary">{{ key.description || 'Tanpa deskripsi' }}</p>
                <div class="flex items-center gap-4 mt-2 text-xs text-text-tertiary">
                  <span><FileText class="w-3 h-3 inline-block align-middle mr-1" /> {{ key.questionCount }} Soal</span>
                  <span>{{ new Date(key.updatedAt).toLocaleDateString('id-ID') }}</span>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button @click="printTemplate(key)" class="btn btn-ghost btn-icon btn-sm" title="Cetak Lembar Jawaban">
                  <FileText class="w-4 h-4" />
                </button>
                <button @click="duplicateKey(key)" class="btn btn-ghost btn-icon btn-sm" title="Duplikasi">
                  <Copy class="w-4 h-4" />
                </button>
                <button @click="editKey(key)" class="btn btn-ghost btn-icon btn-sm" title="Edit">
                  <Edit class="w-4 h-4" />
                </button>
                <button v-if="store.currentAnswerKey?.id !== key.id" @click="useAsDefault(key)" class="btn btn-outline btn-sm" title="Jadikan Default">
                  <Check class="w-3 h-3" />
                </button>
                <button @click="deleteKey(key.id)" class="btn btn-ghost btn-icon btn-sm text-danger" title="Hapus">
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div class="grid grid-cols-5 gap-1.5 max-h-60 overflow-y-auto">
              <template v-for="i in key.questionCount" :key="i">
                <div class="flex flex-col items-center gap-1 p-2 bg-bg-secondary rounded-lg">
                  <span class="text-xs font-medium text-text-tertiary">{{ i }}</span>
                  <div class="flex gap-1">
                    <button
                      v-for="opt in OPTIONS"
                      :key="opt"
                      @click="setAnswer(i, opt)"
                      :class="getOptionClass(i, opt)"
                      type="button"
                    >
                      {{ opt }}
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </main>

    <div v-if="showForm" class="fixed inset-0 z-modal-backdrop bg-black/50 backdrop-blur-sm" @click="showForm = false">
      <div class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-modal bg-bg-tertiary rounded-2xl w-full max-w-2xl mx-4 max-h-[90vh] shadow-xl animate-in" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">{{ editingKey ? 'Edit' : 'Buat' }} Kunci Jawaban</h3>
          <button @click="showForm = false" class="modal-close"><X class="w-5 h-5" /></button>
        </div>
        <div class="modal-body max-h-[60vh] overflow-y-auto">
          <div class="space-y-4">
            <div class="form-field">
              <label class="label label-required">Nama Kunci Jawaban</label>
              <input v-model="formData.name" type="text" class="input" placeholder="Contoh: UTS Matematika Kelas 9" />
            </div>
            <div class="form-field">
              <label class="label">Deskripsi (opsional)</label>
              <textarea v-model="formData.description" class="input textarea" placeholder="Keterangan tambahan..." rows="2" />
            </div>
            <div class="form-field">
              <label class="label label-required">Jumlah Soal</label>
              <select v-model="formData.questionCount" class="input select">
                <option v-for="n in 50" :key="n" :value="n">{{ n }} Soal</option>
              </select>
            </div>
            <div class="form-field">
              <label class="label label-required">Soal per Halaman</label>
              <select v-model="formData.questionsPerPage" class="input select">
                <option v-for="n in 20" :key="n" :value="n">{{ n }} Soal</option>
              </select>
              <p class="text-xs text-text-tertiary mt-1">Berapa soal per halaman lembar jawaban (untuk navigasi scan)</p>
            </div>

            <div class="border-t border-border-subtle pt-4">
              <h4 class="font-medium text-text-primary mb-3">Kunci Jawaban</h4>
              <div class="grid grid-cols-5 gap-1.5 max-h-60 overflow-y-auto">
                <template v-for="i in formData.questionCount" :key="i">
                  <div class="flex flex-col items-center gap-1 p-2 bg-bg-secondary rounded-lg">
                    <span class="text-xs font-medium text-text-tertiary">{{ i }}</span>
                    <div class="flex gap-1">
                      <button
                        v-for="opt in OPTIONS"
                        :key="opt"
                        @click="setAnswer(i, opt)"
                        :class="getOptionClass(i, opt)"
                        type="button"
                      >
                        {{ opt }}
                      </button>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="showForm = false" class="btn btn-secondary">
            <X class="w-4 h-4" /> Batal
          </button>
          <button @click="saveKey" :disabled="loading" class="btn btn-primary">
            <Save class="w-4 h-4" /> {{ editingKey ? 'Update' : 'Simpan' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="showPrintModal" class="fixed inset-0 z-modal-backdrop bg-black/50 backdrop-blur-sm" @click="showPrintModal = false">
      <div class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-modal bg-bg-tertiary rounded-2xl w-full max-w-xl mx-4 max-h-[90vh] shadow-xl animate-in" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">Lembar Jawaban: {{ printKey?.name }}</h3>
          <button @click="showPrintModal = false" class="modal-close"><X class="w-5 h-5" /></button>
        </div>
        <div class="modal-body max-h-[70vh] overflow-y-auto p-4 print-template">
          <div class="text-center mb-6">
            <h2 class="text-xl font-bold text-text-primary">{{ printKey?.name }}</h2>
            <p class="text-sm text-text-tertiary mt-1">{{ printKey?.description }}</p>
            <p class="text-xs text-text-tertiary mt-1">{{ printKey?.questionCount }} Soal • {{ printKey?.questionsPerPage || 10 }} Soal/Halaman</p>
          </div>
          <div class="space-y-2 mb-4">
            <div class="grid grid-cols-4 gap-2 text-sm">
              <div class="p-2 bg-bg-secondary rounded"><span class="font-medium">Nama:</span> _________________________</div>
              <div class="p-2 bg-bg-secondary rounded"><span class="font-medium">Kelas:</span> _________________________</div>
              <div class="p-2 bg-bg-secondary rounded"><span class="font-medium">Tanggal:</span> _________________________</div>
              <div class="p-2 bg-bg-secondary rounded"><span class="font-medium">Mata Pelajaran:</span> _________________________</div>
            </div>
          </div>
          <div class="space-y-3">
            <template v-for="page in getPrintPages(printKey)" :key="page.page">
              <div class="page-break-inside-avoid">
                <h4 class="font-medium text-text-primary mb-2 text-center">Halaman {{ page.page }} (Soal {{ page.start }}–{{ page.end }})</h4>
                <div class="grid grid-cols-5 gap-1.5">
                  <template v-for="i in page.questions" :key="i">
                    <div class="flex flex-col items-center gap-1 p-2 bg-white border border-border-default rounded-lg">
                      <span class="text-xs font-bold text-text-primary">{{ i }}</span>
                      <div class="flex gap-0.5">
                        <div v-for="opt in OPTIONS" :key="opt" class="w-7 h-7 border border-border-default rounded flex items-center justify-center text-xs font-medium text-text-tertiary hover:bg-primary/5">
                          {{ opt }}
                        </div>
                      </div>
                    </div>
                    </div>
                    </div>
                    </div>

                    <div v-if="showTemplateModal" class="fixed inset-0 z-modal-backdrop bg-black/50 backdrop-blur-sm" @click="showTemplateModal = false">
                    <div class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-modal bg-bg-tertiary rounded-2xl w-full max-w-xl mx-4 max-h-[80vh] shadow-xl animate-in" @click.stop>
                    <div class="modal-header">
                    <h3 class="modal-title">Pilih Template</h3>
                    <button @click="showTemplateModal = false" class="modal-close"><X class="w-5 h-5" /></button>
                    </div>
                    <div class="modal-body max-h-[60vh] overflow-y-auto p-4">
                    <p class="text-sm text-text-tertiary mb-4">Pilih template untuk memulai cepat, lalu edit sesuai kebutuhan.</p>
                    <div class="space-y-2">
                      <template v-for="t in TEMPLATES" :key="t.id">
                        <button @click="useTemplate(t)" class="btn btn-outline w-full justify-start p-3 gap-3 hover:bg-primary/5">
                          <div class="flex-1">
                            <p class="font-medium text-text-primary">{{ t.name }}</p>
                            <p class="text-xs text-text-tertiary">{{ t.description }}</p>
                            <p class="text-xs text-text-tertiary mt-1">{{ t.questionCount }} Soal • {{ t.questionsPerPage }} Soal/Halaman</p>
                          </div>
                          <ArrowRight class="w-5 h-5 text-text-tertiary" />
                        </button>
                      </template>
                    </div>
                    </div>
                    <div class="modal-footer">
                    <button @click="showTemplateModal = false" class="btn btn-secondary w-full">Tutup</button>
                    </div>
                    </div>
                    </div>
                    </div>
                    </template>
            </div>
          </div>
          <div class="modal-footer">
            <button @click="showTemplateModal = false" class="btn btn-secondary w-full">Tutup</button>
          </div>
          </div>
          </div>

          </div>
          </template>
