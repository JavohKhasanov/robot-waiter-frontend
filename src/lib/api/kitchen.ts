import { staffRequest as request } from '@/lib/auth/staff'
import type { KitchenBoard, Order } from './types'

const base = '/api/v1/kitchen/orders'
const one = (id: string) => `${base}/${encodeURIComponent(id)}`

export const kitchenApi = {
  board: (signal?: AbortSignal) => request<KitchenBoard>(base, { signal }),
  accept: (id: string) => request<Order>(`${one(id)}/accept`, { method: 'POST' }),
  start: (id: string) => request<Order>(`${one(id)}/start`, { method: 'POST' }),
  ready: (id: string) => request<Order>(`${one(id)}/ready`, { method: 'POST' }),
  itemReady: (id: string, itemId: string, ready: boolean) =>
    request<Order>(`${one(id)}/items/${encodeURIComponent(itemId)}/ready`, { method: ready ? 'POST' : 'DELETE' }),
  cancel: (id: string, reason: string) => request<Order>(`${one(id)}/cancel`, { method: 'POST', body: { reason } }),
}
