import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api/client'
import { kitchenApi } from '@/lib/api/kitchen'
import type { RobotFaultCode, Trip } from '@/lib/api/types'
import type { RealtimeMessage } from '@/lib/realtime/socket'
import { upsertTrip } from '@/lib/trips'

export const robotKeys = {
  robots: ['kitchen', 'robots'] as const,
  trips: ['kitchen', 'trips'] as const,
}

/** Robots with live status; the server checks them every few seconds. */
export function useRobots() {
  return useQuery({
    queryKey: robotKeys.robots,
    queryFn: ({ signal }) => kitchenApi.robots(signal),
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
  })
}

/** Active trips and those finished within the hour, newest first. */
export function useTrips() {
  return useQuery({
    queryKey: robotKeys.trips,
    queryFn: ({ signal }) => kitchenApi.trips(signal),
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
  })
}

/** Payload of trip events the kitchen must react to, not only display. */
export type TripDetail = {
  tray?: number
  at_table?: number
  belongs_to_table?: number
  table?: number
  reason?: string
  retrying?: boolean
  home?: boolean
  /** set while the trip waits for the robot's fault to clear */
  fault?: RobotFaultCode
}

export function applyTripMessage(qc: QueryClient, m: RealtimeMessage) {
  if (!m.data) return
  qc.setQueryData<Trip[]>(robotKeys.trips, (list) => list && upsertTrip(list, m.data as Trip))
}

export type TripAction =
  | { kind: 'create'; robotId: string; assignments: { order_id: string; tray: number }[] }
  | { kind: 'send'; id: string; confirmed: boolean }
  | { kind: 'cancel'; id: string; reason: string }
  | { kind: 'errand'; robotId: string; to: 'kitchen' | 'home' }

async function run(a: TripAction): Promise<Trip | undefined> {
  switch (a.kind) {
    case 'create':
      return kitchenApi.createTrip(a.robotId, a.assignments)
    case 'send':
      // Confirmation and dispatch are separate on the server, so a dispatch
      // that fails after the confirmation can simply be retried.
      if (!a.confirmed) await kitchenApi.confirmLoading(a.id)
      return kitchenApi.dispatch(a.id)
    case 'cancel':
      return kitchenApi.cancelTrip(a.id, a.reason)
    case 'errand':
      await kitchenApi.sendRobot(a.robotId, a.to)
      return undefined
  }
}

export function useTripAction() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: run,
    onSuccess: (trip, a) => {
      if (trip) qc.setQueryData<Trip[]>(robotKeys.trips, (list) => (list ? upsertTrip(list, trip) : [trip]))
      if (a.kind === 'errand') toast.success(t(a.to === 'kitchen' ? 'kitchen.robot.comingToKitchen' : 'kitchen.robot.goingHome'))
      // A loaded order leaves the board; the order events say so too.
      void qc.invalidateQueries({ queryKey: ['kitchen', 'board'] })
    },
    onError: (err) => {
      void qc.invalidateQueries({ queryKey: robotKeys.trips })
      const known = err instanceof ApiError && ['robot_busy', 'robot_on_call', 'table_has_trip', 'loading_not_confirmed', 'orders_not_loadable', 'robot_fault'].includes(err.code)
      toast.error(known ? t(`kitchen.robot.errors.${err.code}` as 'kitchen.robot.errors.robot_busy') : t('kitchen.failed', { message: err.message }))
    },
  })
}
