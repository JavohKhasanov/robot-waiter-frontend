import { deviceRequest as request } from '@/lib/auth/device'
import type { CreateOrderRequest, GuestMenu, GuestRobot, Order, Table, TrayCheck } from './types'

const base = '/api/v1/guest'

export const guestApi = {
  menu: (signal?: AbortSignal) => request<GuestMenu>(`${base}/menu`, { signal }),

  tables: (signal?: AbortSignal) =>
    request<{ tables: Table[] }>(`${base}/tables`, { signal }).then((r) => r.tables),

  /** Retrying with the same key never creates a second order. */
  createOrder: (body: CreateOrderRequest, idempotencyKey: string) =>
    request<Order>(`${base}/orders`, {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
      timeoutMs: 15_000,
    }),

  order: (id: string, signal?: AbortSignal) => request<Order>(`${base}/orders/${encodeURIComponent(id)}`, { signal }),

  robots: (signal?: AbortSignal) =>
    request<{ robots: { id: string; name: string; trays: number }[] }>(`${base}/robots`, { signal }).then((r) => r.robots),

  /** Mounts this screen on a robot (null: none), so it follows its trips. */
  mountOnRobot: (robotId: string | null) =>
    request<GuestRobot>(`${base}/device/robot`, { method: 'PUT', body: { robot_id: robotId } }),

  robot: (signal?: AbortSignal) => request<GuestRobot>(`${base}/robot`, { signal }),

  checkTray: (tray: number) => request<TrayCheck>(`${base}/robot/trays/${tray}/check`, { method: 'POST' }),

  /** The guest at a called robot is done: it leaves now. */
  releaseCall: () => request<GuestRobot>(`${base}/robot/call/release`, { method: 'POST' }),

  /** The guest took their order; the robot moves on. */
  handover: (stopId: string) => request<GuestRobot>(`${base}/robot/handover`, { method: 'POST', body: { stop_id: stopId } }),
}
