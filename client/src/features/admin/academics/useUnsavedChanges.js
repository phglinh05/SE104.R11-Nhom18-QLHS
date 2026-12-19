import { useEffect, useRef } from 'react'
import { App } from 'antd'
import { useBlocker } from 'react-router-dom'

export function useUnsavedChanges(dirty, message) {
  const { modal } = App.useApp()
  const bypass = useRef(false)
  const blocker = useBlocker(() => dirty && !bypass.current)

  function afterSave(action) {
    bypass.current = true
    try {
      action()
    } finally {
      bypass.current = false
    }
  }

  const { state, proceed, reset } = blocker
  useEffect(() => {
    if (state !== 'blocked') return
    const dialog = modal.confirm({
      title: 'Thay đổi chưa lưu', content: message,
      okText: 'Rời trang', cancelText: 'Ở lại', focusable: { autoFocusButton: 'cancel' },
      onOk: proceed, onCancel: reset, keyboard: true,
    })
    return () => dialog.destroy()
  }, [message, modal, proceed, reset, state])

  function confirmLeave(action) {
    if (!dirty) return action()
    modal.confirm({
      title: 'Thay đổi chưa lưu', content: message,
      okText: 'Bỏ thay đổi', cancelText: 'Ở lại', focusable: { autoFocusButton: 'cancel' },
      onOk: action, keyboard: true,
    })
  }

  useEffect(() => {
    if (!dirty) return
    function beforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
    }
  }, [dirty])

  return { confirmLeave, afterSave }
}
