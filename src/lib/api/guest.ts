import { deviceRequest as request } from '@/lib/auth/device'
import type { CreateOrderRequest, GuestMenu, Order, Table } from './types'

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
}
