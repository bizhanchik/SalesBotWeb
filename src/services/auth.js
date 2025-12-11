import axios from 'axios'
import { getAuthHeaders } from '@/utils/token' 
import { API_BASE_URL } from '@/utils/constants' 
import { configStore } from '@/stores/configStore' 

async function saveLocalData(data) {
  localStorage.setItem('jwt_token', data.access_token)

  try {
    const response = await axios.post(`${API_BASE_URL}/auto-login`, {
      shop_domain: configStore.tenantId
    }, {
      headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId }
    })

    localStorage.setItem('user_id', response.data.id)
    localStorage.setItem('username', response.data.username)
    localStorage.setItem('user_role', response.data.role)
    return true
  } catch (error) {
    const detail = error?.response?.data?.detail || ''
    console.log(error.message, detail ? `(${detail})` : '')
    throw new Error('Error getting user data')
  }
}

export async function autologinUser() {
  try {
    const response = await axios.post(`${API_BASE_URL}/auto-login`, {
      shop_domain: configStore.tenantId
    }, {
      headers: { ...getAuthHeaders(), 'X-Tenant-ID': configStore.tenantId }
    })
    // Save token and fetch user data
    const success = await saveLocalData(response.data)
    return success
  } catch (jsonError) {
    // Propagate a friendly error message to callers
    throw new Error('Login failed. Please try again.')
  }
}

