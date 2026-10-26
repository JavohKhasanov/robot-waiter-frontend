import { useLayoutEffect } from 'react'

export type Surface = 'guest' | 'kitchen' | 'admin'

/**
 * Sets the type/spacing scale for a surface. The root font size changes, so
 * every rem-based size scales with viewing distance (see index.css).
 */
export function useSurface(surface: Surface) {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.surface = surface
    return () => {
      delete root.dataset.surface
    }
  }, [surface])
}
