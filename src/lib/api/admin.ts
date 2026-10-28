import { staffRequest as request } from '@/lib/auth/staff'
import type { StaffRole } from '@/lib/auth/staff'
import type { Currency, Image, Order, Robot, Text } from './types'

/** Admin panel API (TZ 8.3). Managers reach the menu and screens only. */

export type AdminCategory = { id: string; name: Text; sort_order: number; active: boolean }

export type AdminDish = {
  id: string
  category_id: string
  name: Text
  description: Text
  price: number
  prep_minutes: number | null
  image: Image | null
  tags: string[]
  available: boolean
  active: boolean
  sort_order: number
}

export type AdminMenu = {
  categories: AdminCategory[]
  dishes: AdminDish[]
  currency: string
  currency_exponent: number
  locales: string[]
  default_locale: string
  tags: string[]
}

export type CategoryInput = { name: Text; active: boolean }

export type DishInput = {
  category_id: string
  name: Text
  description: Text
  price: number
  prep_minutes: number | null
  tags: string[]
  available: boolean
  active: boolean
}

export type AdminTable = {
  id: string
  number: number
  name: Text
  seats: number | null
  point_id: string
  active: boolean
  /** The secret in the table's QR code; /c/<token> calls a robot. */
  call_token: string
}
export type TableInput = Omit<AdminTable, 'id' | 'call_token'>
export type MapPoint = { robot_id: string; robot_name: string; robot_active: boolean; id: string; name: string; kind: string }

export type RobotPoint = { id: string; name: string; kind: string }
export type RobotDriver = 'autoxing_link' | 'autoxing_local' | 'fake'
/** The live link of a robot reached through its own app. */
export type RobotLink = { app: string; device: string; api: string; since: string }
export type AdminRobot = Robot & {
  driver: RobotDriver
  address: string
  serial: string
  map_id: string
  kitchen_point_id: string
  home_point_id: string
  active: boolean
  points: RobotPoint[]
  link: RobotLink | null
}
export type RobotAdd = { name: string; driver: RobotDriver; address: string; serial: string; trays: number }
export type LinkCode = { code: string; expires_at: string }
export type RobotUpdate = {
  name: string
  address: string
  trays: number
  kitchen_point_id: string
  home_point_id: string
  active: boolean
}

export type StaffUser = {
  id: string
  name: string
  login: string
  role: StaffRole
  active: boolean
  last_login_at: string | null
  created_at: string
}

export type Screen = {
  id: string
  name: string
  key_prefix: string
  robot_id: string | null
  robot_name: string
  last_seen_at: string | null
  revoked_at: string | null
  created_at: string
}

export type Settings = {
  day_starts_at: string
  kitchen_warn_minutes: number
  kitchen_late_minutes: number
  guest_idle_seconds: number
  handover_timeout_seconds: number
  kitchen_sound: boolean
}

export type RestaurantSettings = {
  name: string
  currency: string
  timezone: string
  locales: string[]
  default_locale: string
  settings: Settings
}

export type DayOrders = { date: string; today: string; currency: Currency; orders: Order[] }

export type HistoryEntry = {
  from?: string
  to: string
  actor_type: 'guest' | 'staff' | 'system'
  actor_name?: string
  reason?: string
  at: string
}

export type Delivery = {
  trip_id: string
  trip_status: string
  failure?: string
  robot: string
  tray: number
  stop_status: string
  attempts: number
  dispatched_at: string | null
  arrived_at: string | null
  done_at: string | null
  finished_at: string | null
  handovers: { result: 'success' | 'wrong_tray' | 'timeout'; tray: number | null; at: string }[]
}

export type OrderDetail = { order: Order; currency: Currency; history: HistoryEntry[]; deliveries: Delivery[] }

export type ReportDay = {
  date?: string
  orders: number
  cancelled: number
  delivered: number
  not_received: number
  revenue: number
  avg_cook_seconds: number | null
  avg_delivery_seconds: number | null
}

export type Report = {
  from: string
  to: string
  today: string
  currency: Currency
  total: ReportDay
  days: ReportDay[]
  dishes: { id: string; name: Text; quantity: number; revenue: number }[]
  robots: { id: string; name: string; trips: number; completed: number; failed: number; orders: number; busy_seconds: number }[]
}

export type Page<T> = { entries: T[]; next: number }

export type ErrorEntry = {
  id: number
  source: 'robot' | 'trip' | 'server'
  code: string
  message: string
  robot?: string
  trip_id?: string
  order_id?: string
  at: string
}

export type ActionEntry = {
  id: number
  actor?: string
  action: string
  object_type?: string
  object_id?: string
  old?: unknown
  new?: unknown
  ip?: string
  at: string
}

export type HandoverEntry = {
  id: number
  result: 'success' | 'wrong_tray' | 'timeout'
  tray: number | null
  table_number: number
  order_id: string | null
  order_number: number | null
  robot: string
  screen?: string
  at: string
}

const enc = encodeURIComponent

export const adminApi = {
  menu: (signal?: AbortSignal) => request<AdminMenu>('/api/v1/admin/menu', { signal }),
  saveCategory: (id: string | null, body: CategoryInput) =>
    request<AdminCategory>(id ? `/api/v1/admin/categories/${enc(id)}` : '/api/v1/admin/categories', {
      method: id ? 'PUT' : 'POST',
      body,
    }),
  saveDish: (id: string | null, body: DishInput) =>
    request<AdminDish>(id ? `/api/v1/admin/dishes/${enc(id)}` : '/api/v1/admin/dishes', { method: id ? 'PUT' : 'POST', body }),
  setAvailable: (id: string, available: boolean) =>
    request<AdminDish>(`/api/v1/admin/dishes/${enc(id)}/availability`, { method: 'PATCH', body: { available } }),
  uploadImage: (id: string, file: File) => {
    const form = new FormData()
    form.append('image', file)
    return request<AdminDish>(`/api/v1/admin/dishes/${enc(id)}/image`, { method: 'POST', body: form, timeoutMs: 60_000 })
  },
  reorder: (kind: 'categories' | 'dishes', ids: string[]) =>
    request<void>('/api/v1/admin/menu/order', { method: 'POST', body: { kind, ids } }),

  tables: (signal?: AbortSignal) => request<{ tables: AdminTable[]; points: MapPoint[] }>('/api/v1/admin/tables', { signal }),
  /** Retires the table's printed QR code and makes a new one. */
  newCallToken: (id: string) => request<AdminTable>(`/api/v1/admin/tables/${enc(id)}/call-token`, { method: 'POST' }),
  saveTable: (id: string | null, body: TableInput) =>
    request<AdminTable>(id ? `/api/v1/admin/tables/${enc(id)}` : '/api/v1/admin/tables', { method: id ? 'PUT' : 'POST', body }),

  robots: (signal?: AbortSignal) =>
    request<{ robots: AdminRobot[] }>('/api/v1/admin/robots', { signal }).then((r) => r.robots),
  addRobot: (body: RobotAdd) =>
    request<{ robot: AdminRobot; sync_error?: string }>('/api/v1/admin/robots', { method: 'POST', body, timeoutMs: 30_000 }),
  updateRobot: (id: string, body: RobotUpdate) =>
    request<AdminRobot>(`/api/v1/admin/robots/${enc(id)}`, { method: 'PUT', body }),
  syncRobot: (id: string) =>
    request<AdminRobot>(`/api/v1/admin/robots/${enc(id)}/sync`, { method: 'POST', timeoutMs: 30_000 }),
  testRobot: (id: string) => request<Robot>(`/api/v1/admin/robots/${enc(id)}/test`, { method: 'POST', timeoutMs: 30_000 }),
  /** A code to type on the robot's screen, pairing its app (robot link). */
  linkCode: (id: string) => request<LinkCode>(`/api/v1/admin/robots/${enc(id)}/link-code`, { method: 'POST' }),

  users: (signal?: AbortSignal) => request<{ users: StaffUser[] }>('/api/v1/admin/users', { signal }).then((r) => r.users),
  createUser: (body: { name: string; login: string; role: StaffRole; password: string }) =>
    request<StaffUser>('/api/v1/admin/users', { method: 'POST', body }),
  updateUser: (id: string, body: { name: string; role: StaffRole; active: boolean }) =>
    request<StaffUser>(`/api/v1/admin/users/${enc(id)}`, { method: 'PUT', body }),
  setPassword: (id: string, password: string) =>
    request<void>(`/api/v1/admin/users/${enc(id)}/password`, { method: 'POST', body: { password } }),

  orders: (date: string | null, statuses: string[], signal?: AbortSignal) => {
    const q = new URLSearchParams()
    if (date) q.set('date', date)
    if (statuses.length) q.set('status', statuses.join(','))
    return request<DayOrders>(`/api/v1/admin/orders?${q}`, { signal })
  },
  order: (id: string, signal?: AbortSignal) => request<OrderDetail>(`/api/v1/admin/orders/${enc(id)}`, { signal }),
  report: (from: string | null, to: string | null, signal?: AbortSignal) => {
    const q = new URLSearchParams()
    if (from) q.set('from', from)
    if (to) q.set('to', to)
    return request<Report>(`/api/v1/admin/reports?${q}`, { signal })
  },

  log: <T,>(kind: 'errors' | 'handovers' | 'audit', before: number, signal?: AbortSignal) =>
    request<Page<T>>(`/api/v1/admin/logs/${kind}${before ? `?before=${before}` : ''}`, { signal }),

  screens: (signal?: AbortSignal) =>
    request<{ devices: Screen[] }>('/api/v1/admin/devices', { signal }).then((r) => r.devices),
  revokeScreen: (id: string) => request<void>(`/api/v1/admin/devices/${enc(id)}`, { method: 'DELETE' }),

  settings: (signal?: AbortSignal) => request<RestaurantSettings>('/api/v1/admin/settings', { signal }),
  saveSettings: (body: { name: string; settings: Settings }) =>
    request<RestaurantSettings>('/api/v1/admin/settings', { method: 'PUT', body }),
}

export const adminKeys = {
  menu: ['admin', 'menu'] as const,
  tables: ['admin', 'tables'] as const,
  robots: ['admin', 'robots'] as const,
  users: ['admin', 'users'] as const,
  screens: ['admin', 'screens'] as const,
  settings: ['admin', 'settings'] as const,
  orders: (date: string | null, statuses: string[]) => ['admin', 'orders', date, statuses] as const,
  order: (id: string) => ['admin', 'order', id] as const,
  report: (from: string | null, to: string | null) => ['admin', 'report', from, to] as const,
  log: (kind: string) => ['admin', 'log', kind] as const,
}
