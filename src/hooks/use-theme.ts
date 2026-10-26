import { useEffect } from 'react'
import { useDevice } from '@/stores/device'

/** Applies the device theme preference to <html>, following the OS for "system". */
export function useApplyTheme() {
  const pref = useDevice((s) => s.theme)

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
}

export function useResolvedTheme(): 'light' | 'dark' {
  const pref = useDevice((s) => s.theme)
  if (pref !== 'system') return pref
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
