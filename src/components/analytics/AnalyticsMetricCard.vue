<template>
  <div class="col-lg-3 col-md-6 col-sm-6 mb-3">
    <div class="card metric-card shadow-sm">
      <div class="card-body">
        <h5 class="card-title">{{ title }}</h5>
        <p class="card-text metric-value">
          <span v-if="loading" class="loading">Loading...</span>
          <span v-else>{{ value }}</span>
        </p>
        <small class="text-muted">{{ subtitle }}</small>
      </div>
    </div>
  </div>
</template>
<script setup>
defineProps({
  title: String,
  value: [String, Number],
  subtitle: String,
  loading: Boolean
})
</script>
