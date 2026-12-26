import { useEffect, useState } from 'react'
import { http, logout } from './http.js'

// Phiên đăng nhập thật (token JWT). http.js tự xóa token khi máy chủ trả 401,
// ở đây ghi nhận trường hợp đó để trang chủ báo "phiên đã hết hạn".
let expired = false

http.interceptors.response.use(response => response, error => {
  const url = error.config?.url ?? ''
  if (error.response?.status === 401 && error.config?.headers?.Authorization && !url.startsWith('/auth/log')) expired = true
  return Promise.reject(error)
})

export const sessionExpired = () => expired

export function takeSessionExpired() {
  const value = expired
  expired = false
  return value
}

export async function signOut() {
  expired = false
  await logout()
}

// Thông tin tài khoản đang đăng nhập, đọc lại từ /auth/me mỗi khi token đổi.
export function useServerUser(token) {
  const [state, setState] = useState({ token: '', status: 'idle', user: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return
    let active = true
    http.get('/auth/me').then(
      ({ data }) => active && setState({ token, status: 'ready', user: data.user }),
      () => active && setState({ token, status: 'error', user: null }),
    )
    return () => { active = false }
  }, [token, attempt])

  const retry = () => setAttempt(value => value + 1)
  if (!token) return { status: 'idle', user: null, retry }
  if (state.token !== token) return { status: 'loading', user: null, retry }
  return { ...state, retry }
}
