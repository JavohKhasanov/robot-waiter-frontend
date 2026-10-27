import type { Trip, TripStatus } from './api/types'

export const ACTIVE_TRIP: readonly TripStatus[] = ['loading', 'delivering', 'returning']
export const isActiveTrip = (t: { status: TripStatus }) => ACTIVE_TRIP.includes(t.status)

/** Applies a newer trip snapshot to a list, newest first; stale ones change nothing. */
export function upsertTrip(list: Trip[], next: Trip): Trip[] {
  const i = list.findIndex((t) => t.id === next.id)
  if (i >= 0 && list[i]!.version >= next.version) return list
  const rest = i >= 0 ? list.filter((_, j) => j !== i) : list
  return [next, ...rest]
}

export const isTripMessage = (type: string) => type.startsWith('trip.')
