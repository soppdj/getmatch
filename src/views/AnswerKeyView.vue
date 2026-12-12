<script setup>
import { ref, onMounted, computed } from 'vue'
import { useAppStore } from '@/stores/app'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { Plus, Edit, Trash2, Save, X, Check, Copy, FileText, ArrowLeft } from 'lucide-vue-next'

const store = useAppStore()
const router = useRouter()
const { answerKeys } = storeToRefs(store)

const showForm = ref(false)
const editingKey = ref(null)
const formData = ref({
  name: '',
  description: '',
  questionCount: 25,
  answers: {}
})

const OPTIONS = ['A', 'B', 'C', 'D']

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
        answers: { ...formData.value.answers }
      })
    } else {
      await store.createAnswerKey({
        name: formData.value.name.trim(),
        description: formData.value.description.trim(),
        questionCount: formData.value.questionCount,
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
          <button @click="showForm = true; editingKey = null; resetForm()" class="btn btn-primary btn-sm">
            <Plus class="w-4 h-4" /> Baru
          </button>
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
  </div>
</template>
