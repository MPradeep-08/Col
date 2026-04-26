import axios from 'axios'

const api = axios.create({
  // Use relative path to trigger Vite proxy and avoid CORS
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
  withCredentials: true,
})

// Auto-inject Token if present (Legacy support, but use HttpOnly where possible)
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Strip trailing slashes to prevent 307 redirects
  if (config.url && config.url.endsWith('/') && config.url.length > 1) {
    config.url = config.url.slice(0, -1);
  }
  
  return config
})

api.interceptors.response.use(
  (response) => {
    // Standard backend wrapper: {success: true, data: ..., message: ...}
    if (response.data && response.data.success === true && response.data.data !== undefined) {
      return response.data.data;
    }
    // Handle cases where data is returned directly (e.g. login, list_users)
    return response.data;
  },
  async error => {
    if (!error.response) {
      return Promise.reject('System is offline. Please check connection.')
    }
    
    // Auth Refresh logic
    const originalRequest = error.config;
    // Prevent infinite loop if refresh itself fails OR if this is already a retry
    if (error.response.status === 401 && !originalRequest._retry && !originalRequest.url.includes('/auth/refresh') && !originalRequest.url.includes('/auth/login')) {
      originalRequest._retry = true;
      try {
        await api.post('/auth/refresh');
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('user')
        localStorage.removeItem('token')
        if (window.location.pathname !== '/login') {
          window.location.href = '/login?expired=true'
        }
        return Promise.reject('Session expired. Re-authentication required.')
      }
    }

    const message = error.response.data?.message || error.response.data?.detail || 'Unexpected response from server';
    return Promise.reject(message);
  }
)

export default api
