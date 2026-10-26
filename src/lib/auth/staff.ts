import { create } from 'zustand'
import { ApiError, request } from '@/lib/api/client'

export type StaffRole = 'cook' | 'manager' | 'admin'
export type StaffUser = { id: string; name: string; role: StaffRole }

type SessionResponse = { access_token: string; expires_in: number; user: StaffUser }

type State = {
  /** unknown until the first refresh attempt answers */
  status: 'unknown' | 'signedIn' | 'signedOut'
  user: StaffUser | null
  token: string | null
  /** local clock time the token stops being valid */
  expiresAt: number
}

/**
 * Staff session. The access token lives only in memory; the refresh token
 * is an httpOnly cookie the page never sees, so a reload signs in again
 * silently through refreshSession().
 */
export const useStaff = create<State>(() => ({ status: 'unknown', user: null, token: null, expiresAt: 0 }))

const REFRESH_MARGIN_MS = 30_000
let inflight: Promise<boolean> | null = null

function setSession(s: SessionResponse) {
  useStaff.setState({ status: 'signedIn', user: s.user, token: s.access_token, expiresAt: Date.now() + s.expires_in * 1000 })
}

function setSignedOut() {
  useStaff.setState({ status: 'signedOut', user: null, token: null, expiresAt: 0 })
}

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers
 * share one request, so the rotated cookie is never presented twice.
 * Resolves false when the session is gone; throws on network failure.
 */
export function refreshSession(): Promise<boolean> {
  inflight ??= (async () => {
    try {
      setSession(await request<SessionResponse>('/api/v1/auth/refresh', { method: 'POST' }))
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setSignedOut()
        return false
      }
      throw err
    } finally {
      inflight = null
    }
  })()
  return inflight
}

export async function signIn(login: string, password: string) {
  setSession(await request<SessionResponse>('/api/v1/auth/login', { method: 'POST', body: { login, password } }))
}

export async function signOut() {
  try {
    await request('/api/v1/auth/logout', { method: 'POST' })
  } finally {
    setSignedOut()
  }
}

/** A valid access token, refreshed when it is about to expire. */
export async function staffToken(): Promise<string> {
  const { token, expiresAt } = useStaff.getState()
  if (token && expiresAt - Date.now() > REFRESH_MARGIN_MS) return token
  if (await refreshSession()) return useStaff.getState().token!
  throw new ApiError(401, 'unauthorized', 'sign in required')
}

/** request() as the signed-in staff member; retries once after a refresh. */
export async function staffRequest<T>(path: string, opts: Parameters<typeof request>[1] = {}): Promise<T> {
  const call = async () =>
    request<T>(path, { ...opts, headers: { ...opts.headers, Authorization: `Bearer ${await staffToken()}` } })
  try {
    return await call()
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) throw err
    if (err.code === 'token_expired' && (await refreshSession())) return call()
    setSignedOut()
    throw err
  }
}
