import { useCallback, useEffect, useRef, useState } from 'react'
import { apiMessage } from '../../../api/http.js'
import { fetchSnapshot, pushChanges, toAcademicData } from './serverAcademicData.js'

// Dữ liệu Admin lấy từ MySQL qua API. `save(update)` giữ cùng chữ ký với bản localStorage:
// kiểm tra trên giao diện, hiển thị ngay, gửi thay đổi lên máy chủ rồi tải lại dữ liệu thật.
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
  const load = useCallback(() => apply(fetchSnapshot()), [apply])

  useEffect(() => {
    if (enabled) void apply(fetchSnapshot())
  }, [enabled, apply])

  function save(update, onError, onServerError) {
    if (!server.current || !state.data) return false
    let next
    try {
      next = update(state.data)
    } catch (problem) {
      if (onError) onError(problem.message)
      else onServerError?.(problem.message)
      return false
    }
    setState(current => ({ ...current, data: next }))
    queue.current = queue.current.then(async () => {
      try {
        // Áp dụng lại thay đổi trên dữ liệu mới nhất của máy chủ để tính đúng phần chênh lệch.
        const dto = server.current
        const base = toAcademicData(dto)
        await pushChanges(base, update(base), dto)
      } catch (error) {
        onServerError?.(apiMessage(error))
      }
      await load()
    })
    return true
  }

  return { ...state, reload: load, save }
}
