<template>
  <router-view/>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const useLayout = computed(() => route.meta.layout !== false)
</script>

<style>
@import "@/assets/css/plugins.css";
@import "@/assets/css/admin-panel.css";
</style>
