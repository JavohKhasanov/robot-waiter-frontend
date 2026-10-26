import { createContext, useContext } from 'react'
import type { Dish, GuestMenu, Table } from '@/lib/api/types'
import type { GuestLocale } from './use-guest'

type GuestContextValue = {
  menu: GuestMenu
  dishes: Map<string, Dish>
  table: Table
  loc: GuestLocale
  openDish: (dish: Dish) => void
}

const GuestContext = createContext<GuestContextValue | null>(null)

export const GuestProvider = GuestContext.Provider

export function useGuest() {
  const ctx = useContext(GuestContext)
  if (!ctx) throw new Error('useGuest must be used inside GuestProvider')
  return ctx
}
