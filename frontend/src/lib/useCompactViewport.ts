import { useSyncExternalStore } from 'react'

const COMPACT_VIEWPORT_QUERY = '(max-width: 639px)'

function subscribeToCompactViewport(onChange: () => void) {
  const mediaQuery = window.matchMedia(COMPACT_VIEWPORT_QUERY)
  mediaQuery.addEventListener('change', onChange)
  return () => mediaQuery.removeEventListener('change', onChange)
}

function getCompactViewportSnapshot() {
  return window.matchMedia(COMPACT_VIEWPORT_QUERY).matches
}

export function useCompactViewport() {
  return useSyncExternalStore(subscribeToCompactViewport, getCompactViewportSnapshot, () => false)
}
