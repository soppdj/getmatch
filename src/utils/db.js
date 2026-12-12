import { openDB } from 'idb'

const DB_NAME = 'getmatch-db'
const DB_VERSION = 1

const STORES = {
  ANSWER_KEYS: 'answerKeys',
  EXAM_SESSIONS: 'examSessions',
  EXAM_HISTORY: 'examHistory',
  SETTINGS: 'settings'
}

let dbInstance = null

export async function getDB() {
  if (dbInstance) return dbInstance

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORES.ANSWER_KEYS)) {
        const keyStore = db.createObjectStore(STORES.ANSWER_KEYS, { keyPath: 'id' })
        keyStore.createIndex('name', 'name')
        keyStore.createIndex('createdAt', 'createdAt')
      }

      if (!db.objectStoreNames.contains(STORES.EXAM_SESSIONS)) {
        const sessionStore = db.createObjectStore(STORES.EXAM_SESSIONS, { keyPath: 'id' })
        sessionStore.createIndex('studentName', 'studentName')
        sessionStore.createIndex('answerKeyId', 'answerKeyId')
        sessionStore.createIndex('status', 'status')
        sessionStore.createIndex('updatedAt', 'updatedAt')
      }

      if (!db.objectStoreNames.contains(STORES.EXAM_HISTORY)) {
        const historyStore = db.createObjectStore(STORES.EXAM_HISTORY, { keyPath: 'id', autoIncrement: true })
        historyStore.createIndex('studentName', 'studentName')
        historyStore.createIndex('answerKeyId', 'answerKeyId')
        historyStore.createIndex('completedAt', 'completedAt')
      }

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' })
      }
    }
  })

  return dbInstance
}

export async function initializeDefaultData() {
  const db = await getDB()

  const existingKeys = await db.getAll(STORES.ANSWER_KEYS)
  if (existingKeys.length === 0) {
    const defaultKey = {
      id: 'default',
      name: 'Kunci Default (25 Soal)',
      description: 'Kunci jawaban default untuk ujian 25 soal pilihan ganda A-D',
      answers: {
        1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'A',
        6: 'B', 7: 'C', 8: 'D', 9: 'A', 10: 'B',
        11: 'C', 12: 'D', 13: 'A', 14: 'B', 15: 'C',
        16: 'D', 17: 'A', 18: 'B', 19: 'C', 20: 'D',
        21: 'A', 22: 'B', 23: 'C', 24: 'D', 25: 'A'
      },
      questionCount: 25,
      questionsPerPage: 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    await db.put(STORES.ANSWER_KEYS, defaultKey)
  }

  const settings = await db.getAll(STORES.SETTINGS)
  if (settings.length === 0) {
    await db.put(STORES.SETTINGS, { key: 'cameraFacingMode', value: 'environment' })
    await db.put(STORES.SETTINGS, { key: 'autoSave', value: true })
    await db.put(STORES.SETTINGS, { key: 'showOverlay', value: true })
    await db.put(STORES.SETTINGS, { key: 'vibrationFeedback', value: true })
  }
}

export const AnswerKeyService = {
  async getAll() {
    const db = await getDB()
    return db.getAllFromIndex(STORES.ANSWER_KEYS, 'createdAt')
  },

  async getById(id) {
    const db = await getDB()
    return db.get(STORES.ANSWER_KEYS, id)
  },

  async create(key) {
    const db = await getDB()
    const newKey = {
      ...key,
      id: key.id || crypto.randomUUID(),
      questionsPerPage: key.questionsPerPage || 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    await db.put(STORES.ANSWER_KEYS, newKey)
    return newKey
  },

  async update(id, updates) {
    const db = await getDB()
    const existing = await db.get(STORES.ANSWER_KEYS, id)
    if (!existing) throw new Error('Kunci jawaban tidak ditemukan')
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() }
    await db.put(STORES.ANSWER_KEYS, updated)
    return updated
  },

  async delete(id) {
    const db = await getDB()
    await db.delete(STORES.ANSWER_KEYS, id)
  }
}

export const ExamSessionService = {
  async getAll() {
    const db = await getDB()
    return db.getAllFromIndex(STORES.EXAM_SESSIONS, 'updatedAt')
  },

  async getById(id) {
    const db = await getDB()
    return db.get(STORES.EXAM_SESSIONS, id)
  },

  async create(session) {
    const db = await getDB()
    const newSession = {
      ...session,
      id: session.id || crypto.randomUUID(),
      status: 'in_progress',
      currentPage: 1,
      questionsPerPage: session.questionsPerPage || 10,
      answeredQuestions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    await db.put(STORES.EXAM_SESSIONS, newSession)
    return newSession
  },

  async update(id, updates) {
    const db = await getDB()
    const existing = await db.get(STORES.EXAM_SESSIONS, id)
    if (!existing) throw new Error('Sesi ujian tidak ditemukan')
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() }
    await db.put(STORES.EXAM_SESSIONS, updated)
    return updated
  },

  async updateAnswers(sessionId, pageAnswers) {
    const db = await getDB()
    const session = await db.get(STORES.EXAM_SESSIONS, sessionId)
    if (!session) throw new Error('Sesi ujian tidak ditemukan')

    const answeredQuestions = { ...session.answeredQuestions, ...pageAnswers }
    const qpp = session.questionsPerPage || 10
    const currentPage = Math.max(session.currentPage, ...Object.keys(pageAnswers).map(Number).filter(k => !isNaN(k)).map(q => Math.ceil(q / qpp)))

    const updated = {
      ...session,
      answeredQuestions,
      currentPage,
      updatedAt: new Date().toISOString()
    }
    await db.put(STORES.EXAM_SESSIONS, updated)
    return updated
  },

  async complete(id, results) {
    const db = await getDB()
    const session = await db.get(STORES.EXAM_SESSIONS, id)
    if (!session) throw new Error('Sesi ujian tidak ditemukan')

    const completedSession = {
      ...session,
      status: 'completed',
      results,
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    await db.put(STORES.EXAM_SESSIONS, completedSession)

    const historyEntry = {
      studentName: session.studentName,
      studentClass: session.studentClass,
      answerKeyId: session.answerKeyId,
      answerKeyName: session.answerKeyName,
      results,
      completedAt: completedSession.completedAt
    }
    await db.add(STORES.EXAM_HISTORY, historyEntry)

    return completedSession
  },

  async delete(id) {
    const db = await getDB()
    await db.delete(STORES.EXAM_SESSIONS, id)
  }
}

export const ExamHistoryService = {
  async getAll() {
    const db = await getDB()
    return db.getAllFromIndex(STORES.EXAM_HISTORY, 'completedAt')
  },

  async getByStudent(studentName) {
    const db = await getDB()
    return db.getAllFromIndex(STORES.EXAM_HISTORY, 'studentName', studentName)
  },

  async delete(id) {
    const db = await getDB()
    await db.delete(STORES.EXAM_HISTORY, id)
  },

  async clearAll() {
    const db = await getDB()
    await db.clear(STORES.EXAM_HISTORY)
  }
}

export const SettingsService = {
  async get(key) {
    const db = await getDB()
    const setting = await db.get(STORES.SETTINGS, key)
    return setting?.value
  },

  async set(key, value) {
    const db = await getDB()
    await db.put(STORES.SETTINGS, { key, value })
  },

  async getAll() {
    const db = await getDB()
    const settings = await db.getAll(STORES.SETTINGS)
    return Object.fromEntries(settings.map(s => [s.key, s.value]))
  }
}
