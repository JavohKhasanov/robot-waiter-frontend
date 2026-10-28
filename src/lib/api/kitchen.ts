import { staffRequest as request } from '@/lib/auth/staff'
import type { HallTable, KitchenBoard, Order, Robot, RobotCall, Trip } from './types'

const base = '/api/v1/kitchen/orders'
const one = (id: string) => `${base}/${encodeURIComponent(id)}`
const trip = (id: string) => `/api/v1/kitchen/trips/${encodeURIComponent(id)}`

export const kitchenApi = {
  board: (signal?: AbortSignal) => request<KitchenBoard>(base, { signal }),
  hall: (signal?: AbortSignal) => request<{ tables: HallTable[]; server_time: string }>('/api/v1/kitchen/hall', { signal }),
  /** Sends a robot to a table, for a guest who asked a waiter. */
  sendToTable: (robotId: string, tableId: string) =>
    request<RobotCall>('/api/v1/kitchen/calls', { method: 'POST', body: { robot_id: robotId, table_id: tableId } }),
  cancelCall: (id: string) => request<void>(`/api/v1/kitchen/calls/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
  start: (id: string) => request<Order>(`${one(id)}/start`, { method: 'POST' }),
  ready: (id: string) => request<Order>(`${one(id)}/ready`, { method: 'POST' }),
  itemReady: (id: string, itemId: string, ready: boolean) =>
    request<Order>(`${one(id)}/items/${encodeURIComponent(itemId)}/ready`, { method: ready ? 'POST' : 'DELETE' }),
  cancel: (id: string, reason: string) => request<Order>(`${one(id)}/cancel`, { method: 'POST', body: { reason } }),

  robots: (signal?: AbortSignal) =>
    request<{ robots: Robot[] }>('/api/v1/kitchen/robots', { signal }).then((r) => r.robots),
  /** Errand for an idle robot. */
  sendRobot: (id: string, to: 'kitchen' | 'home') =>
    request<void>(`/api/v1/kitchen/robots/${encodeURIComponent(id)}/go`, { method: 'POST', body: { to } }),
  trips: (signal?: AbortSignal) => request<{ trips: Trip[] }>('/api/v1/kitchen/trips', { signal }).then((r) => r.trips),
  createTrip: (robotId: string, assignments: { order_id: string; tray: number }[]) =>
    request<Trip>('/api/v1/kitchen/trips', { method: 'POST', body: { robot_id: robotId, assignments } }),
  confirmLoading: (id: string) => request<Trip>(`${trip(id)}/confirm-loading`, { method: 'POST' }),
  dispatch: (id: string) => request<Trip>(`${trip(id)}/dispatch`, { method: 'POST' }),
  cancelTrip: (id: string, reason: string) => request<Trip>(`${trip(id)}/cancel`, { method: 'POST', body: { reason } }),
  /** Visit order of the tables, first to last; only while loading. */
  reorderStops: (id: string, stopIds: string[]) =>
    request<Trip>(`${trip(id)}/stops/order`, { method: 'POST', body: { stop_ids: stopIds } }),
}
