import axios from 'axios'

export const http = axios.create({
  baseURL: '/api',
  timeout: 120000
})

http.interceptors.response.use(
  (resp) => {
    // 后端统一格式：{ code, data, msg }
    const payload = resp?.data
    if (payload && typeof payload === 'object' && 'code' in payload) {
      if (payload.code === 0) return payload.data
      return Promise.reject(new Error(payload.msg || 'API error'))
    }
    return payload
  },
  (err) => Promise.reject(err)
)
