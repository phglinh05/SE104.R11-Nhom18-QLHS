import { useCallback, useEffect, useRef, useState } from 'react'
import { apiMessage } from '../../../api/http.js'
import { fetchSnapshot, pushChanges, toAcademicData } from './serverAcademicData.js'

// Năm học đang xem được giữ khi chuyển giữa các màn Admin; để trống thì máy chủ lấy năm học hiện tại.
let selectedYear = null

async function loadSnapshot() {
  try {
    return await fetchSnapshot(selectedYear)
  } catch (error) {
    if (selectedYear === null || error.response?.status !== 404) throw error
    selectedYear = null
    return fetchSnapshot(null)
  }
}

// Dữ liệu Admin lấy từ MySQL qua API. `save(update)` giữ cùng chữ ký với bản localStorage:
// kiểm tra trên giao diện, gửi thay đổi lên máy chủ, tải lại dữ liệu thật rồi mới trả về Promise<true>.
// Kiểm tra không đạt hoặc máy chủ từ chối thì trả về false và màn hình giữ nguyên nội dung đang nhập.
export function useServerAcademicData(enabled) {
  const [state, setState] = useState({ status: 'loading' })
  const server = useRef(null)
  const queue = useRef(Promise.resolve())

  const apply = useCallback(promise => promise.then(dto => {
    server.current = dto
    setState({ status: 'ready', dto, data: toAcademicData(dto) })
  }, error => {
    setState(current => ({ ...current, status: current.data ? 'ready' : 'error', error: apiMessage(error) }))
  }), [])
  const load = useCallback(() => apply(loadSnapshot()), [apply])

  useEffect(() => {
    if (enabled) void apply(loadSnapshot())
  }, [enabled, apply])

  // Đợi các thay đổi đang gửi xong rồi mới đổi năm học.
  function setYear(yearId) {
    queue.current = queue.current.then(() => {
      selectedYear = yearId
      return load()
    })
  }

  async function save(update, onError, onServerError) {
    if (!server.current || !state.data) return false
    try {
      update(state.data)
    } catch (problem) {
      if (onError) onError(problem.message)
      else onServerError?.(problem.message)
      return false
    }
    const sending = queue.current.then(async () => {
      let saved = true
      try {
        // Áp dụng lại thay đổi trên dữ liệu mới nhất của máy chủ để tính đúng phần chênh lệch.
        const dto = server.current
        const base = toAcademicData(dto)
        await pushChanges(base, update(base), dto)
      } catch (error) {
        saved = false
        onServerError?.(apiMessage(error))
      }
      await load()
      return saved
    })
    queue.current = sending
    return sending
  }

  return { ...state, reload: load, setYear, save }
}
