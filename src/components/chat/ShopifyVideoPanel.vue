<template>
  <div class="card card-round mb-2 flex-grow-1 d-flex flex-column">
    <div class="card-body p-0 flex-grow-1 position-relative video-container" ref="cardBody" @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave">
      <threejs-animation-viewer  ref="animationViewer" id="viewer" transition-time="300" background-color="#ebebeb"
        camera-position="0,1.5,1" auto-rotate="false" />

      <!-- Stop Button Overlay -->
      <div v-show="showStopButton && isPlaying" class="stop-button-overlay" @click="stopSpeaking">
        <div class="overlay-content">
          <button class="btn btn-danger btn-lg stop-btn" @click.stop="stopSpeaking" title="Stop Speaking">
            <i class="bi bi-stop-fill"></i>
            <span class="ms-2">Stop</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Add this section in your ShopifyVideoPanel.vue template, before the media controls -->
    <!-- <div class="testing-controls p-3 border-top" v-if="showTestingControls">
      <div class="control-group mb-3">
        <label class="form-label small">Test Emotions:</label>
        <div class="selector-button">
          <button class="arrow-btn" @click="prevEmotion">
            <i class="bi bi-chevron-left"></i>
          </button>
          <span class="selector-text">{{ currentTestEmotion }}</span>
          <button class="arrow-btn" @click="nextEmotion">
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
        <button class="test-btn btn-primary" @click="testEmotion">Test Emotion</button>
      </div>

      <div class="control-group">
        <label class="form-label small">Test Products:</label>
        <div class="selector-button">
          <button class="arrow-btn" @click="prevProduct">
            <i class="bi bi-chevron-left"></i>
          </button>
          <span class="selector-text">{{ currentTestProduct }}</span>
          <button class="arrow-btn" @click="nextProduct">
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
        <button class="test-btn btn-success" @click="testProduct">Test Product</button>
      </div>

      <div class="control-group">
        <label class="form-label small">Test Background:</label>
        <div class="selector-button">
          <button class="arrow-btn" @click="prevB">
            <i class="bi bi-chevron-left"></i>
          </button>
          <span class="selector-text">{{ currentTestBg }}</span>
          <button class="arrow-btn" @click="nextBg">
            <i class="bi bi-chevron-right"></i>
          </button>
        </div>
        <button class="test-btn btn-success" @click="testBg">Test Background</button>
      </div>

      <button class="btn btn-sm btn-outline-secondary mt-2" @click="showTestingControls = false">
        Hide Testing
      </button>
    </div> -->

    <!-- Show Testing Button when hidden -->
    <!-- <div class="testing-toggle p-2" v-if="!showTestingControls">
      <button class="btn btn-sm btn-outline-primary" @click="showTestingControls = true">
        Show Testing Controls
      </button>
    </div> -->

    <!-- Media Controls Section -->
    <div class="media-controls p-3">
      <button class="btn btn-outline-danger w-100 disconnect-btn" @click="handleDisconnectMedia" :disabled="!isSessionReady"
        title="Disconnect Camera and Microphone">
        <i class="bi bi-camera-video-off me-2"></i>
        <i class="bi bi-mic-mute me-2"></i>
        {{ isConnected ? 'Disconnect media' : 'Connect media' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, defineProps, defineEmits, watch, computed } from 'vue'
import originalModelUrl from '@/assets/models/john_animation.glb?url';

const props = defineProps({
  currentEmotion: {
    type: String,
    default: 'neutral'
  },
  isPlaying: {
    type: Boolean,
    default: false
  },
  isConnected: {
    type: Boolean,
    default: false
  },
  productUrl: {
    type: String,
    default: 'LED Cap'
  },
  demonstratingType: {
    type: String,
    default: 'tablet'
  },
  isDesktop: {
    type: Boolean,
    default: false
  },
  isSessionReady: {
    type: Boolean,
    default: false
  },
})

const emit = defineEmits(['emotion-changed', 'stop-speaking', 'disconnect-media'])

const cardBody = ref(null);
const animationViewer = ref(null);
const showStopButton = ref(false);

import modelUrl from '@/assets/models/john_animation.glb?url'

const onMouseEnter = () => {
  if (props.isPlaying) {
    showStopButton.value = true;
  }
}

const onMouseLeave = () => {
  showStopButton.value = false;
}

// stop speaking
const stopSpeaking = () => {
  console.log('Stop button clicked');
  emit('stop-speaking');
}

// media disconnection
const handleDisconnectMedia = () => {
  console.log('Disconnect media button clicked');
  emit('disconnect-media');
}


// Load model directly
const loadModel = async () => {
  try {
    const viewer = animationViewer.value
    if (!viewer) {
      console.error('Viewer not found')
      return
    }

    console.log('Loading model...')
    // console.log('modelUrl =', modelUrl);
    await viewer.loadModel(modelUrl)
    console.log('Model loaded successfully')
    viewer.playAnimation('neutral')
  } catch (error) {
    console.error('Failed to load model:', error)
  }
}

// Play animation directly
const playAnimation = (animationName) => {
  try {
    const viewer = animationViewer.value
    if (!viewer) {
      console.error('Viewer not found')
      return
    }

    console.log(`Playing animation: ${animationName}`)
    viewer.playAnimation(animationName)
  } catch (error) {
    console.error('Failed to play animation:', error)
  }
}


watch(() => props.isPlaying, (isPlaying) => {
  if(!props.isDesktop) return;
  const viewer = animationViewer.value;
  if (!viewer) return;

  if (isPlaying) {
    // viewer.playAnimation('just_speaking');
  } else {
    viewer.removeFullScreenImage();
      // viewer.changeImageToProduct(null, true);
    // Stop blended animation and return to neutral
    viewer.stopAnimation();
    viewer.stopBlendedAnimation();

    if (props.currentEmotion == 'demonstrating'){
      viewer.playAnimation('demonstrating.003');
    }
    else{
      viewer.playAnimation('neutral');
    }
    
  }
});

// emotion watch
watch(() => props.currentEmotion, (newEmotion) => {
  if(!props.isDesktop) return;
  const viewer = animationViewer.value;

  if (props.isPlaying) {
    // emotion while speaking
    viewer.playBlendedAnimationSimple('just_speaking', newEmotion);
    // viewer.stopBlendedAnimation();

    // viewer.playAnimation('just_speaking');
  } else {
    // play new emotion
    viewer.playAnimation(newEmotion);
  }
  props.currentEmotion = 'neutral';
}, { immediate: false });

watch(() => [props.productUrl, props.demonstratingType], ([productName, demonstratingType]) => {
  if(!props.isDesktop) return;
    const viewer = animationViewer.value;
    if (viewer && productName) {
        // console.log('Product changed to:', productName);
        // console.log('Demonstrating type:', demonstratingType);

        // Pass the demonstrating type to the method
        viewer.changeImageToProduct(
            props.productUrl,
            false,
            demonstratingType || 'tablet'
        );
        //viewer.playAnimation('demonstrating.002');
        viewer.playBlendedAnimationSimple('just_speaking', 'demonstrating');
    }
}, { immediate: false });

onMounted(async () => {
  // console.log(props.isDesktop);
  if(!props.isDesktop) return;
  await customElements.whenDefined('threejs-animation-viewer');

  // Wait for preload or load directly
  let modelUrl = originalModelUrl;

  if (window.modelPreloaded) {
    const cached = window.modelPreloaded.getBlobUrl('main-model');
    if (cached) {
      modelUrl = cached;
      // console.log('Using preloaded model');
    } else {
      // Wait for preload to complete
      await new Promise(resolve => {
        window.addEventListener('model-ready', resolve, { once: true });
      });
      modelUrl = window.modelPreloaded.getBlobUrl('main-model') || originalModelUrl;
    }
  }

  
  const viewer = animationViewer.value;
  // console.log('loading');
  await viewer.loadModel(modelUrl);
});

watch(
  () => props.isDesktop,
  (isDesktop) => {
    if (!isDesktop) return;

    (async () => {
      await customElements.whenDefined('threejs-animation-viewer');

      let modelUrl = originalModelUrl;

      if (window.modelPreloaded) {
        const cached = window.modelPreloaded.getBlobUrl('main-model');
        if (cached) {
          modelUrl = cached;
          // console.log('Using preloaded model');
        } else {
          // Wait for preload to complete
          await new Promise((resolve) => {
            window.addEventListener('model-ready', resolve, { once: true });
          });
          modelUrl =
            window.modelPreloaded.getBlobUrl('main-model') || originalModelUrl;
        }
      }

      const viewer = animationViewer.value;
      // console.log('loading');
      await viewer.loadModel(modelUrl);
    })();
  }
);



// Add these data properties
const showTestingControls = ref(false);
const currentTestEmotionIndex = ref(0);
const currentTestProductIndex = ref(0);
const currentTestBgIndex = ref(0);

// Available options
const testEmotions = [
  'neutral', 'happy', 'sad', 'idea', 'offering_help', 
  'dancing', 'laughing', 'attracting_customers', 'demonstrating', 'confused'
];

const testProducts = [
  'LED Big Backpack.png', 'LED Cap.png', 
  'LED Glasses With App.png', 'LED Lady Bag.png', 
  'LED Mask.png', 'LED Panel.png', 
  'LED Pouch.png', 'LED Sling Bag.png', 
  'LED Small Bag.png', 'No App LED Glasses.png', 
];

const testBgs = [
  'shop1.png', 'shop2.png', 'shop3.png', 'shop4.png', 'shop5.png'
];

// Computed properties
const currentTestEmotion = computed(() => testEmotions[currentTestEmotionIndex.value]);
const currentTestProduct = computed(() => testProducts[currentTestProductIndex.value]);
const currentTestBg = computed(() => testBgs[currentTestBgIndex.value]);

// Methods
function nextEmotion() {
  currentTestEmotionIndex.value = (currentTestEmotionIndex.value + 1) % testEmotions.length;
}

function prevEmotion() {
  currentTestEmotionIndex.value = (currentTestEmotionIndex.value - 1 + testEmotions.length) % testEmotions.length;
}

function nextProduct() {
  currentTestProductIndex.value = (currentTestProductIndex.value + 1) % testProducts.length;
}

function prevProduct() {
  currentTestProductIndex.value = (currentTestProductIndex.value - 1 + testProducts.length) % testProducts.length;
}


function nextBg() {
  currentTestBgIndex.value = (currentTestBgIndex.value + 1) % testBgs.length;
}

function prevBg() {
  currentTestBgIndex.value = (currentTestBgIndex.value - 1 + testBgs.length) % testBgs.length;
}

function testEmotion() {
  const viewer = animationViewer.value;
  if (viewer) {
    viewer.playBlendedAnimationSimple('just_speaking', currentTestEmotion.value);
  }
}

function testProduct() {
  const viewer = animationViewer.value;
  if (viewer) {
    // Import the product dynamically
    const productUrl = getProductUrl(currentTestProduct.value);
    viewer.changeImageToProduct(productUrl);
    viewer.playBlendedAnimationSimple('just_speaking', 'demonstrating');
  }
}
function testBg() {
  const viewer = animationViewer.value;
  if (viewer) {
    // Import the background dynamically
    const bgUrl = getBgUrl(currentTestBg.value);
    viewer.changeBackgroundImage(bgUrl);
  }
}
// Product URL helper
function getProductUrl(filename) {
  try {
    return new URL(`/src/assets/img/products/${filename}`, import.meta.url).href;
  } catch (error) {
    console.error('Error loading product:', filename, error);
    return `/assets/img/products/${filename}`;
  }
}
// Background URL helper
function getBgUrl(filename) {
  try {
    return new URL(`/src/assets/models/${filename}`, import.meta.url).href;
  } catch (error) {
    console.error('Error loading background:', filename, error);
    return `/assets/models/${filename}`;
  }
}

</script>

<style scoped>
.controls {
  background: rgba(0, 0, 0, 0.1);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

threejs-animation-viewer {
  width: 100%;
  height: 100%;
  min-height: 300px;
  display: block;
}

.stop-button-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(3px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  pointer-events: auto;
}

.video-container {
  cursor: pointer;
  position: relative;
}

.overlay-content {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.stop-btn {
  border-radius: 50px;
  padding: 12px 24px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
  border: none;
  transition: all 0.2s ease;
  background-color: #dc3545;
  color: white;
}

.stop-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(220, 53, 69, 0.4);
  background-color: #c82333;
}

.stop-btn:active {
  transform: translateY(0);
}

/* Media Controls Styles */
.media-controls {
  background: #f8f9fa;
  border-top: 1px solid #dee2e6;
}

.disconnect-btn {
  border: 2px solid #dc3545;
  color: #dc3545;
  font-weight: 600;
  padding: 12px 16px;
  border-radius: 8px;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.disconnect-btn:hover {
  background-color: #dc3545;
  color: white;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(220, 53, 69, 0.3);
}

.disconnect-btn:active {
  transform: translateY(0);
}

.disconnect-btn:focus {
  box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25);
}

/* Responsive adjustments */
@media (max-width: 767px) {
  .media-controls {
    padding: 12px 16px;
  }

  .disconnect-btn {
    padding: 10px 14px;
    font-size: 14px;
  }
}

.testing-controls {
  background: #f8f9fa;
  border-top: 1px solid #dee2e6;
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.selector-button {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  min-height: 44px;
}

.arrow-btn {
  background: #007bff;
  color: white;
  border: none;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.arrow-btn:hover {
  background: #0056b3;
  transform: scale(1.05);
}

.selector-text {
  flex: 1;
  text-align: center;
  font-weight: 500;
  color: #495057;
}

.test-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: #007bff;
  color: white;
}

.btn-primary:hover {
  background: #0056b3;
}

.btn-success {
  background: #28a745;
  color: white;
}

.btn-success:hover {
  background: #218838;
}

.testing-toggle {
  text-align: center;
  background: #f8f9fa;
  border-top: 1px solid #dee2e6;
}
</style>