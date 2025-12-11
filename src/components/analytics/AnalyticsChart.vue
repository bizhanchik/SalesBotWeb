<template>
  <div class="card shadow-sm h-100 mb-4">
    <div class="card-header period-label">{{ title }}</div>
    <div class="card-body">
      <div class="chart-container">
        <div v-if="loading" class="chart-loading">
          <span class="loading">Loading Chart...</span>
        </div>
        <div class="chart-wrapper">
          <canvas v-show="!loading" ref="canvas"></canvas>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { ref, watch, onMounted } from 'vue'
import Chart from 'chart.js/auto'

const props = defineProps({
  title: String,
  labels: Array,
  data: Array,
  loading: Boolean
})
const canvas = ref(null)
let chartInstance = null

function renderChart() {
  if (!canvas.value || props.loading) return
  if (chartInstance) chartInstance.destroy()
  chartInstance = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels: props.labels,
      datasets: [{
        label: 'Number of Responses',
        data: props.data,
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(255, 159, 64, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 99, 132, 0.6)'
        ],
        borderColor: [
          'rgba(75, 192, 192, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(255, 159, 64, 1)',
          'rgba(153, 102, 255, 1)',
          'rgba(255, 99, 132, 1)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Count' } },
        x: { title: { display: true, text: 'Response Time Range (seconds)' } }
      },
      plugins: {
        legend: { display: false }
      }
    }
  })
}

watch(() => [props.labels, props.data, props.loading], renderChart, { deep: true })
onMounted(renderChart)
</script>


<style scoped>
.chart-wrapper {
  position: relative;
  height: 300px;
}

</style>