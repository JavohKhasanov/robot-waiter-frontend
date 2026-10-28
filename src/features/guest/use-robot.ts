import { useQuery, useQueryClient } from '@tanstack/react-query'
import { guestApi } from '@/lib/api/guest'
import type { GuestRobot, RobotTrip } from '@/lib/api/types'
import { useRealtime } from '@/lib/realtime/socket'
import { isActiveTrip, isTripMessage } from '@/lib/trips'
import { useDevice } from '@/stores/device'

export const robotKey = ['guest', 'robot'] as const

/**
 * The robot this screen is mounted on and its trip, kept live over the
 * robot's channel. A screen on no robot gets { robot: null }.
 */
export function useGuestRobot(enabled: boolean) {
  const qc = useQueryClient()
  const query = useQuery({
    enabled,
    queryKey: robotKey,
    queryFn: ({ signal }) => guestApi.robot(signal),
    // The socket carries changes; the poll is the second channel.
    refetchInterval: 20_000,
  })
  const robotId = query.data?.robot?.id

  useRealtime(
    robotId ? [`robot:${robotId}`] : [],
    (m) => {
      // A call brings the robot to a table: reload to serve that table.
      if (m.type.startsWith('call.')) {
        void qc.invalidateQueries({ queryKey: robotKey })
        return
      }
      if (!isTripMessage(m.type) || !m.data) return
      const trip = m.data as RobotTrip
      qc.setQueryData<GuestRobot>(robotKey, (g) => {
        if (!g || (g.trip && g.trip.id === trip.id && g.trip.version >= trip.version)) return g
        return { ...g, trip }
      })
    },
    () => void qc.invalidateQueries({ queryKey: robotKey }),
    async () => ({ device_key: useDevice.getState().deviceKey ?? '' }),
  )

  const trip = query.data?.trip
  const call = query.data?.call
  return {
    query,
    trip: trip && isActiveTrip(trip) ? trip : null,
    /** The table the robot was called to, while on its way or there. */
    call: call && (call.status === 'sent' || call.status === 'arrived') ? call : null,
  }
}
