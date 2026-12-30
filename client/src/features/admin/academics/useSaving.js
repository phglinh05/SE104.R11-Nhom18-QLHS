import { useEffect, useRef, useState } from 'react'

// Bọc `save` cho các biểu mẫu: báo đang lưu, chặn bấm lưu hai lần và chỉ trả về true khi máy chủ đã lưu xong
// và người dùng vẫn ở màn đang mở.
export function useSaving(save) {
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function submit(...args) {
    if (busy.current) return false
    busy.current = true
    setSaving(true)
    try {
      return await save(...args) && mounted.current
    } finally {
      busy.current = false
      if (mounted.current) setSaving(false)
    }
  }
  return [submit, saving]
}
