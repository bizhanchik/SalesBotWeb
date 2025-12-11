import { shopifyHandleTokenExpiration, getToken, getAuthHeaders } from '@/utils/token'
import { API_BASE_URL } from '@/utils/constants' 
import { configStore } from '@/stores/configStore'

export const API_ENDPOINTS = {
  CREATE_SESSION: `${API_BASE_URL}/chat/sessions`,
  GET_SESSION: id => `${API_BASE_URL}/chat/sessions/${id}`,
  GET_CHAT_HISTORY: id => `${API_BASE_URL}/chat/sessions/${id}/history`,
  SAVE_MESSAGE: `${API_BASE_URL}/message/save`,
  UPDATE_MESSAGE_STATUS: id => `${API_BASE_URL}/analytics/messages/${id}`,
  STT: `${API_BASE_URL}/audio/stt/`,
  LLAMA: `${API_BASE_URL}/message/generate`,
  TTS: `${API_BASE_URL}/audio/tts/`,
  TTS_FILE: id => `${API_BASE_URL}/audio/files/${id}`,
  ANALYZE_FRAME: `/analysis_api/analyze_frame`,
  WELCOME_MSG: `${API_BASE_URL}/message/generate_welcome_message`
};

const BOT_EMOTIONS_PATH = "@/assets/img/video_temp/john_emotions/";

export const BOT_EMOTIONS = {
  demonstrating: 'demonstrating',
  displeased: 'displeased',
  happy: 'happy',
  idea: 'idea',
  neutral: 'neutral',
  offering_help: 'offering_help',
  recommending: 'recommending',
  sad: 'sad',
  saying_bye: 'saying_bye',
  thinking: 'thinking',
  dancing: 'dancing',
  laughing: 'laughing',
  confused: 'confused',
  answering_patiently: 'answering_patiently',
  attracting_customers: 'attracting_customers',
  listening: 'listening',
};


export const DEFAULT_EMOTION = "neutral";

// Update the status of an existing message (e.g. "Answer received / inaccurate… ")
export async function updateMessageStatus(messageId, status) {
  const res = await fetch(API_ENDPOINTS.UPDATE_MESSAGE_STATUS(messageId), {
    method: "PUT",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId },
    body: JSON.stringify({ status_answer: status })
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("Update message status failed");
  return await res.json();
}

// Fetch chat history (list of messages) for a session
export async function fetchChatHistory(sessionId) {
  const token = getToken();
  if (!token) {
    console.error("No token found. Please log in first.");
    shopifyHandleTokenExpiration();
    return null;
  }
  
  const res = await fetch(API_ENDPOINTS.GET_CHAT_HISTORY(sessionId), {
    method: "GET",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId }
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("History load failed");
  return await res.json();
}

// Generate a random string of specified length
function generateString(length) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-&";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Create a new chat session
export async function createSession(context = "You are a consultant") {
  const token = getToken();
  if (!token) {
    console.error("No token found. Please log in first.");
    shopifyHandleTokenExpiration();
    return null;
  }
  
  const req = {
    name: generateString(9),
    context: context
  };
  const res = await fetch(API_ENDPOINTS.CREATE_SESSION, {
    method: "POST",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId },
    body: JSON.stringify(req)
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("Session create failed");
  return await res.json();
}

export async function getSessionInfo(sessionId) {
  const res = await fetch(API_ENDPOINTS.GET_SESSION(sessionId), {
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId }
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("Get session failed");
  return await res.json();
}

export async function saveMessage(requestBody) {
  const res = await fetch(API_ENDPOINTS.SAVE_MESSAGE, {
    method: "POST",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId },
    body: JSON.stringify(requestBody)
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("Save message failed");
  return await res.json();
}

export async function speechToText(audioBlob) {
  const formData = new FormData();
  formData.append("audio_file", audioBlob, "recording.mp3");
  const res = await fetch(API_ENDPOINTS.STT, {
    method: "POST",
    headers: { Authorization: `Bearer ${getToken()}`, 'X-Tenant-ID': configStore.tenantId },
    body: formData
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("STT failed");
  return await res.json();
}

// Send a text prompt → LLAMA → returns { response, response_time, … }
export async function getAIResponse(prompt, sessionId, botName,userAnalysis=null) {
  const req = {
    prompt,
    max_tokens: 80,
    temperature: 0.7,
    session_id: sessionId,
    bot_name: botName,
    user_info: userAnalysis
  };
  const res = await fetch(API_ENDPOINTS.LLAMA, {
    method: "POST",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId },
    body: JSON.stringify(req)
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("LLAMA failed");
  return await res.json();
}

// Convert text → TTS → returns { id }
export async function textToSpeech(text, botName) {
  const req = {
    text: text.replaceAll("\n", ""),
    gender: botName.toLowerCase() === "yana" ? "W" : "M"
  };
  const res = await fetch(API_ENDPOINTS.TTS, {
    method: "POST",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId },
    body: JSON.stringify(req)
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("TTS failed");
  return await res.json();
}

// Given a TTS "id", fetch the binary audio file as a blob URL
export async function getTTS(id) {
  const res = await fetch(API_ENDPOINTS.TTS_FILE(id), {
    headers: { Authorization: `Bearer ${getToken()}`, 'X-Tenant-ID': configStore.tenantId }
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("Get tts file failed");
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function sendFrame(videoEl) {
  if (!videoEl || videoEl.readyState < 2) {
    throw new Error('Video element not ready for capture');
  }

  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve, 'image/jpeg', 0.8)
  );
  if (!blob) {
    throw new Error('Failed to create blob from canvas');
  }

  const formData = new FormData();
  formData.append('file', blob, 'snapshot.jpg');

  const resp = await fetch(API_ENDPOINTS.ANALYZE_FRAME, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}`, 'X-Tenant-ID': configStore.tenantId },
    body: formData
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Frame upload failed (${resp.status}): ${text}`);
  }

  return await resp.json();
}

export async function getWelcomeMessage(sessionId, botName, userAnalysis) {
  const req = {
    max_tokens: 80,
    temperature: 0.7,
    session_id: sessionId,
    bot_name: botName,
    user_info: userAnalysis
  };
  const res = await fetch(API_ENDPOINTS.WELCOME_MSG, {
    method: "POST",
    headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId },
    body: JSON.stringify(req)
  });
  if (res.status === 401 || res.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }
  if (!res.ok) throw new Error("Error generating welcome message");
  return await res.json();
}

export async function checkForWakeWord(audioBlob) {
  if (audioBlob.size === 0) {
    console.log("Empty audio blob for wake word check.");
    return { wakeWordDetected: false, transcription: '' };
  }
  // Use the speech-to-text API to check for wake word
  const formData = new FormData();
  // Use a more specific filename for wake word check if backend uses it
  formData.append('audio_file', audioBlob, `wake_word_check.mp3`);


  const response = await fetch(API_ENDPOINTS.STT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}`, 'X-Tenant-ID': configStore.tenantId },
    body: formData
  });

  if (response.status === 401 || response.status === 403) {
    shopifyHandleTokenExpiration();
    return null;
  }

  if (!response.ok) {
    throw new Error(`STT API responded with status: ${response.status}`);
  }
  return await response.json();
}

