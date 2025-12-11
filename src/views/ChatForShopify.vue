<template>
  <div class="container-fluid vh-100" style="background-color: white;">
    <!-- Desktop Layout (md and up) -->
    <div class="row h-100 d-none d-md-flex" style="height: 85vh;">
      <!-- LEFT: Video Panel -->
      <div class="col-md-6 col-lg-5 d-flex flex-column h-100">
        <ShopifyVideoPanel ref="videoPanelRef" :currentEmotion="currentEmotion" :isPlaying="isPlaying"
          :isConnected="isConnected" :productUrl="productUrl" :demonstratingType="demonstratingType"
          :isDesktop="isDesktop" :isSessionReady="canSendMessage" @stop-speaking="handleStopSpeaking" @disconnect-media="handleDisconnectMedia"
          @connect-media="initAndConnectMedia" class="flex-grow-1" />
      </div>

      <!-- RIGHT: Chat -->
      <div class="col-md-6 col-lg-7 d-flex flex-column h-100">

        <ShopifyChatPanel :messages="formattedMessages" :isTyping="isBotTyping" :isRecording="isRecording" :isCountingDown="isCountingDown"
  :recordingCountdown="recordingCountdown"
  :recordingStateText="recordingStateText"
          :botName="selectedBot" :canSend="canSendMessage" @sendText="onSendText" @playAudioEvent="onPlayAudioEvent" @stopAudioEvent="handleStopSpeaking"
          @statusUpdated="onStatusUpdated" @micClick="handleRecordButton" @micStart="handleMicStart" @micStop="handleMicStop" @imageClick="handleImageClick"
          @imageUrlOpen="handleOpenImageUrl" @productSelected="handleProductSelected" @slideChanged="handleSlideChanged"
          class="h-100" />
      </div>
    </div>

    <!-- Mobile Layout (below md) -->
    <div class="mobile-layout d-md-none h-100">
      <div class="media-controls p-3">
        <button class="btn btn-outline-danger w-100 disconnect-btn" @click="handleDisconnectMedia"
          title="Disconnect Camera and Microphone">
          <i class="bi bi-camera-video-off me-2"></i>
          <i class="bi bi-mic-mute me-2"></i>
          {{ isConnected ? 'Disconnect media' : 'Connect media' }}
        </button>
      </div>
      <div class="h-85">
        <ShopifyChatPanel :messages="formattedMessages" :isTyping="isBotTyping" :isRecording="isRecording" :isCountingDown="isCountingDown"
  :recordingCountdown="recordingCountdown"
  :recordingStateText="recordingStateText"
          :botName="selectedBot" :canSend="canSendMessage" @sendText="onSendText" @playAudioEvent="onPlayAudioEvent" @stopAudioEvent="handleStopSpeaking"
          @statusUpdated="onStatusUpdated" @micClick="handleRecordButton" @micStart="handleMicStart" @micStop="handleMicStop" @imageClick="handleImageClick"
          @imageUrlOpen="handleOpenImageUrl" @productSelected="handleProductSelected" @slideChanged="handleSlideChanged"
          class="h-100" />
      </div>
    </div>

    <!-- Hidden video for camera stream -->
    <video ref="hiddenVideo" autoplay playsinline muted style="display: none"></video>
  </div>

  <div v-if="showPermissionModal" class="permission-modal">
    <div class="modal-backdrop"></div>
    <div class="modal-dialog">
      <div class="modal-content">

        <!-- Page 0: Permission Request -->
        <div v-if="currentModalPage === 0" class="modal-body">
          <div class="avatar-section">
            <div class="avatar">
              <img :src="johnPhoto" alt="John - AI Assistant">
            </div>
          </div>
          <div class="content-section">
            <h2 class="greeting">Hello, I'm John - your AI assistant</h2>
            <p class="subtitle">I need access to your microphone and camera:</p>
            <ul class="feature-list">
              <li><i class="bi bi-mic-fill"></i> Microphone for voice conversations</li>
              <li><i class="bi bi-camera-fill"></i> Camera for visual interactions</li>
            </ul>
            <div class="modal-footer">
              <button type="button" class="btn btn-orange" @click="handleAllowMedia">
                <i class="bi bi-check-circle"></i>
                Allow access
              </button>
              <button type="button" class="btn btn-gray" @click="handleDenyMedia">
                <i class="bi bi-x-circle"></i>
                Maybe later
              </button>
            </div>
          </div>
        </div>

        <!-- Page 1: Voice Interaction Guide -->
        <!-- <div v-if="currentModalPage === 1" class="modal-body">
          <div class="content-section-full">
            <h2 class="greeting"><i class="bi bi-mic-fill feature-icon"></i>Voice interaction</h2>
            <p class="subtitle">How it works:</p>
            <ul class="feature-list" style="text-align: left;">
              <li>
                <i class="bi bi-ear-fill"></i> I'm ready to hear you speak anytime
              </li>
              <li>
                <i class="bi bi-chat-dots-fill"></i> Just call me or say "Hey!", I'll detect when you start and stop
              </li>
              <li>
                <i class="bi bi-clock-fill"></i> I'll wait for you to finish before responding
              </li>
            </ul>
            <div class="modal-footer">
              <button type="button" class="btn btn-orange" @click="handleNextPage">
                <i class="bi bi-arrow-right"></i>
                Continue
              </button>
              <button type="button" class="btn btn-gray" @click="handlePreviousPage">
                <i class="bi bi-arrow-left"></i>
                Back
              </button>
            </div>
          </div>
        </div> -->


        <!-- Page 2: Mic Button Guide -->
        <div v-if="currentModalPage === 1" class="modal-body">
          <div class="content-section-full">
            <div class="screenshot-display">
              <img :src="micBtn" alt="Mic button screenshot">
            </div>
            <h2 class="greeting">Mic button</h2>
            <p class="subtitle">
              Hold the mic button to start speaking.
              Release to stop recording.
            </p>
            <div class="modal-footer">
              <button type="button" class="btn btn-orange" @click="handleNextPage">
                <i class="bi bi-arrow-right"></i>
                Continue
              </button>
              <button type="button" class="btn btn-gray" @click="handlePreviousPage">
                <i class="bi bi-arrow-left"></i>
                Back
              </button>
              <button type="button" class="btn btn-gray" @click="completeTour">
                Skip
              </button>
            </div>
          </div>
        </div>

        <!-- Page 3: Play Button Guide -->
        <div v-if="currentModalPage === 2" class="modal-body">
          <div class="content-section-full">
            <div class="screenshot-display">
              <img :src="playBtn" alt="Play button screenshot">
            </div>
            <h2 class="greeting">Replay answers</h2>
            <p class="subtitle">
              If you didn’t hear the audio or want to replay it,
              just press the play button under any answer message.
            </p>
            <div class="modal-footer">
              <button type="button" class="btn btn-orange" @click="handleNextPage">
                <i class="bi bi-arrow-right"></i>
                Continue
              </button>
              <button type="button" class="btn btn-gray" @click="handlePreviousPage">
                <i class="bi bi-arrow-left"></i>
                Back
              </button>
              <button type="button" class="btn btn-gray" @click="completeTour">
                Skip
              </button>
            </div>
          </div>
        </div>

        <!-- Page 4: Disconnect Media Guide -->
        <div v-if="currentModalPage === 3" class="modal-body">
          <div class="content-section-full">
            <div class="screenshot-display">
              <img :src="disconnectBtn" alt="Disconnect button screenshot">
            </div>
            <h2 class="greeting">Disconnect media</h2>
            <p class="subtitle">
              You can click the disconnect button to turn off mic and camera.
              I won’t be able to hear or see you, but you can still use text chat.
            </p>
            <div class="modal-footer">
              <button type="button" class="btn btn-orange" @click="completeTour">
                <i class="bi bi-check-circle"></i>
                Start
              </button>
              <button type="button" class="btn btn-gray" @click="handlePreviousPage">
                <i class="bi bi-arrow-left"></i>
                Back
              </button>
            </div>
          </div>
        </div>

        <!-- Progress indicator -->
        <div class="modal-progress">
          <div class="progress-dots">
            <span class="dot" :class="{ active: currentModalPage === 0 }"></span>
            <span class="dot" :class="{ active: currentModalPage === 1 }"></span>
            <span class="dot" :class="{ active: currentModalPage === 2 }"></span>
            <span class="dot" :class="{ active: currentModalPage === 3 }"></span>
            <!-- <span class="dot" :class="{ active: currentModalPage === 4 }"></span> -->
          </div>
        </div>

      </div>
    </div>
  </div>


</template>
<script setup>
import johnPhoto from '@/assets/img/bots/john-happy.jpg';
import micBtn from '@/assets/img/instructions/micBtn.png';
import playBtn from '@/assets/img/instructions/playBtn.png';
import disconnectBtn from '@/assets/img/instructions/disconnectBtn.png';
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
import { MicVAD } from '@ricky0123/vad-web';
import workletUrl from '@ricky0123/vad-web/dist/vad.worklet.bundle.min.js?url';
import { shopifyHandleTokenExpiration } from '@/utils/token'
// Import components
import ShopifyVideoPanel from '@/components/chat/ShopifyVideoPanel.vue';
import ShopifyChatPanel from '@/components/chat/ShopifyChatPanel.vue';
// Import services
import {
  createSession,
  getSessionInfo,
  fetchChatHistory,
  saveMessage,
  updateMessageStatus,
  speechToText,
  getAIResponse,
  textToSpeech,
  getTTS,
  sendFrame,
  getWelcomeMessage,
  BOT_EMOTIONS,
  DEFAULT_EMOTION
} from '@/services/shopifyChatApi';

const hiddenVideo = ref(null);
const cameraStream = ref(null);
const microphoneStream = ref(null);

// Existing state variables
const selectedBot = ref(localStorage.getItem('selectedBot') || '');
const token = localStorage.getItem('jwt_token')


const sessionName = ref('');
const sessionDate = ref('');
const sessionId = ref(null);
const sessionUser = ref('');

const messages = ref([]);

const localVideoStream = ref(null);
const localAudioStream = ref(null);
const isCameraOff = ref(true);
const isMicrophoneMuted = ref(true);

const isRecording = ref(false);
const isCountingDown = ref(false);
const recordingCountdown = ref(0);
const recordingStateText = ref("");
const isBotTyping = ref(false);
const canSendMessage = ref(false);
const isListeningForWakeWord = ref(false);

const currentAudioElement = ref(null);
const isPlaying = ref(false);
const audioProgress = ref(0);
const currentEmotion = ref(DEFAULT_EMOTION);
const videoPanelRef = ref(null)
const productUrl = ref("LED Cap");
const demonstratingType = ref("tablet");
const isDesktop = ref(false);

const currentAnalysisText = ref(null);

// Audio processing variables
let audioContext = null;
let audioAnalyser = null;
let audioDataArray = null;
let mediaRecorder = null;
let audioChunks = [];
let silenceDetectionInterval = null;
let micVisualizerInterval = null;

let firstMessage = false;
let myVAD = null;
let audioUnlocked = false;

const mediaAccessed = ref(false);
const isConnected = ref(false);
const showPermissionModal = ref(false);

const tourStep = ref(null)
const tourCompleted = ref(false)
const hasSeenTour = ref(false)
const showTourTooltip = ref(false)
const tourSteps = ['mic-button', 'play-button', 'image-interaction']
const currentTourIndex = ref(0)
const currentModalPage = ref(0)

// Computed properties
const formattedMessages = computed(() =>
  messages.value.map((m, idx) => ({
    uniqueKey: `${m.id || 'info'}-${idx}-${m.isUser ? 'u' : 'b'}`,
    id: m.id,
    content: m.content,
    rawContent: m.rawContent,
    isUser: m.isUser,
    isInfo: m.isInfo,
    responseTime: m.responseTime,
    audioId: m.audioId,
    messageType: m.messageType || 'text',
    mediaData: m.mediaData,
    carouselData: m.carouselData
  }))
);

const lastBotMessage = computed(() => {
  const botMessages = messages.value.filter(m => !m.isUser && !m.isInfo);
  return botMessages.length > 0 ? botMessages[botMessages.length - 1] : null;
});

// Play last message function
async function playLastMessage() {
  if (!lastBotMessage.value || !lastBotMessage.value.audioId) return;

  try {
    const audioUrl = await getTTS(lastBotMessage.value.audioId);
    playResponseAudio(audioUrl, lastBotMessage.value.rawContent || lastBotMessage.value.content);
  } catch (error) {
    console.error('Error playing last message:', error);
  }
}

// Lifecycle
onMounted(async () => {
  await shopifyHandleTokenExpiration();
  isDesktop.value = window.innerWidth > 767;

  await initializeChat();

  if (!hasSeenTour.value) {
    showPermissionModal.value = true;
  } else {
    await nextTick();
    unlockAudioForIOS();
  }

  window.addEventListener("beforeunload", cleanupMediaOnPageLeave);
  window.addEventListener("pagehide", cleanupMediaOnPageLeave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cleanupMediaOnPageLeave();
    }
  });
});

async function initializeChat() {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const sid = urlParams.get('session');

    if (sid) {
      sessionId.value = sid;
      await loadSessionInfo(sid);
      await loadChatHistory(sid);
    } else {
      const newSessionData = await createSession();
      if (!newSessionData || !newSessionData.id) {
        throw new Error("Failed to create a new session.");
      }
      sessionId.value = newSessionData.id;
      sessionName.value = newSessionData.name;
      sessionDate.value = formatDateTime(newSessionData.date_and_time);
    }

    if (!sessionId.value) {
      throw new Error("Session ID is not available.");
    }

    canSendMessage.value = true;

  } catch (error) {
    console.error("Chat init error:", error);
    Swal.fire({
      icon: 'error',
      title: 'Session Error',
      text: 'Could not start the chat session. Please refresh the page.'
    });
    canSendMessage.value = false;
  }
}

async function generateWelcomeMessage(userInfoPayload) {
  if (messages.value.length > 0) {
    console.log("Welcome message already exists. Skipping.");
    return;
  }

  isBotTyping.value = true;
  canSendMessage.value = false;

  try {
    const botNameToUse = selectedBot.value || 'John';
    const welcomeData = await getWelcomeMessage(sessionId.value, botNameToUse, userInfoPayload);

    const rawResp = welcomeData.answer || 'Hello! How can I help you today?';
    const cleanResp = rawResp.replace(/\s*\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();
    const rtSec = welcomeData.response_time_seconds;

    addMessage(cleanResp, false, false, rtSec, null, rawResp);

    const ttsData = await textToSpeech(cleanResp, botNameToUse);
    const audioUrl = await getTTS(ttsData.id);

    const saveReq = {
      prompt: welcomeData.prompt || "Initial greeting",
      answer: rawResp,
      status_answer: 'Answer received',
      response_time_seconds: rtSec,
      audio_answer_id: ttsData.id,
      session_id: sessionId.value
    };

    const saved = await saveMessage(saveReq);
    if (saved && saved.id) {
      const lastIdx = messages.value.length - 1;
      messages.value[lastIdx].id = saved.id;
      messages.value[lastIdx].audioId = ttsData.id;
    }
    
    playResponseAudio(audioUrl, rawResp);
    
  } catch (error) {
    console.error("Failed to generate and display welcome message:", error);
    addMessage("Hello! I'm here to help. What can I do for you today?", false, true);
  } finally {
    isBotTyping.value = false;
    canSendMessage.value = true;
    firstMessage = true;
  }
}

onUnmounted(() => {
  window.removeEventListener("beforeunload", cleanupMediaOnPageLeave);
  window.removeEventListener("pagehide", cleanupMediaOnPageLeave);
  cleanupMediaOnPageLeave(); 

  if (localVideoStream.value)
    localVideoStream.value.getTracks().forEach((t) => t.stop());
  if (localAudioStream.value)
    localAudioStream.value.getTracks().forEach((t) => t.stop());
  if (audioContext && audioContext.state !== 'closed') audioContext.close();
  // stopWakeWordDetection();
  clearInterval(silenceDetectionInterval);
  clearInterval(micVisualizerInterval);
  if (cameraStream.value) {
    cameraStream.value.getTracks().forEach((t) => t.stop());
  }
  if (microphoneStream.value) {
    microphoneStream.value.getTracks().forEach((t) => t.stop());
  }

  disconnectMediaDevices();
});

document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    cleanupMediaOnPageLeave();
    if (!isDesktop.value) {
      window.location.reload()
    }
  } else {
    await initAndConnectMedia();
  }
});

async function loadSessionInfo(sid) {
  try {
    const data = await getSessionInfo(sid);
    sessionId.value = data.id;
    sessionName.value = data.name;
    sessionDate.value = formatDateTime(data.date_and_time);
    sessionUser.value = data.user_id;
  } catch (err) {
    console.error('Error loading session info:', err);
    Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to load session info.' });
  }
}

async function loadChatHistory(sid) {
  try {
    const hist = await fetchChatHistory(sid);
    messages.value = hist.map((msg) => {
      const cleaned = msg.content
        .replace(/\s*\[[^\]]*\]/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      if (msg.role === 'user') {
        return {
          id: msg.id,
          content: msg.content,
          isUser: true,
          isInfo: false,
          responseTime: null,
          audioId: null
        };
      } else if (msg.role === 'assistant') {
        return {
          id: msg.id,
          content: cleaned,
          rawContent: msg.content,
          isUser: false,
          isInfo: false,
          responseTime: msg.responseTime,
          audioId: msg.audio_answer_id
        };
      } else {
        return {
          id: null,
          content: cleaned,
          isUser: false,
          isInfo: true,
          responseTime: null,
          audioId: null
        };
      }
    });
  } catch (err) {
    console.error('Error loading history:', err);
    Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to load chat history.' });
  }
}

function formatDateTime(iso) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  let hh = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const ampm = hh >= 12 ? 'pm' : 'am';
  hh = hh % 12 || 12;
  return `${dd}.${mm}.${yyyy} ${hh}:${min} ${ampm}`;
}



function addMessage(content, isUser = false, isInfo = false, responseTime = null, audioId = null, rawContent = null, messageType = 'text', mediaData = null, carouselData = {}) {
  messages.value.push({
    id: null,
    content,
    rawContent,
    isUser,
    isInfo,
    responseTime,
    audioId,
    messageType: messageType || 'text',
    mediaData,
    carouselData
  });
}

function handleImageClick(imageData) {
  Swal.fire({
    html: `
      <div class="image-viewer-container" style="width: 100%; height: 80vh; position: relative; overflow: hidden; background: #000;">
        <img 
          id="zoomable-image" 
          src="${imageData.imageUrl}" 
          alt="Product demonstration"
          style="
            width: 100%; 
            height: 100%; 
            object-fit: contain; 
            transition: transform 0.3s ease;
            cursor: zoom-in;
          "
        />
        <div class="zoom-controls" style="
          position: absolute; 
          top: 10px; 
          right: 10px; 
          z-index: 1000;
          display: flex;
          gap: 5px;
        ">
          <button id="zoom-in" class="btn btn-sm btn-light" style="opacity: 0.8;">+</button>
          <button id="zoom-out" class="btn btn-sm btn-light" style="opacity: 0.8;">-</button>
          <button id="reset-zoom" class="btn btn-sm btn-light" style="opacity: 0.8;">⌂</button>
        </div>
      </div>
    `,
    showConfirmButton: true,
    confirmButtonText: 'Open product',
    confirmButtonColor: '#d48a00',
    showCancelButton: true,
    cancelButtonText: 'Close',
    cancelButtonColor: '#999',
    width: '95%',
    padding: '0.5rem',
    background: '#000',
    didOpen: () => {
      const img = document.getElementById('zoomable-image');
      const container = img.parentElement;
      let scale = 1;
      let translateX = 0;
      let translateY = 0;
      let isDragging = false;
      let startX = 0;
      let startY = 0;

      function updateTransform() {
        img.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
        img.style.cursor = scale > 1 ? 'move' : 'zoom-in';
      }

      function resetPosition() {
        scale = 1;
        translateX = 0;
        translateY = 0;
        updateTransform();
      }

      // Zoom controls
      document.getElementById('zoom-in').onclick = () => {
        scale = Math.min(scale * 1.2, 4);
        updateTransform();
      };

      document.getElementById('zoom-out').onclick = () => {
        scale = Math.max(scale / 1.2, 0.5);
        if (scale === 1) {
          translateX = 0;
          translateY = 0;
        }
        updateTransform();
      };

      document.getElementById('reset-zoom').onclick = resetPosition;

      // Click to zoom
      img.onclick = (e) => {
        if (scale === 1) {
          scale = 2;
          // Zoom into the clicked point
          const rect = img.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          translateX = (rect.width / 2 - x) * (scale - 1);
          translateY = (rect.height / 2 - y) * (scale - 1);
        } else {
          resetPosition();
        }
        updateTransform();
      };

      // Mouse wheel zoom
      container.onwheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.max(0.5, Math.min(4, scale * delta));

        if (newScale !== scale) {
          const rect = img.getBoundingClientRect();
          const x = e.clientX - rect.left - rect.width / 2;
          const y = e.clientY - rect.top - rect.height / 2;

          translateX = translateX * (newScale / scale) - x * (newScale - scale);
          translateY = translateY * (newScale / scale) - y * (newScale - scale);
          scale = newScale;

          if (scale === 1) {
            translateX = 0;
            translateY = 0;
          }
          updateTransform();
        }
      };

      // Touch/Mouse drag
      function startDrag(clientX, clientY) {
        if (scale > 1) {
          isDragging = true;
          startX = clientX - translateX;
          startY = clientY - translateY;
          img.style.cursor = 'grabbing';
        }
      }

      function doDrag(clientX, clientY) {
        if (isDragging) {
          translateX = clientX - startX;
          translateY = clientY - startY;
          updateTransform();
        }
      }

      function endDrag() {
        isDragging = false;
        img.style.cursor = scale > 1 ? 'move' : 'zoom-in';
      }

      // Mouse events
      img.onmousedown = (e) => {
        e.preventDefault();
        startDrag(e.clientX, e.clientY);
      };

      document.onmousemove = (e) => doDrag(e.clientX, e.clientY);
      document.onmouseup = endDrag;

      // Touch events
      img.ontouchstart = (e) => {
        e.preventDefault();
        if (e.touches.length === 1) {
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      };

      img.ontouchmove = (e) => {
        e.preventDefault();
        if (e.touches.length === 1) {
          doDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      };

      img.ontouchend = (e) => {
        e.preventDefault();
        endDrag();
      };

      // Double tap to zoom on mobile
      let lastTouchEnd = 0;
      img.ontouchend = (e) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
          e.preventDefault();
          if (scale === 1) {
            scale = 2;
            updateTransform();
          } else {
            resetPosition();
          }
        }
        lastTouchEnd = now;
        endDrag();
      };
    }
  }).then((result) => {
    if (result.isConfirmed && imageData.productUrl) {
      window.open(imageData.productUrl, '_blank', 'noopener,noreferrer');
    }
  });
}

function handleOpenImageUrl(imageData) {
  if (imageData.productUrl) {
    window.open(imageData.productUrl, '_blank', 'noopener,noreferrer');
  }
}

function handleStopSpeaking() {
  if (currentAudioElement.value) {
    currentAudioElement.value.pause();
    currentAudioElement.value = null;
    isPlaying.value = false;
    currentEmotion.value = DEFAULT_EMOTION;

    // if (!isMicrophoneMuted.value) {
    //   startWakeWordDetection();
    // }
  }
}

// Text chat functions 
async function onSendText(userText) {
  if (!sessionId.value) return;
  addMessage(userText, true, false, null, null);
  isBotTyping.value = true;
  canSendMessage.value = false;

  try {
    if (!isCameraOff.value) {
      const videoEl = hiddenVideo.value;
      if (videoEl) {
        const userData = await sendFrame(videoEl)
        currentAnalysisText.value = userData.results;
      }
    }

    const aiData = await getAIResponse(userText, sessionId.value, selectedBot.value, currentAnalysisText.value);
    console.log('[AI DATA]: ', aiData);
    let rawResp = aiData.response || "I'm not sure." + " ";
    let cleanResp = rawResp.replace(/\s*\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();
    
    // Clean text for audio (without HTML links)
    let audioText = cleanResp;
    
    // Make product names clickable in the text
    if (aiData.demonstrating_product && aiData.demonstrating_product_url) {
      const products = Array.isArray(aiData.demonstrating_product) 
        ? aiData.demonstrating_product 
        : [aiData.demonstrating_product];
      const urls = Array.isArray(aiData.demonstrating_product_url)
        ? aiData.demonstrating_product_url
        : [aiData.demonstrating_product_url];

      let processedText = cleanResp;
      
      products.forEach((product, index) => {
        if (product && urls[index]) {
          // Remove all dashes and hyphens from the product name for comparison
          const productNoDashes = product.replace(/[-–—]/g, ' ');
          
          // Escape special regex characters
          const escapedProduct = productNoDashes.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          
          // Create regex that matches the product name with optional dashes/hyphens between characters
          // This will match "T-Shirt", "TShirt", "T Shirt" etc.
          const flexiblePattern = escapedProduct.split('').join('[-–—\\s]*');
          const regex = new RegExp(`\\b(${flexiblePattern})\\b`, 'gi');
          
          // Replace all occurrences of the product name with clickable link
          processedText = processedText.replace(regex, (match) => {
            return `<a href="${urls[index]}" target="_blank" rel="noopener noreferrer" style="color: #3b82f6; text-decoration: underline;">${match}</a>`;
          });
        }
      });
      
      cleanResp = processedText;
    }

    const rtSec = aiData.response_time;

    addMessage(cleanResp, false, false, rtSec, null, rawResp);
    const ttsData = await textToSpeech(audioText, selectedBot.value); // Use clean text for audio
    const audioUrl = await getTTS(ttsData.id);

    const saveReq = {
      prompt: userText,
      answer: rawResp,
      status_answer: 'Answer received',
      response_time_seconds: rtSec,
      audio_answer_id: ttsData.id,
      audio_prompt_id: null,
      session_id: sessionId.value
    };
    const saved = await saveMessage(saveReq);
    if (saved && saved.id) {
      const lastIdx = messages.value.length - 1;
      messages.value[lastIdx].id = saved.id;
      messages.value[lastIdx].audioId = ttsData.id;
    }

    // Handle demonstration media - Check if it's multiple items (carousel) or single item
    if (aiData.demonstrating_media_url) {
      const isCarouselData = Array.isArray(aiData.demonstrating_media_url) &&
        aiData.demonstrating_media_url.length > 1;

      
        // Mobile handling
        if (isCarouselData) {
          // Multiple items - use carousel
          addCarouselMessage(aiData);
        } else {
          // Single item - use existing image display
          const singleImageUrl = Array.isArray(aiData.demonstrating_media_url)
            ? aiData.demonstrating_media_url[0]
            : aiData.demonstrating_media_url;
          const singleProductUrl = Array.isArray(aiData.demonstrating_product_url)
            ? aiData.demonstrating_product_url[0]
            : aiData.demonstrating_product_url;
          const singleProduct = Array.isArray(aiData.demonstrating_product)
            ? aiData.demonstrating_product[0]
            : aiData.demonstrating_product;

          addMessage('', false, false, null, null, null, 'image', {
            imageUrl: singleImageUrl,
            productUrl: singleProductUrl,
            product: singleProduct
          });
        }

        
      if (window.innerWidth > 768) {
        // Desktop handling
        if (isCarouselData) {
          // Also display first item on model
          displayProductOnModel(aiData.demonstrating_media_url[0], aiData.demonstrating_type);
        } else {
          // Single item - use existing desktop logic
          const singleImageUrl = Array.isArray(aiData.demonstrating_media_url)
            ? aiData.demonstrating_media_url[0]
            : aiData.demonstrating_media_url;
          const singleProductUrl = Array.isArray(aiData.demonstrating_product_url)
            ? aiData.demonstrating_product_url[0]
            : aiData.demonstrating_product_url;

          displayProductOnModel(singleImageUrl, aiData.demonstrating_type);
          if (singleProductUrl) {
            window.open(singleProductUrl, '_blank', 'noopener,noreferrer');
          }
        }
      }
    }

    playResponseAudio(audioUrl, rawResp, aiData.demonstrating_media_url);
  } catch (err) {
    console.error('Error in text flow:', err);
    addMessage('Sorry, there was a problem.', false, false, null, null);
  } finally {
    isBotTyping.value = false;
    canSendMessage.value = true;

    if (!firstMessage) {
      firstMessage = true;
    }
  }
}

// Helper function to add carousel message
function addCarouselMessage(aiData) {
  try {
    // Validate carousel data structure - Fixed validation
    if (!validateCarouselData(aiData)) {
      console.warn('Invalid carousel data, falling back to single image');
      const fallbackImageUrl = Array.isArray(aiData.demonstrating_media_url)
        ? aiData.demonstrating_media_url[0]
        : aiData.demonstrating_media_url;
      const fallbackProductUrl = Array.isArray(aiData.demonstrating_product_url)
        ? aiData.demonstrating_product_url[0]
        : aiData.demonstrating_product_url;
      const fallbackProduct = Array.isArray(aiData.demonstrating_product)
        ? aiData.demonstrating_product[0]
        : aiData.demonstrating_product;

      addMessage('', false, false, null, null, null, 'image', {
        imageUrl: fallbackImageUrl,
        productUrl: fallbackProductUrl,
        product: fallbackProduct
      });
      return;
    }

    addMessage('', false, false, null, null, null, 'carousel', null,
      {
        demonstrating_media_url: aiData.demonstrating_media_url,
        demonstrating_product: aiData.demonstrating_product || aiData.demonstrating_media_url.map((_, i) => `Product ${i + 1}`),
        demonstrating_product_url: aiData.demonstrating_product_url || []
      }
    );
  } catch (error) {
    console.error('Error creating carousel message:', error);
    const fallbackImageUrl = Array.isArray(aiData.demonstrating_media_url)
      ? aiData.demonstrating_media_url[0]
      : aiData.demonstrating_media_url;
    const fallbackProductUrl = Array.isArray(aiData.demonstrating_product_url)
      ? aiData.demonstrating_product_url[0]
      : aiData.demonstrating_product_url;
    const fallbackProduct = Array.isArray(aiData.demonstrating_product)
      ? aiData.demonstrating_product[0]
      : aiData.demonstrating_product;

    addMessage('', false, false, null, null, null, 'image', {
      imageUrl: fallbackImageUrl,
      productUrl: fallbackProductUrl,
      product: fallbackProduct
    });
  }
}

// Updated validation function
function validateCarouselData(data) {
  if (!data || typeof data !== 'object') return false;

  const { demonstrating_media_url } = data;

  // Check if media_url exists and is an array with more than 1 item
  if (!Array.isArray(demonstrating_media_url) || demonstrating_media_url.length <= 1) {
    return false;
  }

  // All media URLs should be valid strings
  const hasValidUrls = demonstrating_media_url.every(url =>
    typeof url === 'string' && url.trim().length > 0
  );

  return hasValidUrls;
}

// Event handlers for carousel interactions
function handleProductSelected(data) {
  const selectedProduct = data.product;

  const mediaData = {
    imageUrl: selectedProduct.image,
    productUrl: selectedProduct.url
  };

  handleImageClick(mediaData);

  // Optional: Display on desktop model if available
  if (window.innerWidth >= 768 && selectedProduct.image) {
    displayProductOnModel(selectedProduct.image, 'tablet');
  }

  // Track analytics if available
  // if (typeof gtag !== 'undefined') {
  //   gtag('event', 'product_select', {
  //     'event_category': 'ecommerce',
  //     'event_label': selectedProduct.product,
  //     'value': selectedProduct.productUrl
  //   });
  // }

  // Save interaction to your backend if needed
  // saveChatInteraction({
  //   type: 'product_selection',
  //   product: selectedProduct.product,
  //   productUrl: selectedProduct.productUrl,
  //   sessionId: sessionId.value
  // });
}

function handleSlideChanged(data) {
  // Optional: Track user engagement
  if (typeof gtag !== 'undefined') {
    gtag('event', 'carousel_slide', {
      'event_category': 'engagement',
      'event_label': `slide_${data.slideIndex}`,
      'value': data.slideIndex
    });
  }
}

// Audio recording functions 
const mimeOptions = {};
if (typeof MediaRecorder !== 'undefined') {
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))
    mimeOptions.mimeType = 'audio/webm;codecs=opus';
  else if (MediaRecorder.isTypeSupported('audio/webm'))
    mimeOptions.mimeType = 'audio/webm';
  else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus'))
    mimeOptions.mimeType = 'audio/ogg;codecs=opus';
  else if (MediaRecorder.isTypeSupported('audio/mp4'))
    mimeOptions.mimeType = 'audio/mp4';
}

async function startFullRecording() {
  if (!localAudioStream.value || isMicrophoneMuted.value) {
    Swal.fire({ icon: 'warning', title: 'Microphone', text: 'Microphone is not connected or is muted.' });
    return;
  }
  if (isRecording.value) return;
  if (currentAudioElement.value && isPlaying.value) {
    currentAudioElement.value.pause();
    currentAudioElement.value = null;
    isPlaying.value = false;
  }

  isRecording.value = true;

  audioChunks = [];
  try {
    mediaRecorder = new MediaRecorder(localAudioStream.value, mimeOptions);
  } catch (err) {
    console.error('MediaRecorder error:', err);
    isRecording.value = false;
    return;
  }

  mediaRecorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) audioChunks.push(e.data);
  };
  mediaRecorder.onstop = async () => {
    isRecording.value = false;

    // if (!audioChunks.length) {
    //   if (!isMicrophoneMuted.value) startWakeWordDetection();
    //   return;
    // }
    const blob = new Blob(audioChunks, { type: mimeOptions.mimeType || 'audio/webm' });
    await processAudioRequest(blob);
    // if (!isMicrophoneMuted.value && (!currentAudioElement.value || !isPlaying.value)) {
    //   startWakeWordDetection();
    // }
  };

  mediaRecorder.start();
  //setupSilenceDetection();
  // if (isListeningForWakeWord.value) stopWakeWordDetection();
}

function stopFullRecording() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
}

async function processAudioRequest(audioBlob) {
  try {
    // stopWakeWordDetection();
    isBotTyping.value = true;
    canSendMessage.value = false;
    const sttData = await speechToText(audioBlob);
    console.log("[STT]: ", sttData);
    if (!sttData.processed_text) return;
    const transcription = sttData.processed_text;
    addMessage(transcription, true, false);

     if (!isCameraOff.value) {
      const videoEl = hiddenVideo.value;
      if (videoEl) {
        const userData = await sendFrame(videoEl)
        currentAnalysisText.value = userData.results;
      }
    }

    const aiData = await getAIResponse(transcription, sessionId.value, selectedBot.value, currentAnalysisText.value);
    
    if (!aiData || !aiData.response) {
        throw new Error("generation failed");
    }

    let rawResp = aiData.response || "I'm not sure.";
    let cleanResp = rawResp.replace(/\s*\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();

    // Clean text for audio (without HTML links)
    let audioText = cleanResp;

    // Make product names clickable in the text
    if (aiData.demonstrating_product && aiData.demonstrating_product_url) {
      const products = Array.isArray(aiData.demonstrating_product) 
        ? aiData.demonstrating_product 
        : [aiData.demonstrating_product];
      const urls = Array.isArray(aiData.demonstrating_product_url)
        ? aiData.demonstrating_product_url
        : [aiData.demonstrating_product_url];

      let processedText = cleanResp;
      
      products.forEach((product, index) => {
        if (product && urls[index]) {
          // Remove all dashes and hyphens from the product name for comparison
          const productNoDashes = product.replace(/[-–—]/g, ' ');
          
          // Escape special regex characters
          const escapedProduct = productNoDashes.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          
          // Create regex that matches the product name with optional dashes/hyphens between characters
          // This will match "T-Shirt", "TShirt", "T Shirt" etc.
          const flexiblePattern = escapedProduct.split('').join('[-–—\\s]*');
          const regex = new RegExp(`\\b(${flexiblePattern})\\b`, 'gi');
          
          // Replace all occurrences of the product name with clickable link
          processedText = processedText.replace(regex, (match) => {
            return `<a href="${urls[index]}" target="_blank" rel="noopener noreferrer" style="color: #3b82f6; text-decoration: underline;">${match}</a>`;
          });
        }
      });
      
      cleanResp = processedText;
    }

    const rtSec = aiData.response_time;

    addMessage(cleanResp, false, false, rtSec, null, rawResp);

    const ttsData = await textToSpeech(audioText, selectedBot.value);
    const audioUrl = await getTTS(ttsData.id);
    const saveReq = {
      prompt: transcription,
      answer: rawResp,
      status_answer: 'Answer received',
      response_time_seconds: rtSec,
      audio_answer_id: ttsData.id,
      audio_prompt_id: sttData.id,
      session_id: sessionId.value
    };
    const saved = await saveMessage(saveReq);
    if (saved && saved.id) {
      const lastIdx = messages.value.length - 1;
      messages.value[lastIdx].id = saved.id;
      messages.value[lastIdx].audioId = ttsData.id;
    }

    // Handle demonstration media - Check if it's multiple items (carousel) or single item
    if (aiData.demonstrating_media_url) {
      const isCarouselData = Array.isArray(aiData.demonstrating_media_url) &&
        aiData.demonstrating_media_url.length > 1;

        // Mobile handling
        if (isCarouselData) {
          // Multiple items - use carousel
          addCarouselMessage(aiData);
        } else {
          // Single item - use existing image display
          const singleImageUrl = Array.isArray(aiData.demonstrating_media_url)
            ? aiData.demonstrating_media_url[0]
            : aiData.demonstrating_media_url;
          const singleProductUrl = Array.isArray(aiData.demonstrating_product_url)
            ? aiData.demonstrating_product_url[0]
            : aiData.demonstrating_product_url;
          const singleProduct = Array.isArray(aiData.demonstrating_product)
            ? aiData.demonstrating_product[0]
            : aiData.demonstrating_product;

          addMessage('', false, false, null, null, null, 'image', {
            imageUrl: singleImageUrl,
            productUrl: singleProductUrl,
            product: singleProduct
          });
        }
      if (window.innerWidth > 768) {
        // Desktop handling
        if (isCarouselData) {
          // Also display first item on model
          displayProductOnModel(aiData.demonstrating_media_url[0], aiData.demonstrating_type);
        } else {
          // Single item - use existing desktop logic
          const singleImageUrl = Array.isArray(aiData.demonstrating_media_url)
            ? aiData.demonstrating_media_url[0]
            : aiData.demonstrating_media_url;
          const singleProductUrl = Array.isArray(aiData.demonstrating_product_url)
            ? aiData.demonstrating_product_url[0]
            : aiData.demonstrating_product_url;

          displayProductOnModel(singleImageUrl, aiData.demonstrating_type);
          if (singleProductUrl) {
            window.open(singleProductUrl, '_blank', 'noopener,noreferrer');
          }
        }
      }
    }
    playResponseAudio(audioUrl, rawResp, aiData.demonstrating_media_url);
  } catch (err) {
    console.error('Error processing audio:', err);
    if (err.message && err.message.includes("generation failed")) {
        // Ошибка генерации ответа
        addMessage('Sorry, I have a problem. Try again!', false, false, null, null);
    } else {
        addMessage('Sorry, I couldn’t hear you. Could you please repeat that?', false, false, null, null);
    }
  } finally {
    isBotTyping.value = false;
    canSendMessage.value = true;

    if (!firstMessage) {
      firstMessage = true;
    }
  }
}

// Playback & emotion functions 
function playResponseAudio(audioUrl, rawText, product = null) {
  // stopWakeWordDetection();
  if (currentAudioElement.value) {
    currentAudioElement.value.pause();
    currentAudioElement.value = null;
    isPlaying.value = false;
    currentEmotion.value = DEFAULT_EMOTION;
  }

  const audio = new Audio(audioUrl);
  audio.crossOrigin = 'anonymous';
  audio.preload = 'auto';
  audio.playsInline = true;
  audio.autoplay = true;


  currentAudioElement.value = audio;

  audio.onplaying = () => {
    isPlaying.value = true;
    scheduleEmotionChanges(audio, rawText, product);
  };
  audio.ontimeupdate = () => {
    if (audio.duration) {
      audioProgress.value = (audio.currentTime / audio.duration) * 100;
    }
  };
  audio.onpause = () => {
    isPlaying.value = false;
    currentEmotion.value = DEFAULT_EMOTION;
  };
  audio.onended = () => {
    isPlaying.value = false;
    currentEmotion.value = DEFAULT_EMOTION;
    // if (!isMicrophoneMuted.value) startWakeWordDetection();
  };

  audio.src = audioUrl;
  audio.play().catch((err) => console.error('Playback error:', err));
}

function extractEmotions(text) {
  const regex = /\[(.*?)\]/g;
  let match;
  const arr = [];
  while ((match = regex.exec(text)) !== null) {
    arr.push({ emotion: match[1].toLowerCase(), position: match.index });
  }
  return arr;
}

function calculateEmotionSchedule(emotions, text, duration) {
  const cleanText = text.replace(/\s*\[[^\]]*\]/g, '');
  const totalChars = cleanText.length;
  if (!emotions.length || totalChars === 0 || duration === 0) {
    return [{ emotion: DEFAULT_EMOTION, startTime: 0, endTime: duration }];
  }
  const schedule = [];
  for (let i = 0; i < emotions.length; i++) {
    const curr = emotions[i];
    const next = emotions[i + 1];
    let charIdx = 0,
      insideTag = false;
    for (let idx = 0; idx < curr.position; idx++) {
      if (text[idx] === '[') insideTag = true;
      else if (text[idx] === ']') insideTag = false;
      else if (!insideTag) charIdx++;
    }
    const startTime = (charIdx / totalChars) * duration;
    let endIdx = totalChars;
    if (next) {
      let t = 0;
      insideTag = false;
      for (let idx = 0; idx < next.position; idx++) {
        if (text[idx] === '[') insideTag = true;
        else if (text[idx] === ']') insideTag = false;
        else if (!insideTag) t++;
      }
      endIdx = t;
    }
    const endTime = (endIdx / totalChars) * duration;
    schedule.push({ emotion: curr.emotion, startTime, endTime });
  }
  if (schedule[0].startTime > 0.01) {
    schedule.unshift({
      emotion: DEFAULT_EMOTION,
      startTime: 0,
      endTime: schedule[0].startTime
    });
  }
  return schedule;
}

function scheduleEmotionChanges(audio, rawText, product = null, demonstrating_type = 'tablet') {
  currentEmotion.value = DEFAULT_EMOTION;
  const emotions = extractEmotions(rawText);

  const demonstratingEmotion = emotions.find(e => e.emotion === 'demonstrating');

  if (product) {
    // displayProductOnModel(product, demonstrating_type);
  } else {

    function onMeta() {
      const dur = audio.duration;
      if (!dur) {
        currentEmotion.value = DEFAULT_EMOTION;
        return;
      }
      const schedule = calculateEmotionSchedule(emotions, rawText, dur);
      schedule.forEach((item) => {
        if (item.startTime < item.endTime) {
          setTimeout(() => {
            currentEmotion.value = BOT_EMOTIONS[item.emotion]
              ? item.emotion
              : DEFAULT_EMOTION;

          }, item.startTime * 1000);
        }
      });
    }
    if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
      onMeta();
    } else {
      audio.addEventListener('loadedmetadata', onMeta, { once: true });
    }
  }
}

function displayProductOnModel(productFile, demonstrating_type = 'tablet') {
  isDesktop.value = window.innerWidth > 767;

  productUrl.value = productFile;
  demonstratingType.value = demonstrating_type;
}

async function handleSendFrame(generateMsg = false) {
  currentEmotion.value = 'attracting_customers';

  const videoEl = hiddenVideo.value;
  if (!videoEl) {
    console.error('No video element available yet.')
    return
  }

  if (videoEl.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await new Promise(resolve =>
      videoEl.addEventListener('loadeddata', resolve, { once: true })
    )
  }

  try {
    const data = await sendFrame(videoEl)
    currentAnalysisText.value = data.results;
    if (generateMsg) {
      try {
        const welcome_msg = await getWelcomeMessage(sessionId.value, selectedBot.value, data.results);
        console.log("[CAMERA PROMPT]: " + welcome_msg.prompt)
        const rawResp = welcome_msg.answer || 'Error';
        const cleanResp = rawResp.replace(/\s*\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim();
        const rtSec = welcome_msg.response_time_seconds;
        addMessage(cleanResp, false, false, rtSec, null, rawResp);

        const ttsData = await textToSpeech(cleanResp, selectedBot.value);
        const audioUrl = await getTTS(ttsData.id);
        playResponseAudio(audioUrl, rawResp);

        const saveReq = {
          prompt: welcome_msg.prompt,
          answer: rawResp,
          status_answer: 'Answer received',
          response_time_seconds: rtSec,
          audio_answer_id: ttsData.id,
          audio_prompt_id: null,
          session_id: sessionId.value
        };
        const saved = await saveMessage(saveReq);
        if (saved && saved.id) {
          const lastIdx = messages.value.length - 1;
          messages.value[lastIdx].id = saved.id;
          messages.value[lastIdx].audioId = ttsData.id;
        }
      } catch (err) {
        console.error('Error processing audio:', err);
        // addMessage('Sorry, something went wrong.', false, false, null, null);
      } finally {
        firstMessage = true;
        isBotTyping.value = false;
        canSendMessage.value = true;
        // startWakeWordDetection();
      }
    }
  } catch (e) {
    console.error('Error sending frame:', e)
  }
}

// Wake word detection 
async function startWakeWordDetection() {
  if (!localAudioStream.value || isMicrophoneMuted.value) return;
  if (isListeningForWakeWord.value) return;
  if (isPlaying.value) return;

  isListeningForWakeWord.value = true;

  try {
    myVAD = await MicVAD.new({
      audioContext: new AudioContext(),
      stream: localAudioStream.value,
      workletURL: workletUrl,

      onSpeechStart: () => {
        // if (isPlaying.value || Date.now() - (myVAD._lastSpeechEnd || 0) < 1000) return;

        if (currentAudioElement.value && isPlaying.value) {
          currentAudioElement.value.pause();
          currentAudioElement.value = null;
          isPlaying.value = false;
        }
        currentEmotion.value = 'listening';
        startFullRecording();
        myVAD._speechStartTime = Date.now();
      },

      onSpeechEnd: async (audio) => {
        const duration = Date.now() - (myVAD._speechStartTime || 0);

        if (duration < 200) {
          return;
        }

        currentEmotion.value = 'thinking';
        stopFullRecording();
        myVAD._lastSpeechEnd = Date.now();
      },

      positiveSpeechThreshold: 0.80, //  порог
      negativeSpeechThreshold: 0.65, //  порог остановки  
      minSpeechFrames: 2,            //  detection
      redemptionFrames: 47,
      frameSamples: 1024,
      preSpeechPadFrames: 2
    });

    myVAD.start();
  } catch (err) {
    // console.error('[VAD] Initialization error:', err);
    isListeningForWakeWord.value = false;
  }
}


function stopWakeWordDetection() {
  if (myVAD) {
    myVAD.pause();
  }
  isListeningForWakeWord.value = false;
}

async function setupVoiceAnalyzer() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }

  // Добавить noise suppression и echo cancellation
  const source = audioContext.createMediaStreamSource(localAudioStream.value);

  // Создать фильтр высоких частот для уменьшения низкочастотного шума
  const highPassFilter = audioContext.createBiquadFilter();
  highPassFilter.type = "highpass";
  highPassFilter.frequency.value = 200; // Убрать низкие частоты

  source.connect(highPassFilter);

  audioAnalyser = audioContext.createAnalyser();
  audioAnalyser.fftSize = 512; // Увеличить для лучшего анализа
  highPassFilter.connect(audioAnalyser);

  const bufferLen = audioAnalyser.frequencyBinCount;
  audioDataArray = new Uint8Array(bufferLen);
}

function setupSilenceDetection() {
  if (!audioAnalyser) return;

  let silenceCount = 0;
  let speechCount = 0;
  const SPEECH_THRESHOLD = 15;
  const MIN_SPEECH_DURATION = 5;
  const MAX_SILENCE_AFTER_SPEECH = 35;
  const NOISE_FLOOR = 10;

  let confirmedSpeaking = false;

  if (silenceDetectionInterval) clearInterval(silenceDetectionInterval);

  silenceDetectionInterval = setInterval(() => {
    if (!isRecording.value) {
      clearInterval(silenceDetectionInterval);
      return;
    }

    audioAnalyser.getByteFrequencyData(audioDataArray);
    const avg = audioDataArray.reduce((sum, v) => sum + v, 0) / audioDataArray.length;

    const isSpeechLevel = avg > SPEECH_THRESHOLD && avg > NOISE_FLOOR;

    if (isSpeechLevel) {
      speechCount++;
      silenceCount = 0;

      if (speechCount >= MIN_SPEECH_DURATION) {
        confirmedSpeaking = true;
      }
    } else {
      speechCount = 0;

      if (confirmedSpeaking) {
        silenceCount++;

        if (silenceCount >= MAX_SILENCE_AFTER_SPEECH) {
          stopFullRecording();
          clearInterval(silenceDetectionInterval);
        }
      }
    }
  }, 100);
}

function handleMicStart() {
  if (!localAudioStream.value || isMicrophoneMuted.value) {
    showPermissionModal.value = true;
    currentModalPage.value = 0;
  } else {
    if (!isRecording.value) {
      startFullRecording();
    }
  }
}

function handleMicStop() {
  if (isRecording.value) {
    stopFullRecording();
  }
}

function handleRecordButton() {
  if (!localAudioStream.value || isMicrophoneMuted.value) {
    showPermissionModal.value = true;
    currentModalPage.value = 0;
  } else {
    if (!isRecording.value) {
      startFullRecording();
    } else {
      stopFullRecording();
    }
  }

}

function onPlayAudioEvent({ audioUrl, content }) {
  playResponseAudio(audioUrl, content);
}

async function onStatusUpdated({ messageId, status }) {
  try {
    await updateMessageStatus(messageId, status);
    Swal.fire({ icon: 'success', title: 'Updated', text: 'Status updated.' });
  } catch (e) {
    console.error('Update status error:', e);
    Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to update status.' });
  }
}

// Media device functions 
async function initAndConnectMedia() {
  if (!mediaAccessed.value) return;
  try {
    if (!hiddenVideo.value) {
      console.error('Hidden video element not found');
      return;
    }

    const audioCtx = new AudioContext();
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 44100,
        channelCount: 1
      },
    });

    const source = audioCtx.createMediaStreamSource(stream);
    const bandpass = audioCtx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 1700;
    bandpass.Q.value = 0.707;

    source.connect(bandpass);

    const dest = audioCtx.createMediaStreamDestination();
    bandpass.connect(dest);

    const audioTracks = dest.stream.getAudioTracks(); // filtered audio
    const videoTracks = stream.getVideoTracks();

    if (audioTracks.length) {
      microphoneStream.value = new MediaStream(audioTracks);
      localAudioStream.value = new MediaStream(audioTracks);
      isMicrophoneMuted.value = false;
      setupVoiceAnalyzer();
      // startWakeWordDetection(); // will now use filtered audio
    }

    if (videoTracks.length) {
      cameraStream.value = new MediaStream(videoTracks);
      localVideoStream.value = new MediaStream(videoTracks);
      isCameraOff.value = false;

      await setupVideoElement();

      if (!firstMessage) {
        handleSendFrame(false);
      }
    }

    isConnected.value = true;

  } catch (err) {
    console.error("Failed to access camera/microphone:", err);
    isConnected.value = false;
    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: 'Unable to access camera/microphone.'
    });
  }
}

function unlockAudioForIOS() {
  if (audioUnlocked) return;

  const unlockAudio = async () => {
    try {
      const silentAudio = new Audio();
      silentAudio.preload = 'auto';
      silentAudio.src = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSaFye/SgzEIF2qq6OGeWQ'; // Silent WAV
      silentAudio.volume = 0.01;

      await silentAudio.play();

      await initializeAudioForIOS();

      audioUnlocked = true;

      document.removeEventListener('touchstart', unlockAudio);
      document.removeEventListener('touchend', unlockAudio);
      document.removeEventListener('click', unlockAudio);

    } catch (err) {
      console.log('Audio unlock attempt failed:', err);
    }
  };

  // event listeners for user interaction
  document.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  document.addEventListener('touchend', unlockAudio, { once: true, passive: true });
  document.addEventListener('click', unlockAudio, { once: true, passive: true });
}

async function initializeAudioForIOS() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  if (audioContext.state === 'suspended') {
    try {
      await audioContext.resume();
    } catch (err) {
      console.error('Failed to resume AudioContext:', err);
    }
  }
}

async function setupVideoElement() {
  return new Promise((resolve, reject) => {
    if (!hiddenVideo.value || !cameraStream.value) {
      reject(new Error('Video element or camera stream not available'));
      return;
    }

    const video = hiddenVideo.value;

    const onLoadedMetadata = () => {
      cleanup();
      resolve();
    };

    const onLoadedData = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        cleanup();
        resolve();
      }
    };

    const onError = (error) => {
      console.error('Video loading error:', error);
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('error', onError);
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('error', onError);

    video.srcObject = cameraStream.value;

    video.play().catch((error) => {
      console.error('Error playing video:', error);
      cleanup();
      reject(error);
    });

    setTimeout(() => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        cleanup();
        resolve();
      } else {
        cleanup();
        reject(new Error('Video failed to load within timeout'));
      }
    }, 5000);
  });
}

function startTour() {
  // if (hasSeenTour.value || tourCompleted.value) return;;

  tourStep.value = null;
  currentTourIndex.value = 0;
  tourCompleted.value = false;

  // Start with mic button tour after a short delay
  // setTimeout(() => {
  // showTourStep('mic-button');
  // }, 1000);
}

function showTourStep(stepId) {
  if (tourCompleted.value) return

  tourStep.value = stepId
  showTourTooltip.value = true
}

function nextTourStep() {
  showTourTooltip.value = false
  currentTourIndex.value++

  if (currentTourIndex.value >= tourSteps.length) {
    completeTour()
    return
  }

  // Don't automatically advance - wait for trigger conditions
  tourStep.value = 'play-button' ? currentTourIndex == 1 : 'image-interaction' ? currentTourIndex == 2 : null
}

function completeTour() {
  showPermissionModal.value = false;
  tourStep.value = null
  showTourTooltip.value = false
  tourCompleted.value = true
  localStorage.setItem('tourCompleted', 'true')
  localStorage.setItem('interactiveTourCompleted', 'true')
}

function checkTourTriggers() {
  if (tourCompleted.value || !tourStep.value) return

  // Mic button tour - show after first interaction
  if (tourStep.value === 'mic-button' && firstMessage) {
    // Already showing, wait for user action
    return
  }

  // Play button tour - trigger after first bot response with audio
  if (currentTourIndex.value === 1) {
    const lastMessage = messages.value[messages.value.length - 1]
    if (lastMessage && !lastMessage.isUser && lastMessage.audioId) {
      showTourStep('play-button')
    }
  }

  // Image tour - trigger when first image message appears
  if (currentTourIndex.value === 2) {
    const hasImageMessage = messages.value.some(msg => msg.messageType === 'image')
    if (hasImageMessage) {
      showTourStep('image-interaction')
    }
  }
}

function handlePreviousPage() {
  if (currentModalPage.value > 0) {
    currentModalPage.value--
  }
}
function handleNextPage() {
  if (currentModalPage.value < 4) {
    currentModalPage.value++
  }
}

// watch(() => messages.value.length, () => {
//   checkTourTriggers()
// }, { deep: true })

// watch(() => firstMessage, (newVal) => {
//   if (newVal && tourStep.value === 'mic-button') {
//     // User has interacted, mic tour can be dismissed automatically
//     setTimeout(() => {
//       if (tourStep.value === 'mic-button') {
//         nextTourStep()
//       }
//     }, 3000)
//   }
// })


async function handleAllowMedia() {
  handleNextPage(); 
  
  mediaAccessed.value = true;
  canSendMessage.value = true; 
  
  await initAndConnectMedia(); 
  await generateWelcomeMessage(currentAnalysisText.value || defaultUserInfo );
}

async function handleDenyMedia() {
  mediaAccessed.value = false;
  canSendMessage.value = true; 

  if (currentModalPage.value === 0) {
    showPermissionModal.value = false;
    isConnected.value = false;
    localStorage.setItem('tourCompleted', 'true');
    hasSeenTour.value = true;

    Swal.fire({
      icon: 'info',
      title: 'Limited Experience',
      text: 'You can still chat with text, but voice and camera features will be unavailable.',
      timer: 3000,
      showConfirmButton: false
    });

    const defaultUserInfo = {
      "emotion": "Neutral",
      "gender": "Unknown",
      "age_category": "Unknown",
      "clothing_color": "Unknown",
      "upper_clothing_type": "Unknown",
      "headwear": "None",
      "glasses": "None",
      "count_people": "1"
    }
    await generateWelcomeMessage(defaultUserInfo);

  } else {
    handlePreviousPage();
  }
}


function disconnectMediaDevices() {
  if (localVideoStream.value) {
    localVideoStream.value.getTracks().forEach(track => track.stop());
    localVideoStream.value = null;
  }
  if (localAudioStream.value) {
    localAudioStream.value.getTracks().forEach(track => track.stop());
    localAudioStream.value = null;
  }
  if (cameraStream.value) {
    cameraStream.value.getTracks().forEach(track => track.stop());
    cameraStream.value = null;
  }
  if (microphoneStream.value) {
    microphoneStream.value.getTracks().forEach(track => track.stop());
    microphoneStream.value = null;
  }

  isCameraOff.value = true;
  isMicrophoneMuted.value = true;
  isConnected.value = false; // Update connection status
  mediaAccessed.value = false;
}

async function handleDisconnectMedia() {
  if (isConnected.value) {
    // Disconnect media
    disconnectMediaDevices();

    if (isRecording.value) {
      stopFullRecording();
    }

    // stopWakeWordDetection();

    Swal.fire({
      icon: 'info',
      title: 'Media Disconnected',
      text: 'Camera and microphone have been disconnected.',
      timer: 2000,
      showConfirmButton: false
    });
  } else {
    // Connect media
    try {
      mediaAccessed.value = true;
      await initAndConnectMedia();
      Swal.fire({
        icon: 'success',
        title: 'Media Connected',
        text: 'Camera and microphone are now connected.',
        timer: 2000,
        showConfirmButton: false
      });
    } catch (error) {
      console.error('Error connecting media:', error);
      Swal.fire({
        icon: 'error',
        title: 'Connection Failed',
        text: 'Unable to connect camera and microphone.',
        timer: 3000,
        showConfirmButton: false
      });
    }
  }
}

// Add this function to your main component
function cleanupMediaOnPageLeave() {
  // Видео
  if (localVideoStream.value) {
    localVideoStream.value.getTracks().forEach(track => {
      if (track.readyState === 'live') track.stop();
    });
    localVideoStream.value = null;
  }

  // Аудио
  if (localAudioStream.value) {
    localAudioStream.value.getTracks().forEach(track => {
      if (track.readyState === 'live') track.stop();
    });
    localAudioStream.value = null;
  }

  // Камера
  if (cameraStream.value) {
    cameraStream.value.getTracks().forEach(track => {
      if (track.readyState === 'live') track.stop();
    });
    cameraStream.value = null;
  }

  // Микрофон
  if (microphoneStream.value) {
    microphoneStream.value.getTracks().forEach(track => {
      if (track.readyState === 'live') track.stop();
    });
    microphoneStream.value = null;
  }

  // Остановить recorder
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }

  // Закрыть AudioContext
  if (audioContext && audioContext.state !== 'closed') {
    audioContext.close();
  }

  // Обновить стейты
  isCameraOff.value = true;
  isMicrophoneMuted.value = true;
  isConnected.value = false;
}


</script>

<style scoped>
.view-container {
  position: relative;
  width: 100%;
  height: 100%;
}

.view-container>div {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

/* Mobile Layout */
.mobile-layout {
  padding-top: 0;
  position: relative;
}

.mobile-view {
  width: 100%;
  height: calc(100vh - 60px);
  /* Account for toggle header */
}

.video-view {
  background: #f8f9fa;
}

.video-container {
  flex: 1;
  min-height: 0;
}

/* Listening Indicator */
.listening-indicator {
  background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
  border-top: 1px solid #dee2e6;
  padding: 16px;
  transition: all 0.3s ease;
}

.listening-indicator.active {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
  border-top: 1px solid #2196f3;
}

.listening-indicator.recording {
  background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
  border-top: 1px solid #f44336;
}

.listening-indicator.typing {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border-top: 1px solid #ff9800;
}

.indicator-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-icon {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
}

.recording-icon {
  background: #f44336;
  color: white;
  font-size: 18px;
}

.listening-icon {
  background: #2196f3;
  color: white;
  font-size: 16px;
}

.typing-icon {
  background: #ff9800;
  color: white;
}

/* Pulse ring animation for recording */
.pulse-ring {
  position: absolute;
  border: 3px solid #f44336;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  animation: pulse-ring 2s ease-out infinite;
  opacity: 0;
}

@keyframes pulse-ring {
  0% {
    transform: scale(0.8);
    opacity: 1;
  }

  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

/* Listening waves animation */
.listening-waves {
  position: absolute;
  display: flex;
  gap: 2px;
}

.wave {
  width: 3px;
  height: 12px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 2px;
  animation: wave 1.5s ease-in-out infinite;
}

.wave:nth-child(1) {
  animation-delay: 0s;
}

.wave:nth-child(2) {
  animation-delay: 0.2s;
}

.wave:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes wave {

  0%,
  100% {
    height: 6px;
  }

  50% {
    height: 16px;
  }
}

/* Typing dots */
.typing-dots {
  display: flex;
  gap: 4px;
}

.typing-dots .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.8);
  animation: typing-bounce 1.5s infinite ease-in-out;
}

.typing-dots .dot:nth-child(1) {
  animation-delay: 0s;
}

.typing-dots .dot:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-dots .dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing-bounce {

  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }

  30% {
    transform: translateY(-8px);
    opacity: 1;
  }
}

.status-text {
  font-size: 14px;
  font-weight: 500;
  color: #495057;
}

/* Last Message Container */
.last-message-container {
  background: white;
  border-top: 1px solid #dee2e6;
  padding: 16px;
  max-height: 120px;
  overflow-y: auto;
}

.last-message {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 12px;
  border-left: 4px solid #007bff;
}

.message-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.bot-name {
  font-weight: 600;
  color: #007bff;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.play-btn {
  background: #007bff;
  border: none;
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  transition: all 0.2s ease;
}

.play-btn:hover {
  background: #0056b3;
  transform: scale(1.05);
}

.play-btn:disabled {
  background: #6c757d;
  cursor: not-allowed;
  transform: none;
}

.message-text {
  color: #495057;
  font-size: 14px;
  line-height: 1.4;
}


/* Responsive adjustments */
@media (max-width: 767px) {

  .video-view .video-container .flex-grow-1 {
    width: 100% !important;
    height: 100% !important;
  }

  .mobile-layout {
    height: calc(100vh - 60px);
  }

  .video-container {
    height: calc(100vh - 100px);
    width: 100vw;
  }

  .last-message-container {
    max-height: 100px;
  }

  .message-text {
    font-size: 13px;
  }

  .last-message-container::-webkit-scrollbar {
    display: none;
  }

  .last-message-container {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
}

/* Ensure proper height calculations */
.h-100 {
  height: 100% !important;
}

.h-85 {
  height: 85% !important;
}

.flex-grow-1 {
  flex-grow: 1 !important;
}



/* Permission Modal */
.permission-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-backdrop {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 1;
}

.modal-dialog {
  position: relative;
  max-width: 620px;
  width: 90%;
  margin: 0 auto;
  z-index: 2;
}

.modal-content {
  background: #ffffff;
  border-radius: 16px;
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.05);
  border: 1px solid #e5e5e5;
  overflow: hidden;
  position: relative;
}

.modal-content::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, #d47f00, #b86e00, #a06500);
}

.modal-body {
  padding: 32px;
  display: flex;
  align-items: stretch;
  gap: 24px;
}

.avatar-section {
  flex-shrink: 0;
}

.avatar {
  width: 200px;
  height: 100%;
  /* min-height: 90%; */
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(212, 138, 0, 0.2);
  overflow: hidden;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.content-section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.greeting {
  color: #1a1a1a;
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 8px;
  line-height: 1.3;
}

.subtitle {
  color: #666;
  font-size: 16px;
  /* margin-bottom: 24px; */
  line-height: 1.4;
}

.feature-list {
  list-style: none;
  margin: 0 0 24px 0;
  padding: 0;
  display: flex;
  flex-direction: column;

}

.feature-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #333;
  font-size: 15px;
}

.feature-list li i {
  color: #b86e00;
  font-size: 18px;
  width: 24px;
  text-align: center;
}

.modal-footer {
  padding: 0;
  display: flex;
  gap: 12px;
  justify-content: flex-start;
  margin-top: auto;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-decoration: none;
  min-width: 140px;
  width: 100%;
}

.btn-orange {
  background: linear-gradient(135deg, #d48a00, #b86e00);
  color: white;
  box-shadow: 0 4px 12px rgba(212, 145, 0, 0.3);
}

.btn-orange:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(212, 131, 0, 0.4);
}

.btn-gray {
  background: transparent;
  color: #999;
  border: 1px solid #ddd;
}

.btn-gray:hover {
  color: #666;
  border-color: #ccc;
}

.icon {
  font-size: 16px;
}

/* Icons using CSS */
.bi-mic-fill::before {
  content: "🎤";
}

.bi-camera-fill::before {
  content: "📷";
}

.bi-check-circle::before {
  content: "✓";
}

.bi-x-circle::before {
  content: "✕";
}

/* Add to existing CSS */
.overlay-message-container {
  position: absolute;
  bottom: 80px;
  left: 16px;
  right: 16px;
  z-index: 10;
  pointer-events: none;
}

.overlay-message {
  background: rgba(67, 67, 67, 0.127);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  pointer-events: auto;
  max-height: 80px;
  overflow-y: auto;
  border-left: 2px solid #007bff89;
  color: #ffffffaa;
}

/* Prevent scrolling on mobile Safari */
@media (max-width: 767px) {

  html,
  body {
    overflow: hidden;
    position: fixed;
    width: 100%;
    height: 100%;
  }
}

@media (max-width: 640px) {
  .modal-dialog {
    max-width: 95%;
  }

  .modal-body {
    flex-direction: column;
    text-align: center;
    padding: 24px;
  }

  .avatar {
    /* width: 100%; */
    height: 180px;
    font-size: 40px;
  }

  .avatar img {
    object-position: top center;
    /* This shows the top of the image */
  }

  .greeting {
    font-size: 18px;
  }

  .modal-footer {
    flex-direction: column;
    padding: 0;
  }

  .btn {
    width: 100%;
    min-width: auto;
  }
}

.content-section-full {
  flex: 1;
  display: flex;
  flex-direction: column;
  text-align: center;
}

.modal-progress {
  padding: 16px;
  display: flex;
  justify-content: center;
  background: #f8f9fa;
}

.progress-dots {
  display: flex;
  gap: 8px;
}

.progress-dots .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #dee2e6;
  transition: background-color 0.3s ease;
}

.progress-dots .dot.active {
  background: #d48a00;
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

.screenshot-display {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 1rem 0;
}

.screenshot-display img {
  max-width: 80%;
  max-height: 200px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  object-fit: contain;
}
</style>