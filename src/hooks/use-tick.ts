import { useSyncExternalStore } from 'react'

// One shared timer for every clock and countdown on screen.
const listeners = new Set<() => void>()
let timer: number | undefined
let now = Date.now()

function subscribe(cb: () => void) {
  listeners.add(cb)
  if (timer === undefined) {
    timer = window.setInterval(() => {
      now = Date.now()
      listeners.forEach((l) => l())
    }, 1000)
  }
  return () => {
    listeners.delete(cb)
    if (listeners.size === 0) {
      window.clearInterval(timer)
      timer = undefined
    }
  }
}

/** Current time in ms, updated every second. */
export function useTick(): number {
  return useSyncExternalStore(subscribe, () => now)
}
