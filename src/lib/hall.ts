import type { HallStatus } from '@/lib/api/types'

/** Most urgent first, as the server ranks them; the legend follows it. */
export const HALL_STATUSES: HallStatus[] = ['problem', 'delivering', 'ready', 'ordered', 'served', 'free']

/**
 * Colours of a table's status. Amber while the kitchen works on it, blue
 * while it waits for a robot, violet while one is on its way, green once
 * served, red when an order was not taken.
 */
export const hallTone: Record<HallStatus, { bar: string; tint: string; chip: string; dot: string }> = {
  free: { bar: 'bg-border', tint: 'bg-card', chip: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground/40' },
  ordered: { bar: 'bg-status-waiting', tint: 'bg-status-waiting/10', chip: 'bg-status-waiting text-black', dot: 'bg-status-waiting' },
  ready: { bar: 'bg-status-new', tint: 'bg-status-new/10', chip: 'bg-status-new text-white', dot: 'bg-status-new' },
  delivering: { bar: 'bg-status-moving', tint: 'bg-status-moving/10', chip: 'bg-status-moving text-white', dot: 'bg-status-moving' },
  served: { bar: 'bg-status-ready', tint: 'bg-status-ready/10', chip: 'bg-status-ready text-white', dot: 'bg-status-ready' },
  problem: { bar: 'bg-status-late', tint: 'bg-status-late/10', chip: 'bg-status-late text-white', dot: 'bg-status-late' },
}
