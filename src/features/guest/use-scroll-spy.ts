import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Tracks which [data-section] inside a scroll container is at the top, and
 * scrolls to a section on request. While a requested scroll runs, the
 * requested section stays active so the rail does not flicker through the
 * sections in between.
 *
 * Takes the element itself (not a ref): the scroll container mounts later
 * than the screen, e.g. after table setup, and the listener must follow it.
 */
export function useScrollSpy(el: HTMLElement | null, ids: string[]) {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)
  const lockRef = useRef<{ id: string; timer: number } | null>(null)

  const compute = useCallback(() => {
    if (!el || lockRef.current) return
    const sections = el.querySelectorAll<HTMLElement>('[data-section]')
    if (sections.length === 0) return
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4
    if (atBottom) {
      setActive(sections[sections.length - 1]!.dataset.section!)
      return
    }
    const line = el.scrollTop + el.clientHeight * 0.25
    let current = sections[0]!.dataset.section!
    for (const s of sections) {
      if (s.offsetTop <= line) current = s.dataset.section!
    }
    setActive(current)
  }, [el])

  useEffect(() => {
    if (!el) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(compute)
    }
    const onScrollEnd = () => {
      if (lockRef.current) {
        window.clearTimeout(lockRef.current.timer)
        lockRef.current = null
      }
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('scrollend', onScrollEnd)
    compute()
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', onScroll)
      el.removeEventListener('scrollend', onScrollEnd)
    }
  }, [el, compute, ids.length])

  const scrollTo = useCallback(
    (id: string) => {
      const target = el?.querySelector<HTMLElement>(`[data-section="${CSS.escape(id)}"]`)
      if (!el || !target) return
      setActive(id)
      if (lockRef.current) window.clearTimeout(lockRef.current.timer)
      // scrollend is not fired everywhere; release the lock after a while anyway
      lockRef.current = { id, timer: window.setTimeout(() => (lockRef.current = null), 900) }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollTo({ top: target.offsetTop - 8, behavior: reduce ? 'auto' : 'smooth' })
    },
    [el],
  )

  return { active, scrollTo }
}
