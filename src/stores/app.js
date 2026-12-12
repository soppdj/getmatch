import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  initializeDefaultData,
  AnswerKeyService,
  ExamSessionService,
  ExamHistoryService,
  SettingsService
} from '@/utils/db'

export const useAppStore = defineStore('app', () => {
  const answerKeys = ref([])
  const currentAnswerKey = ref(null)
  const examSessions = ref([])
  const currentSession = ref(null)
  const examHistory = ref([])
  const settings = ref({})
  const isInitialized = ref(false)
  const loading = ref(false)
  const error = ref(null)

  const activeSessions = computed(() => examSessions.value.filter(s => s.status === 'in_progress'))
  const completedSessions = computed(() => examSessions.value.filter(s => s.status === 'completed'))

  async function init() {
    if (isInitialized.value) return
    loading.value = true
    error.value = null
    try {
      await initializeDefaultData()
      await loadAll()
      isInitialized.value = true
    } catch (err) {
      error.value = err.message
      console.error('Init error:', err)
    } finally {
      loading.value = false
    }
  }

  async function loadAll() {
    const [keys, sessions, history, settingsData] = await Promise.all([
      AnswerKeyService.getAll(),
      ExamSessionService.getAll(),
      ExamHistoryService.getAll(),
      SettingsService.getAll()
    ])
    answerKeys.value = keys
    examSessions.value = sessions
    examHistory.value = history.reverse()
    settings.value = settingsData

    if (keys.length > 0 && !currentAnswerKey.value) {
      currentAnswerKey.value = keys[0]
    }
  }

  async function createAnswerKey(keyData) {
    loading.value = true
    try {
      const newKey = await AnswerKeyService.create(keyData)
      answerKeys.value.unshift(newKey)
      if (!currentAnswerKey.value) currentAnswerKey.value = newKey
      return newKey
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateAnswerKey(id, updates) {
    loading.value = true
    try {
      const updated = await AnswerKeyService.update(id, updates)
      const idx = answerKeys.value.findIndex(k => k.id === id)
      if (idx !== -1) answerKeys.value[idx] = updated
      if (currentAnswerKey.value?.id === id) currentAnswerKey.value = updated
      return updated
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteAnswerKey(id) {
    loading.value = true
    try {
      await AnswerKeyService.delete(id)
      answerKeys.value = answerKeys.value.filter(k => k.id !== id)
      if (currentAnswerKey.value?.id === id) {
        currentAnswerKey.value = answerKeys.value[0] || null
      }
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  function setCurrentAnswerKey(key) {
    currentAnswerKey.value = key
  }

  async function createExamSession(sessionData) {
    loading.value = true
    try {
      const session = await ExamSessionService.create({
        ...sessionData,
        answerKeyId: currentAnswerKey.value?.id,
        answerKeyName: currentAnswerKey.value?.name
      })
      examSessions.value.unshift(session)
      currentSession.value = session
      return session
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function loadExamSession(id) {
    loading.value = true
    try {
      const session = await ExamSessionService.getById(id)
      currentSession.value = session
      return session
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateSessionAnswers(pageAnswers) {
    if (!currentSession.value) throw new Error('Tidak ada sesi aktif')
    loading.value = true
    try {
      const updated = await ExamSessionService.updateAnswers(currentSession.value.id, pageAnswers)
      currentSession.value = updated
      const idx = examSessions.value.findIndex(s => s.id === updated.id)
      if (idx !== -1) examSessions.value[idx] = updated
      return updated
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function completeSession(results) {
    if (!currentSession.value) throw new Error('Tidak ada sesi aktif')
    loading.value = true
    try {
      const completed = await ExamSessionService.complete(currentSession.value.id, results)
      currentSession.value = completed
      const idx = examSessions.value.findIndex(s => s.id === completed.id)
      if (idx !== -1) examSessions.value[idx] = completed
      await loadAll()
      return completed
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function deleteExamSession(id) {
    loading.value = true
    try {
      await ExamSessionService.delete(id)
      examSessions.value = examSessions.value.filter(s => s.id !== id)
      if (currentSession.value?.id === id) currentSession.value = null
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function loadHistory() {
    loading.value = true
    try {
      examHistory.value = (await ExamHistoryService.getAll()).reverse()
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  async function clearHistory() {
    loading.value = true
    try {
      await ExamHistoryService.clearAll()
      examHistory.value = []
    } catch (err) {
      error.value = err.message
    } finally {
      loading.value = false
    }
  }

  async function getSetting(key) {
    return SettingsService.get(key)
  }

  async function setSetting(key, value) {
    await SettingsService.set(key, value)
    settings.value[key] = value
  }

  return {
    answerKeys,
    currentAnswerKey,
    examSessions,
    currentSession,
    examHistory,
    settings,
    isInitialized,
    loading,
    error,
    activeSessions,
    completedSessions,
    init,
    createAnswerKey,
    updateAnswerKey,
    deleteAnswerKey,
    setCurrentAnswerKey,
    createExamSession,
    loadExamSession,
    updateSessionAnswers,
    completeSession,
    deleteExamSession,
    loadHistory,
    clearHistory,
    getSetting,
    setSetting
  }
})
