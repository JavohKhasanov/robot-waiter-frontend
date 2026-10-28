import { request } from './client'
import type { RobotCall, Text } from './types'

/** The page behind a table's QR code; no sign-in, the code is the key. */
export type CallPage = {
  restaurant: string
  locales: string[]
  default_locale: string
  table: { number: number; name: Text }
  call: RobotCall | null
}

const one = (token: string) => `/api/v1/public/calls/${encodeURIComponent(token)}`

export const publicApi = {
  page: (token: string, signal?: AbortSignal) => request<CallPage>(one(token), { signal }),
  call: (token: string) => request<RobotCall>(one(token), { method: 'POST' }),
  cancel: (token: string) => request<void>(one(token), { method: 'DELETE' }),
}
