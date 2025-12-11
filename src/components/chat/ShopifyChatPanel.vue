<template>
  <div class="card card-round h-100 d-flex flex-column">
    <!-- Body -->
    <div class="card-body p-0 d-flex flex-column flex-grow-1" style="flex: 1 1 auto; overflow: hidden;">
      <!-- Scrollable messages -->
      <div class="chat-messages flex-grow-1 overflow-auto p-2 pt-0" ref="messagesContainer" style="overflow-y: auto;">
        <ChatMessage v-for="msg in messages" :key="msg.uniqueKey" v-bind="msg"
          @isAudioPlayingg="isAudioPlaying" @playAudioEvent="onPlayAudioEvent" @stopAudio="onStopAudio" @audioEnded="onAudioEnded"
          @statusUpdated="onStatusUpdated" @imageClick="onImageClick" @imageUrlOpen="onOpenImageUrl"
          @productSelected="onProductSelected" @slideChanged="onSlideChanged" />
      </div>

      <!-- Typing indicator -->
      <div id="typing-indicator" class="typing-indicator d-flex align-items-center ps-2"
        :class="{ 'd-none': !isTyping }">
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
        <small class="text-muted ms-2">{{ botName }} is typing...</small>
      </div>

      <!-- Voice Recording Indicator -->
      <div class="voice-status-indicator d-flex align-items-center justify-content-center p-3"
        :class="{ 'd-none': !isRecording && !isListeningForWakeWord }">

        <!-- Listening state -->
        <!-- <div v-if="isListeningForWakeWord && !isRecording" class="listening-state">
          <div class="voice-bubbles d-flex align-items-center">
            <div class="listening-wave" v-for="n in 3" :key="n"></div>
          </div>
          <small class="text-muted ms-3">{{ recordingStateText }}</small>
        </div> -->

        <!-- Recording without countdown -->
        <!-- <div v-else-if="isRecording && !isCountingDown" class="recording-state">
          <div class="voice-bubbles d-flex align-items-center">
            <div class="voice-bubble" v-for="n in 5" :key="n"></div>
          </div>
          <small class="text-muted ms-3">{{ recordingStateText }}</small>
        </div> -->

        <!-- Countdown state -->
        <div v-if="isRecording && isCountingDown" class="countdown-state">
          <div class="countdown-circle">{{ recordingCountdown }}</div>
          <small class="text-muted ms-3">{{ recordingStateText }}</small>
        </div>
      </div>

      <!-- Input row -->
      <div class="chat-input-area border-top p-2">
        <div class="d-flex align-items-center mb-2">
          <input type="text" class="form-control border-0 me-2" :disabled="!canSend || isRecording"
            placeholder="Type your message..." v-model="newMessage" @keyup.enter="submitText" />
          <button class="btn btn-link p-2" :disabled="!canSend || isRecording" @click="submitText">
            <i class="bi bi-send-fill fs-5" style="color: black;"></i>
          </button>
        </div>
        
        <!-- Recording Timer -->
        <div v-if="isRecording" class="recording-timer text-center mb-2">
          <span class="timer-text">{{ formatTime(recordingSeconds) }}</span>
        </div>
        <div class="mic-button-wrapper position-relative">
          <div class="arrow-pointer" :class="{'d-none': isRecording}">
            <div class="arrow-animation">
              <i class="bi bi-arrow-down fs-1"></i>
            </div>
          </div>
          <!-- Voice Recording Button -->
          <button 
            v-if="!isFloatingMic"
            class="btn w-100 mic-button" 
            :class="{ 
              'recording': isRecording,
              'btn-orange': !isRecording,
              'btn-recording': isRecording
            }"
            :disabled="!canSend" 
            @mousedown="onMicMouseDown"
            @mouseup="onMicMouseUp"
            @mouseleave="onMicMouseUp"
            @touchstart="onMicTouchStart"
            @touchmove="onMicTouchMove"
            @touchend="onMicTouchEnd"
            @touchcancel="onMicTouchEnd">
            <i class="bi bi-mic-fill me-2" :style="{ color: isRecording ? '#fff' : '#fff' }"></i>
            <span>{{ isRecording ? 'Recording... Release to stop' : 'Hold to speak' }}</span>
          </button>
          <div
            v-else
            class="floating-mic"
            :style="{ top: micPosition.y + 'px', left: micPosition.x + 'px' }"
          >
            <i class="bi bi-mic-fill"></i>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import ChatMessage from './ChatMessage.vue'

const props = defineProps({
  messages: Array,
  isTyping: Boolean,
  botName: String,
  canSend: Boolean,
  isRecording: {
    type: Boolean,
    default: false
  },
  isListeningForWakeWord: {
    type: Boolean,
    default: false
  },
  isCountingDown: {
    type: Boolean,
    default: false
  },
  recordingCountdown: {
    type: Number,
    default: 0
  },
  recordingStateText: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'sendText',
  'playAudioEvent',
  'statusUpdated',
  'micClick',
  'micStart',
  'micStop',
  'imageClick',
  'imageUrlOpen',
  'productSelected',
  'slideChanged'
])

const newMessage = ref('')
const messagesContainer = ref(null)
const isAudioPlaying = ref(false)
const recordingSeconds = ref(0)
const recordingInterval = ref(null)
const isHolding = ref(false)

const isFloatingMic = ref(false)
const micPosition = ref({ x: 0, y: 0 })

watch(
  () => props.messages,
  () => {
    setTimeout(() => {
      if (messagesContainer.value) {
        messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
      }
    }, 50)
  },
  { deep: true }
)

// Watch for recording state changes to manage timer
watch(
  () => props.isRecording,
  (newVal) => {
    if (newVal) {
      startTimer()
    } else {
      stopTimer()
    }
  }
)

function startTimer() {
  recordingSeconds.value = 0
  recordingInterval.value = setInterval(() => {
    recordingSeconds.value++
  }, 1000)
}

function stopTimer() {
  if (recordingInterval.value) {
    clearInterval(recordingInterval.value)
    recordingInterval.value = null
  }
  recordingSeconds.value = 0
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function submitText() {
  const text = newMessage.value.trim()
  if (!text || props.isRecording) return
  emit('sendText', text)
  newMessage.value = ''
}

// Mouse events for desktop
function onMicMouseDown(event) {
  if (!props.canSend) return
  event.preventDefault()
  isHolding.value = true
  // isFloatingMic.value = true
  // micPosition.value = { x: event.clientX, y: event.clientY }
  startRecording()
}

// function onMicMouseMove(event) {
//   if (isFloatingMic.value) {
//     micPosition.value = { x: event.clientX, y: event.clientY }
//   }
// }

function onMicMouseUp(event) {
  if (!isHolding.value) return
  event.preventDefault()
  isHolding.value = false
  // isFloatingMic.value = false
  stopRecording()
}

// Touch events for mobile
function onMicTouchStart(event) {
  if (!props.canSend) return
  event.preventDefault()

  if (event.touches?.[0]) {
  isHolding.value = true
    isFloatingMic.value = true
    micPosition.value = { x: event.touches[0].clientX, y: event.touches[0].clientY }
    startRecording()
  }
}

function onMicTouchMove(event) {
  if (isFloatingMic.value && event.touches?.[0]) {
    micPosition.value = { x: event.touches[0].clientX, y: event.touches[0].clientY }
  }
}

function onMicTouchEnd(event) {
  if (!isHolding.value) return
  event.preventDefault()
  isHolding.value = false
  isFloatingMic.value = false
  stopRecording()
}

function startRecording() {
  if (!props.isRecording) {
    emit('micStart')
  }
}

function stopRecording() {
  if (props.isRecording) {
    emit('micStop')
  }
}

function onPlayAudioEvent(payload) {
  isAudioPlaying.value = true
  emit('playAudioEvent', payload)
}

function onStopAudio() {
  isAudioPlaying.value = false
  emit('stopAudioEvent')
}

function onAudioEnded() {
  isAudioPlaying.value = false
}

function onStatusUpdated(payload) {
  emit('statusUpdated', payload)
}

function onMicClick() {
  // Keep this for backward compatibility if needed
  emit('micClick')
}

function onImageClick(imageData) {
  emit('imageClick', imageData)
}

function onOpenImageUrl(imageData) {
  emit('imageUrlOpen', imageData)
}

function onProductSelected(data) {
  emit('productSelected', data)
}

function onSlideChanged(data) {
  emit('slideChanged', data)
}

// Handle global mouse/touch events to ensure recording stops even if user moves cursor outside button
function handleGlobalMouseUp() {
  if (isHolding.value) {
    isHolding.value = false
    stopRecording()
  }
}

function handleGlobalTouchEnd() {
  if (isHolding.value) {
    isHolding.value = false
    stopRecording()
  }
}

onMounted(() => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
  
  // Add global event listeners
  document.addEventListener('mouseup', handleGlobalMouseUp)
  document.addEventListener('touchend', handleGlobalTouchEnd)
})

onUnmounted(() => {
  // Clean up timer and event listeners
  stopTimer()
  document.removeEventListener('mouseup', handleGlobalMouseUp)
  document.removeEventListener('touchend', handleGlobalTouchEnd)
})
</script>

<style scoped>
.voice-recording-indicator {
  background-color: #f8f9fa;
  border-top: 1px solid #dee2e6;
  min-height: 60px;
}

.voice-bubbles {
  height: 30px;
}

.voice-bubble {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  margin: 0 5px;
  background-color: #007bff;
  animation: voice-pulse 1.2s ease-in-out infinite;
}

.voice-bubble:nth-child(1) {
  animation-delay: 0s;
}

.voice-bubble:nth-child(2) {
  animation-delay: 0.1s;
}

.voice-bubble:nth-child(3) {
  animation-delay: 0.2s;
}

.voice-bubble:nth-child(4) {
  animation-delay: 0.3s;
}

.voice-bubble:nth-child(5) {
  animation-delay: 0.4s;
}

.listening-wave {
  width: 4px;
  height: 20px;
  border-radius: 2px;
  margin: 0 3px;
  background-color: #28a745;
  animation: listening-wave 1.5s ease-in-out infinite;
}

.listening-wave:nth-child(1) {
  animation-delay: 0s;
}

.listening-wave:nth-child(2) {
  animation-delay: 0.2s;
}

.listening-wave:nth-child(3) {
  animation-delay: 0.4s;
}

.countdown-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #dc3545;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.2rem;
  animation: countdown-pulse 1s ease-in-out infinite;
}

/* Orange button styles */
.btn-orange {
  background-color: #ff8c00;
  border-color: #ff8c00;
  color: white;
  font-weight: 500;
  transition: all 0.3s ease;
}

.btn-orange:hover {
  background-color: #ff7700;
  border-color: #ff7700;
  color: white;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(255, 140, 0, 0.3);
}

.btn-orange:active {
  background-color: #e67900;
  border-color: #e67900;
  transform: translateY(0);
}

/* Recording button styles */
.btn-recording {
  background-color: #dc3545;
  border-color: #dc3545;
  color: white;
  font-weight: 500;
}

.mic-button {
  padding: 12px 20px;
  border-radius: 25px;
  font-size: 16px;
  font-weight: 500;
  transition: all 0.3s ease;
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}

.mic-button.recording {
  animation: recording-pulse 2s ease-in-out infinite;
}

/* Recording timer */
.recording-timer {
  margin-bottom: 8px;
}

.timer-text {
  font-size: 18px;
  font-weight: 600;
  color: #dc3545;
  background: rgba(220, 53, 69, 0.1);
  padding: 4px 12px;
  border-radius: 15px;
  display: inline-block;
  min-width: 60px;
}

@keyframes voice-pulse {

  0%,
  80%,
  100% {
    transform: scale(1);
    opacity: 0.5;
  }

  40% {
    transform: scale(1.5);
    opacity: 1;
  }
}

@keyframes listening-wave {

  0%,
  100% {
    height: 8px;
    opacity: 0.4;
  }

  50% {
    height: 20px;
    opacity: 1;
  }
}

@keyframes countdown-pulse {

  0%,
  100% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.1);
  }
}

@keyframes recording-pulse {

  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.4);
  }

  50% {
    box-shadow: 0 0 0 10px rgba(220, 53, 69, 0);
  }
}

.mobile-controls {
  background: white;
  border-top: 1px solid #dee2e6;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.typing-indicator {
  padding: 10px 0;
}

.typing-indicator .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #999;
  margin: 0 2px;
  animation: typing-dots 1.5s infinite ease-in-out;
}

.typing-indicator .dot:nth-child(1) {
  animation-delay: 0s;
}

.typing-indicator .dot:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator .dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing-dots {

  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }

  30% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

@media (max-width: 768px) {
  .card {
    height: calc(var(--vh, 1vh) * 100);
  }
  
  .mic-button {
    padding: 14px 20px;
    font-size: 16px;
  }
  
  .timer-text {
    font-size: 20px;
  }
}

/* Prevent text selection and context menu on button */
.mic-button {
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  -khtml-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
}

.floating-mic {
  position: fixed;
  width: 70px;
  height: 70px;
  border-radius: 50%;
  background: #dc3545;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 6px 15px rgba(0,0,0,0.3);
  transform: translate(-50%, -50%); /* центр под пальцем */
  z-index: 9999;
  animation: recording-pulse 1.5s infinite ease-in-out;
}

/* Arrow pointer container */
.arrow-pointer {
  position: absolute;
  top: -60px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  z-index: 10;
  pointer-events: none; /* Allows clicking through the arrow */
}

/* Arrow icon animation wrapper */
.arrow-animation {
  animation: bounce-arrow 2s ease-in-out infinite;
  color: #ff8c00;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Arrow text label */
.arrow-text {
  color: #ff8c00;
  font-weight: 500;
  font-size: 14px;
  white-space: nowrap;
  text-align: center;
}

/* Bouncing animation */
@keyframes bounce-arrow {
  0%, 20%, 50%, 80%, 100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-10px);
  }
  60% {
    transform: translateY(-5px);
  }
}

/* Alternative: Pulsing glow effect (optional) */
.arrow-animation.glow {
  animation: bounce-arrow 2s ease-in-out infinite, glow-pulse 2s ease-in-out infinite;
}

@keyframes glow-pulse {
  0%, 100% {
    filter: drop-shadow(0 0 2px rgba(255, 140, 0, 0.5));
  }
  50% {
    filter: drop-shadow(0 0 8px rgba(255, 140, 0, 0.8));
  }
}

/* Mobile responsive adjustments */
@media (max-width: 768px) {
  .arrow-pointer {
    top: -55px;
  }
  
  .arrow-text {
    font-size: 13px;
  }
}

/* Hide utility class */
.d-none {
  display: none !important;
}
</style>