import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'

export type ThemePref = 'system' | 'light' | 'dark'

type DeviceState = {
  /** Table this screen stands at. Set by staff; later from the robot position. */
  tableId: string | null
  theme: ThemePref
  setTable: (id: string | null) => void
  setTheme: (t: ThemePref) => void
}

/** Per-device settings, kept across reloads. Key is read by index.html too. */
export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      tableId: null,
      theme: 'system',
      setTable: (tableId) => set({ tableId }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'rw.device.v1', storage: safeStorage },
  ),
)
