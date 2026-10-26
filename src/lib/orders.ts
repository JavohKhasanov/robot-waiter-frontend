import type { Order } from './api/types'

/**
 * Applies a newer snapshot of an order to a list. Snapshots carry the whole
 * order, so the newest version simply replaces the old one; stale or
 * duplicate messages change nothing.
 */
export function upsertOrder(list: Order[], next: Order, keep: (o: Order) => boolean): Order[] {
  const i = list.findIndex((o) => o.id === next.id)
  if (i >= 0 && list[i]!.version >= next.version) return list
  const merged = i >= 0 ? list.map((o, j) => (j === i ? next : o)) : [...list, next]
  return merged.filter(keep)
}

/** The newer of two snapshots of the same order. */
export function newer(a: Order | undefined, b: Order): Order {
  return a && a.version >= b.version ? a : b
}

export const isOrderMessage = (type: string) => type.startsWith('order.')
