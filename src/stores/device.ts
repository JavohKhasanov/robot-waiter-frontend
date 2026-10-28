import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'

export type ThemePref = 'system' | 'light' | 'dark'

type DeviceState = {
  /** Key from pairing; sent with every guest request (TZ 10). */
  deviceKey: string | null
  /** The server stopped accepting the key; staff must pair again. */
  deviceRevoked: boolean
  /** Table this screen stands at. Set by staff; later from the robot position. */
  tableId: string | null
  /** null: the surface's own default (guest light, kitchen dark). */
  theme: ThemePref | null
  /** Language of the kitchen board on this device. */
  kitchenLocale: string
  /** The kitchen's view: the order board or the hall's tables. */
  kitchenView: 'board' | 'hall'
  /** Language of the admin panel in this browser. */
  adminLocale: string
  /** Orders placed from this screen, newest first, so a reload can find them. */
  recentOrders: RecentOrder[]
  setDeviceKey: (key: string) => void
  unpair: (revoked: boolean) => void
  setTable: (id: string | null) => void
  setTheme: (t: ThemePref | null) => void
  setKitchenLocale: (l: string) => void
  setKitchenView: (v: 'board' | 'hall') => void
  setAdminLocale: (l: string) => void
  rememberOrder: (o: RecentOrder) => void
}

export type RecentOrder = { id: string; number: number; at: number }

const RECENT_MAX = 5
const RECENT_TTL_MS = 12 * 60 * 60 * 1000

/** Per-device settings, kept across reloads. Key is read by index.html too. */
export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      deviceKey: null,
      deviceRevoked: false,
      tableId: null,
      theme: null,
      kitchenLocale: 'uz',
      kitchenView: 'board',
      adminLocale: 'uz',
      recentOrders: [],
      setDeviceKey: (deviceKey) => set({ deviceKey, deviceRevoked: false }),
      unpair: (deviceRevoked) => set({ deviceKey: null, deviceRevoked }),
      setTable: (tableId) => set({ tableId }),
      setTheme: (theme) => set({ theme }),
      setKitchenLocale: (kitchenLocale) => set({ kitchenLocale }),
      setKitchenView: (kitchenView) => set({ kitchenView }),
      setAdminLocale: (adminLocale) => set({ adminLocale }),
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
