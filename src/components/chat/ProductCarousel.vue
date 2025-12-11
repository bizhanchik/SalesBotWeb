<template>
  <div class="product-carousel">
    <div class="carousel-container" ref="carouselContainer">
      <div class="carousel-track" 
           :style="{ transform: `translateX(-${currentSlide * 100}%)` }"
           @touchstart="handleTouchStart"
           @touchmove="handleTouchMove"
           @touchend="handleTouchEnd">

        <div v-for="(item, index) in items" 
             :key="index" 
             class="carousel-slide">
          <div class="product-card">
            <img :src="item.image" 
                 :alt="item.title" 
                 class="product-image"
                 @click="handleImageClick(index)" />
            <div class="product-info">
              <h6 class="product-name">{{ item.title }}</h6>
              <!-- <button class="btn btn-sm btn-primary select-btn" 
                      @click="selectProduct(index)">
                <i class="bi bi-cart-plus me-1"></i>
                Select
              </button> -->
              <button v-if="item.url" 
                      class="btn btn-sm btn-outline-secondary ms-1" 
                      @click="openProductUrl(index)">
                <i class="bi bi-box-arrow-up-right"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Navigation arrows -->
      <button v-if="items.length > 1 && currentSlide > 0" 
              class="nav-btn prev-btn" 
              @click="prevSlide">
        <i class="bi bi-chevron-left"></i>
      </button>
      <button v-if="items.length > 1 && currentSlide < items.length - 1" 
              class="nav-btn next-btn" 
              @click="nextSlide">
        <i class="bi bi-chevron-right"></i>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  items: {
    type: Array,
    required: true // [{ title, image, url }]
  },
  autoRotateInterval: {
    type: Number,
    default: 5000
  },
  enableAutoRotate: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['productSelected', 'slideChanged'])

const currentSlide = ref(0)
const carouselContainer = ref(null)
const autoRotateTimer = ref(null)

// Touch handling
const touchStartX = ref(0)
const touchEndX = ref(0)
const isDragging = ref(false)

function selectProduct(index) {
  emit('productSelected', props.items[index])
}

function openProductUrl(index) {
  if (props.items[index].url) {
    window.open(props.items[index].url, '_blank', 'noopener,noreferrer')
  }
}

function handleImageClick(index) {
  selectProduct(index)
}

function goToSlide(index) {
  if (index >= 0 && index < props.items.length) {
    currentSlide.value = index
    emit('slideChanged', index)
    resetAutoRotate()
  }
}

function nextSlide() {
  if (currentSlide.value < props.items.length - 1) {
    goToSlide(currentSlide.value + 1)
  }
}

function prevSlide() {
  if (currentSlide.value > 0) {
    goToSlide(currentSlide.value - 1)
  }
}

// Touch handling
function handleTouchStart(e) {
  touchStartX.value = e.touches[0].clientX
  isDragging.value = false
  clearAutoRotate()
}

function handleTouchMove(e) {
  if (!touchStartX.value) return
  
  const currentX = e.touches[0].clientX
  const diff = touchStartX.value - currentX
  if (Math.abs(diff) > 5) isDragging.value = true
}

function handleTouchEnd(e) {
  if (!isDragging.value) return
  
  touchEndX.value = e.changedTouches[0].clientX
  const diff = touchStartX.value - touchEndX.value
  
  if (Math.abs(diff) > 50) {
    diff > 0 ? nextSlide() : prevSlide()
  }
  
  resetAutoRotate()
  touchStartX.value = 0
  touchEndX.value = 0
  isDragging.value = false
}

// Auto-rotate functionality
function startAutoRotate() {
  if (!props.enableAutoRotate || props.items.length <= 1) return
  
  autoRotateTimer.value = setInterval(() => {
    const nextIndex = currentSlide.value === props.items.length - 1 
      ? 0 
      : currentSlide.value + 1
    goToSlide(nextIndex)
  }, props.autoRotateInterval)
}

function clearAutoRotate() {
  if (autoRotateTimer.value) {
    clearInterval(autoRotateTimer.value)
    autoRotateTimer.value = null
  }
}

function resetAutoRotate() {
  clearAutoRotate()
  if (props.enableAutoRotate) {
    setTimeout(startAutoRotate, 2000)
  }
}

onMounted(() => {
  if (props.enableAutoRotate) startAutoRotate()
})

onUnmounted(() => {
  clearAutoRotate()
})
</script>


<style scoped>
.product-carousel {
  width: 100%;
  max-width: 500px;
  margin: 20px auto;
  position: relative;
  font-family: sans-serif;
}

.carousel-container {
  position: relative;
  overflow: hidden;
  width: 100%;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.carousel-track {
  display: flex;
  width: 100%;
  transition: transform 0.5s ease;
}

.carousel-slide {
  flex: 0 0 100%;  
  max-width: 100%;
  position: relative;
}

.product-card {
  width: 100%;
  height: 300px;
  position: relative;
}

.product-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 12px;
}

/* Overlay info */
.product-info {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  padding: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 0 0 12px 12px;
}

.product-name {
  font-size: 14px;
  font-weight: 600;
  margin: 0;
  flex: 1;
  text-align: left;
}

.product-info button {
  color: #fff;
  border-color: #fff;
}

/* Navigation arrows */
.nav-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.8);
  border: none;
  padding: 8px 12px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 20px;
  color: #333;
  transition: background 0.2s;
  z-index: 2;
}

.nav-btn:hover {
  background: rgba(255, 255, 255, 1);
}

.prev-btn {
  left: 10px;
}

.next-btn {
  right: 10px;
}

</style>
