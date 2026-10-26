import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'

export type ThemePref = 'system' | 'light' | 'dark'

type DeviceState = {
  /** Table this screen stands at. Set by staff; later from the robot position. */
  tableId: string | null
  /** null: the surface's own default (guest light, kitchen dark). */
  theme: ThemePref | null
  /** Language of the kitchen board on this device. */
  kitchenLocale: string
  /** Orders placed from this screen, newest first, so a reload can find them. */
  recentOrders: RecentOrder[]
  setTable: (id: string | null) => void
  setTheme: (t: ThemePref | null) => void
  setKitchenLocale: (l: string) => void
  rememberOrder: (o: RecentOrder) => void
}

export type RecentOrder = { id: string; number: number; at: number }

const RECENT_MAX = 5
const RECENT_TTL_MS = 12 * 60 * 60 * 1000

/** Per-device settings, kept across reloads. Key is read by index.html too. */
export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      tableId: null,
      theme: null,
      kitchenLocale: 'uz',
      recentOrders: [],
      setTable: (tableId) => set({ tableId }),
      setTheme: (theme) => set({ theme }),
      setKitchenLocale: (kitchenLocale) => set({ kitchenLocale }),
      rememberOrder: (o) =>
        set((s) => ({
          recentOrders: [o, ...s.recentOrders.filter((r) => r.id !== o.id && Date.now() - r.at < RECENT_TTL_MS)].slice(
            0,
            RECENT_MAX,
          ),
        })),
    }),
    { name: 'rw.device.v2', storage: safeStorage },
  ),
)
