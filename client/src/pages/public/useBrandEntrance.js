import { useCallback, useLayoutEffect, useRef } from 'react'

const playedInDocument = Symbol.for('ts-sis.brand-entrance.played')
const duration = 2650

export function useBrandEntrance() {
  const landing = useRef(null)
  const identity = useRef(null)
  const logo = useRef(null)
  const playback = useRef(null)
  const finish = useCallback(() => playback.current?.(), [])

  useLayoutEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (document[playedInDocument]) return

    function start() {
      if (document.visibilityState === 'hidden' || document[playedInDocument]) return
      document.removeEventListener('visibilitychange', start)
      // StrictMode runs setup, cleanup and setup again before this microtask.
      queueMicrotask(() => { document[playedInDocument] = true })
      if (motion.matches) return

      const root = landing.current
      const destination = identity.current.getBoundingClientRect()
      const emblem = logo.current.getBoundingClientRect()
      const name = identity.current.lastElementChild.getBoundingClientRect()
      const lockupWidth = name.right - emblem.left
      if (!lockupWidth || !emblem.height) return
      const viewportWidth = document.documentElement.clientWidth
      const scale = Math.min(2.8, Math.max(1, (viewportWidth - 80) / lockupWidth), 160 / emblem.height)
      const centerX = viewportWidth / 2 - destination.left
      const centerY = window.innerHeight / 2 - destination.top
      root.style.setProperty('--intro-scale', scale)
      root.style.setProperty('--intro-start-x', `${centerX - (emblem.left - destination.left + emblem.width / 2) * scale}px`)
      root.style.setProperty('--intro-start-y', `${centerY - (emblem.top - destination.top + emblem.height / 2) * scale}px`)
      root.style.setProperty('--intro-center-x', `${centerX - ((emblem.left + name.right) / 2 - destination.left) * scale}px`)
      root.style.setProperty('--intro-center-y', `${centerY - (emblem.top - destination.top + emblem.height / 2) * scale}px`)

      function stop() {
        delete root.dataset.intro
        window.clearTimeout(timer)
        window.removeEventListener('resize', stop)
        window.removeEventListener('pagehide', stop)
        motion.removeEventListener('change', stop)
        playback.current = null
      }
      const timer = window.setTimeout(stop, duration)
      playback.current = stop
      root.dataset.intro = 'playing'
      window.addEventListener('resize', stop)
      window.addEventListener('pagehide', stop)
      motion.addEventListener('change', stop)
    }

    document.addEventListener('visibilitychange', start)
    start()
    return () => {
      document.removeEventListener('visibilitychange', start)
      playback.current?.()
    }
  }, [])

  return { landing, identity, logo, finish }
}
