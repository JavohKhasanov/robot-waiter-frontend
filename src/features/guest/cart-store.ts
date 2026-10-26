import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'
import { uuidv4 } from '@/lib/uuid'

export type CartLine = {
  dishId: string
  qty: number
  note: string
}

export const MAX_QTY = 99

type CartState = {
  lines: CartLine[]
  /**
   * Idempotency key of the order being sent. Created on the first send and
   * reused on retries, so a lost response never creates a second order.
   * Any change to the cart drops it: a different order needs a new key.
   */
  pendingKey: string | null
  /** Guest language for this session; reset when the session ends. */
  locale: string | null

  add: (dishId: string, qty?: number) => void
  setLine: (dishId: string, qty: number, note: string) => void
  increment: (dishId: string) => void
  decrement: (dishId: string) => void
  remove: (dishId: string) => void
  clear: () => void
  /** Ends the guest session: empty cart, restaurant default language. */
  resetSession: () => void
  setLocale: (locale: string) => void
  ensurePendingKey: () => string
}

const clamp = (n: number) => Math.max(0, Math.min(MAX_QTY, n))

/** The guest's cart. Persisted so a reload or app restart keeps it (TZ 5.1.5). */
export const useCart = create<CartState>()(
  persist(
    (set, get) => {
      const update = (fn: (lines: CartLine[]) => CartLine[]) =>
        set((s) => ({ lines: fn(s.lines).filter((l) => l.qty > 0), pendingKey: null }))

      return {
        lines: [],
        pendingKey: null,
        locale: null,

        add: (dishId, qty = 1) =>
          update((lines) =>
            lines.some((l) => l.dishId === dishId)
              ? lines.map((l) => (l.dishId === dishId ? { ...l, qty: clamp(l.qty + qty) } : l))
              : [...lines, { dishId, qty: clamp(qty), note: '' }],
          ),
        setLine: (dishId, qty, note) =>
          update((lines) =>
            lines.some((l) => l.dishId === dishId)
              ? lines.map((l) => (l.dishId === dishId ? { ...l, qty: clamp(qty), note } : l))
              : [...lines, { dishId, qty: clamp(qty), note }],
          ),
        increment: (dishId) => get().add(dishId, 1),
        decrement: (dishId) =>
          update((lines) => lines.map((l) => (l.dishId === dishId ? { ...l, qty: clamp(l.qty - 1) } : l))),
        remove: (dishId) => update((lines) => lines.filter((l) => l.dishId !== dishId)),
        clear: () => set({ lines: [], pendingKey: null }),
        resetSession: () => set({ lines: [], pendingKey: null, locale: null }),
        setLocale: (locale) => set({ locale }),
        ensurePendingKey: () => {
          const existing = get().pendingKey
          if (existing) return existing
          const key = uuidv4()
          set({ pendingKey: key })
          return key
        },
      }
    },
    { name: 'rw.cart.v1', storage: safeStorage },
  ),
)

export const selectQty = (dishId: string) => (s: CartState) =>
  s.lines.find((l) => l.dishId === dishId)?.qty ?? 0
