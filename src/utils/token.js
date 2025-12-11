import router from '@/router'
import { useToast } from 'vue-toastification'
import { autologinUser } from '@/services/auth'

export function getAuthHeaders() {
  return {
    Authorization: `Bearer ${getToken()}`,
    "Content-Type": "application/json"
  };
}

export function getToken() {
  return localStorage.getItem('jwt_token')
}

export async function shopifyHandleTokenExpiration() {
  try {
    await autologinUser();
    return true
  } catch (err) {
    const toast = useToast()
    const msg = err?.message || 'Auto-login failed'
    toast.error(msg)

    // Clear any existing auth state to avoid repeated failing requests
    localStorage.removeItem('jwt_token')
    localStorage.removeItem('user_id')
    localStorage.removeItem('username')
    localStorage.removeItem('user_role')

    // Reload the page so the app can show a proper UI or re-initiate auth
    try { window.location.reload() } catch (e) {}
    return false
  }
}


