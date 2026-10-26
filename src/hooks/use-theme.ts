import { useEffect, useSyncExternalStore } from 'react'
import { type ThemePref, useDevice } from '@/stores/device'

/**
 * Applies the theme to <html>: the device's choice if staff set one,
 * otherwise the surface default. "system" follows the OS.
 */
export function useApplyTheme(surfaceDefault: ThemePref) {
  const chosen = useDevice((s) => s.theme)
  const pref = chosen ?? surfaceDefault

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    }
    apply()
    if (pref !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [pref])

  return pref
}

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb)
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => obs.disconnect()
}

/** The theme actually on screen, for components that need it in JS. */
export function useResolvedTheme(): 'light' | 'dark' {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
    () => 'light',
  )
}
