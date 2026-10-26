import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'

export type ThemePref = 'system' | 'light' | 'dark'

type DeviceState = {
  /** Table this screen stands at. Set by staff; later from the robot position. */
  tableId: string | null
  /** null: the surface's own default (guest light, kitchen dark). */
  theme: ThemePref | null
  setTable: (id: string | null) => void
  setTheme: (t: ThemePref | null) => void
}

/** Per-device settings, kept across reloads. Key is read by index.html too. */
export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      tableId: null,
      theme: null,
      setTable: (tableId) => set({ tableId }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'rw.device.v2', storage: safeStorage },
  ),
)
