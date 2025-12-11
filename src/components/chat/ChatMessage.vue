<!-- Updated ChatMessage.vue -->
<template>
  <div v-if="messageType === 'text'" class="message"
    :class="{ 'user-message': isUser, 'bot-message': !isUser && !isInfo, 'info-message': isInfo }">
    <div class="message-content" v-html="displayContent"></div>

    <!-- If this is a bot response (non-user, non-info) -->
    <template v-if="!isUser && !isInfo">
      <!-- Show flag icon + responseTime for non-"User" -->
      <div v-if="responseTime !== null && role !== 'User'" class="meta-container">
        <span class="response-time">Response time: {{ responseTime.toFixed(2) }} s</span>
        <div class="flag-container">
          <button class="btn btn-sm btn-outline-danger flag-button" @click="openStatusPopup">
            <i class="fas fa-flag"></i>
          </button>
        </div>
      </div>

      <StatusPopup v-if="popupOpen" :messageId="id" @updated="onStatusUpdated" @close="popupOpen = false" />
    </template>
  </div>

  <!-- Product Carousel for demonstrating media -->
  <!-- Replace the existing carousel div with this simplified version -->
  <div v-if="messageType === 'carousel'" class="message bot-message">
    <!-- <h4>CAROUSEL</h4>
<p>Raw carouselData: {{ props.carouselData }}</p>
<p>Processed items: {{ items }}</p>
<p>Media URLs: {{ items.length }} items</p> -->
    <!-- Only show ProductCarousel if data exists -->
    <ProductCarousel v-if="items.length" :items="items" :auto-rotate-interval="4000" :enable-auto-rotate="false"
      @product-selected="onProductSelected" @slide-changed="onSlideChanged" />



  </div>

  <!-- Single Image (existing functionality) -->
  <div v-if="messageType === 'image' && mediaData" class="message bot-message">
  <div class="product-container">
  <div class="product-card">
      <img :src="mediaData.imageUrl" alt="Product demonstration" class="product-image"
        @click="$emit('imageClick', mediaData)" />
      <div class="product-info">
        <h6 class="product-name">{{ mediaData.product }}</h6>

        <button v-if="mediaData.productUrl" class="btn btn-sm btn-outline-secondary ms-1"
          @click="$emit('imageUrlOpen', mediaData)">
          <i class="bi bi-box-arrow-up-right"></i>
        </button>
      </div>
    </div>
  </div>
    


    <!-- <div class="mt-2" v-if="mediaData.productUrl">
      <button class="btn btn-sm btn-outline-secondary" @click="$emit('imageUrlOpen', mediaData)">
        <i class="bi bi-box-arrow-up-right me-1"></i>
        Open product page
      </button>
    </div> -->
  </div>

  <template v-if="!isUser && !isInfo && role === 'Administrator'">
    <div class="play-container" v-if="audioId">
      <button class="btn btn-sm btn-outline-secondary ms-2" @click="changeContent">
        {{ raw ? 'Clean response' : 'Raw response' }}
      </button>
    </div>
  </template>

  <template v-if="!isUser && !isInfo">
    <div class="play-container" v-if="audioId">
      <button class="me-2 btn btn-sm btn-outline-danger" @click="stopAudio">
        <i class="fa-solid fa-volume-xmark"></i>
      </button>
      <button class="btn btn-sm btn-outline-success" @click="playAudio">
        <i class="fa-solid fa-volume-high"></i>
      </button>
      <span class="play-hint">Click to repeat audio</span>
      <audio ref="audioEl" @ended="onAudioEnded" @pause="onAudioEnded" @error="onAudioEnded" hidden>
      </audio>
    </div>
  </template>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import { getTTS } from '@/services/shopifyChatApi.js';
import StatusPopup from './StatusPopup.vue';
import ProductCarousel from './ProductCarousel.vue'; // Import the carousel component

const props = defineProps({
  id: { type: [Number, String], default: null },
  content: { type: String, required: true },
  rawContent: { type: String, required: true },
  isUser: { type: Boolean, default: false },
  isInfo: { type: Boolean, default: false },
  responseTime: { type: Number, default: null },
  audioId: { type: [Number, String], default: null },
  isAudioPlaying: { type: Boolean, default: false },
  messageType: { type: String, default: 'text' }, // 'text', 'image', 'carousel'
  mediaData: { type: Object, default: null },
  carouselData: { type: Object, default: null }
});

const displayContent = ref(props.content)
let raw = false;
watch(() => props.content, v => displayContent.value = v)

const items = computed(() => {
  const data = props.carouselData;

  if (!data || typeof data !== "object" || Array.isArray(data)) return [];

  const {
    demonstrating_media_url = [],
    demonstrating_product = [],
    demonstrating_product_url = []
  } = data;

  return demonstrating_product.map((title, i) => ({
    title,
    image: demonstrating_media_url[i],
    url: demonstrating_product_url[i]
  }));
});



function changeContent() {
  displayContent.value = raw ? props.content : props.rawContent;
  raw = !raw;
}

// Determine user role from localStorage
const role = localStorage.getItem('user_role') || '';

const emit = defineEmits([
  'playAudioEvent',
  'stopAudio',
  'audioEnded',
  'statusUpdated',
  'imageClick',
  'imageUrlOpen',
  'productSelected', // New event for carousel
  'slideChanged'     // New event for carousel
]);

const audioEl = ref(null);
const popupOpen = ref(false);

async function playAudio() {
  try {
    const audioUrl = await getTTS(props.audioId);
    emit('playAudioEvent', { audioUrl, content: props.content });
    audioEl.value.src = audioUrl;
  } catch (err) {
    console.error('Error fetching TTS audio:', err);
  }
}

function stopAudio() {
  emit('stopAudio');
}

function onAudioEnded() {
  emit('audioEnded');
}

// Carousel event handlers
function onProductSelected(product) {
  emit('productSelected', { messageId: props.id, product });
}

function onSlideChanged(slideIndex) {
  emit('slideChanged', { messageId: props.id, slideIndex });
}

watch(() => props.isPlaying, (isPlaying) => {
  if (!props.isDesktop) return;
  const viewer = animationViewer.value;
  if (!viewer) return;

  if (isPlaying) {
    // viewer.playAnimation('just_speaking');
  } else {
    viewer.removeFullScreenImage();
    viewer.stopAnimation();
    viewer.stopBlendedAnimation();

    if (props.currentEmotion == 'demonstrating') {
      viewer.playAnimation('demonstrating.003');
    } else {
      viewer.playAnimation('neutral');
    }
  }
});

function openStatusPopup() {
  popupOpen.value = true;
}

function onStatusUpdated(payload) {
  emit('statusUpdated', payload);
  popupOpen.value = false;
}
</script>

<style scoped>
/* Existing styles remain the same */
.message {
  margin: 0.5rem 0;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  max-width: 90%;
  position: relative;
}

.user-message {
  margin-left: auto;
}

.bot-message {
  margin-right: auto;
}

.info-message {
  text-align: center;
  font-style: italic;
}

.message-content {
  word-wrap: break-word;
}

.play-container {
  margin-top: 0.25rem;
}

.meta-container {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.response-time {
  font-size: 0.8rem;
  color: #6c757d;
}

.product-container {
  width: 100%;
  max-width: 500px;
  margin: 20px auto;
  position: relative;
  font-family: sans-serif;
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

.play-hint{
  margin-left: 4px;
  font-size: 12px;
  color: #8d8d8d;
}
</style>