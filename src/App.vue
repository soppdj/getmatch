<script setup>
import { ref, onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useAppStore } from '@/stores/app'

const store = useAppStore()
const isLoading = ref(true)
const errorMsg = ref(null)

onMounted(async () => {
  try {
    await store.init()
  } catch (err) {
    errorMsg.value = err.message
    console.error('Init failed:', err)
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <div class="min-h-screen bg-bg-primary">
    <div v-if="isLoading" class="flex items-center justify-center h-screen">
      <div class="text-center">
        <div class="loading-spinner mx-auto mb-4"></div>
        <p class="text-text-secondary">Memuat GetMatch...</p>
      </div>
    </div>
    <div v-else-if="errorMsg" class="p-6">
      <h1 class="text-xl font-bold text-danger">Error</h1>
      <p class="text-text-secondary">{{ errorMsg }}</p>
      <button @click="store.init()" class="btn btn-primary mt-4">Retry</button>
    </div>
    <RouterView v-else />
  </div>
</template>
