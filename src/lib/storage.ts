import { createJSONStorage } from 'zustand/middleware'

// localStorage can throw (private mode, quota, disabled storage). A kiosk
// must keep working without persistence, so fall back to memory.
const memory = new Map<string, string>()

export const safeStorage = createJSONStorage(() => ({
  getItem: (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return memory.get(k) ?? null
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v)
    } catch {
      memory.set(k, v)
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k)
    } catch {
      memory.delete(k)
    }
  },
}))
