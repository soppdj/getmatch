import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: 'GetMatch - Beranda' }
  },
  {
    path: '/answer-keys',
    name: 'answerKeys',
    component: () => import('@/views/AnswerKeyView.vue'),
    meta: { title: 'GetMatch - Kunci Jawaban' }
  },
  {
    path: '/scanner/:sessionId',
    name: 'scanner',
    component: () => import('@/views/ScannerView.vue'),
    meta: { title: 'GetMatch - Scanner', requiresCamera: true },
    props: true
  },
  {
    path: '/result/:sessionId',
    name: 'result',
    component: () => import('@/views/ResultView.vue'),
    meta: { title: 'GetMatch - Hasil' },
    props: true
  },
  {
    path: '/history',
    name: 'history',
    component: () => import('@/views/HistoryView.vue'),
    meta: { title: 'GetMatch - Riwayat' }
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { title: 'GetMatch - Pengaturan' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title || 'GetMatch'
  next()
})

export default router