import { useEffect } from 'react'

export function useUnsavedChanges(dirty, message) {
  useEffect(() => {
    if (!dirty) return
    function beforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    function confirmLink(event) {
      if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const link = event.target.closest?.('a[href]')
      if (!link || link.origin !== window.location.origin || link.target === '_blank' || link.hasAttribute('download')) return
      if (!window.confirm(message)) event.preventDefault()
    }
    window.addEventListener('beforeunload', beforeUnload)
    window.addEventListener('workspace-identity-change', confirmIdentity)
    document.addEventListener('click', confirmLink, true)
    function confirmIdentity(event) {
      if (!window.confirm(message)) event.preventDefault()
    }
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      window.removeEventListener('workspace-identity-change', confirmIdentity)
      document.removeEventListener('click', confirmLink, true)
    }
  }, [dirty, message])

  return () => !dirty || window.confirm(message)
}
