import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api/client'
import { kitchenApi } from '@/lib/api/kitchen'
import { staffToken } from '@/lib/auth/staff'
import type { KitchenBoard, Order, OrderStatus } from '@/lib/api/types'
import { isOrderMessage, upsertOrder } from '@/lib/orders'
import { type RealtimeMessage, useRealtime } from '@/lib/realtime/socket'
import { isTripMessage } from '@/lib/trips'
import { hallKey } from './hall-view'
import { applyTripMessage, robotKeys } from './use-robots'

/**
 * The board's columns. "Accepted" has none: the one tap on a new order
 * accepts and starts it, and an accepted order left from before shows with
 * the cooking ones.
 */
export const BOARD_STATUSES = ['new', 'cooking', 'ready'] as const satisfies OrderStatus[]
export type BoardStatus = (typeof BOARD_STATUSES)[number]
const columnOf = (s: OrderStatus): BoardStatus | null =>
  s === 'accepted' ? 'cooking' : (BOARD_STATUSES as readonly string[]).includes(s) ? (s as BoardStatus) : null

const boardKey = ['kitchen', 'board'] as const

/** Board plus the server clock offset measured when it was fetched. */
type Board = KitchenBoard & { offsetMs: number }
const onBoard = (o: Order) => columnOf(o.status) !== null

/**
 * The board: REST snapshot, patched live from the kitchen channel, with a
 * slow refetch as the second channel (TZ 3.2). Robot trips ride the same
 * socket.
 */
export function useBoard(onNewOrder: (o: Order) => void, onTripEvent: (m: RealtimeMessage) => void) {
  const qc = useQueryClient()
  const query = useQuery({
    queryKey: boardKey,
    queryFn: async ({ signal }): Promise<Board> => {
      const b = await kitchenApi.board(signal)
      // Timers use server time so every screen shows the same age.
      return { ...b, offsetMs: Date.parse(b.server_time) - Date.now() }
    },
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
  })

  const connection = useRealtime(
    ['kitchen'],
    (m) => {
      // Any order, trip or robot call may recolour a table in the hall view.
      if (isTripMessage(m.type) || isOrderMessage(m.type) || m.type.startsWith('call.')) void qc.invalidateQueries({ queryKey: hallKey })
      if (isTripMessage(m.type)) {
        applyTripMessage(qc, m)
        onTripEvent(m)
        return
      }
      if (!isOrderMessage(m.type) || !m.data) return
      const order = m.data as Order
      qc.setQueryData<Board>(boardKey, (b) => b && { ...b, orders: upsertOrder(b.orders, order, onBoard) })
      if (m.type === 'order.created') onNewOrder(order)
    },
    () => {
      void qc.invalidateQueries({ queryKey: boardKey })
      void qc.invalidateQueries({ queryKey: robotKeys.trips })
    },
    async () => ({ access_token: await staffToken() }),
  )

  const columns = useMemo(() => {
    const by: Record<BoardStatus, Order[]> = { new: [], cooking: [], ready: [] }
    for (const o of query.data?.orders ?? []) {
      const col = columnOf(o.status)
      if (col) by[col].push(o)
    }
    for (const list of Object.values(by)) list.sort((a, b) => a.created_at.localeCompare(b.created_at))
    return by
  }, [query.data])

  return { query, connection, columns, offsetMs: query.data?.offsetMs ?? 0 }
}

export type OrderAction =
  | { kind: 'start' | 'ready'; id: string }
  | { kind: 'item'; id: string; itemId: string; ready: boolean }
  | { kind: 'cancel'; id: string; reason: string }

function run(a: OrderAction): Promise<Order> {
  switch (a.kind) {
    case 'start':
      return kitchenApi.start(a.id)
    case 'ready':
      return kitchenApi.ready(a.id)
    case 'item':
      return kitchenApi.itemReady(a.id, a.itemId, a.ready)
    case 'cancel':
      return kitchenApi.cancel(a.id, a.reason)
  }
}

/** One per card, so each card shows its own pending state. */
export function useOrderAction() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: run,
    onSuccess: (order) =>
      qc.setQueryData<Board>(boardKey, (b) => b && { ...b, orders: upsertOrder(b.orders, order, onBoard) }),
    onError: (err) => {
      if (err instanceof ApiError && (err.status === 409 || err.status === 404)) {
        toast.info(t('kitchen.changed'))
        void qc.invalidateQueries({ queryKey: boardKey })
        return
      }
      toast.error(t('kitchen.failed', { message: err.message }))
    },
  })
}
