<script setup>
import ToastContainer from './components/layout/ToastContainer.vue'
</script>

<template>
  <div class="min-h-screen bg-brand-surface text-brand-ink antialiased">
    <ToastContainer />
    <router-view />
  </div>
</template>
