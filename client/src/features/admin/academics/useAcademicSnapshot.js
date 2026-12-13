import { useEffect, useState } from 'react'
import { readAcademicData, storageKey } from './academicData.js'

const snapshotChanged = 'ts-sis-academic-snapshot-changed'

export function writeAcademicSnapshot(data) {
  window.localStorage.setItem(storageKey, JSON.stringify(data))
  window.dispatchEvent(new Event(snapshotChanged))
}

export function useAcademicSnapshot() {
  const [snapshot, setSnapshot] = useState(readAcademicData)
  useEffect(() => {
    function sync(event) {
      if (event.key === storageKey || event.key === null) setSnapshot(readAcademicData())
    }
    const refresh = () => setSnapshot(readAcademicData())
    window.addEventListener('storage', sync)
    window.addEventListener(snapshotChanged, refresh)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(snapshotChanged, refresh)
    }
  }, [])
  return [snapshot, setSnapshot]
}
