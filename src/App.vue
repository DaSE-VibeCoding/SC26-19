<template>
  <div class="app-shell">
    <AppNavbar />
    <main class="main-content" :class="{ 'main-content--overview': route.name === 'Overview' }">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import AppNavbar from './components/AppNavbar.vue'
import { useRoute } from 'vue-router'
import { useDomLocale } from './composables/useDomLocale'

const route = useRoute()
useDomLocale()
</script>
