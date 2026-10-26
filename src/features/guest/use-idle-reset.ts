import { useEffect, useState } from 'react'

const PROMPT_SECONDS = 20

/**
 * The robot moves between tables, so a half-finished cart must not wait
 * for the next guest. After `seconds` without a touch the guest is asked;
 * without an answer within PROMPT_SECONDS, `onReset` runs.
 */
export function useIdleReset(seconds: number, active: boolean, onReset: () => void) {
  const [countdown, setCountdown] = useState<number | null>(null)

  useEffect(() => {
    if (!active || seconds <= 0) {
      setCountdown(null)
      return
    }
    let idleTimer: number | undefined
    const arm = () => {
      window.clearTimeout(idleTimer)
      setCountdown(null)
      idleTimer = window.setTimeout(() => setCountdown(PROMPT_SECONDS), seconds * 1000)
    }
    arm()
    window.addEventListener('pointerdown', arm, { passive: true })
    window.addEventListener('keydown', arm)
    return () => {
      window.clearTimeout(idleTimer)
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
    }
  }, [seconds, active])

  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) {
      setCountdown(null)
      onReset()
      return
    }
    const id = window.setTimeout(() => setCountdown(countdown - 1), 1000)
    return () => window.clearTimeout(id)
  }, [countdown, onReset])

  return { countdown, dismiss: () => setCountdown(null) }
}
