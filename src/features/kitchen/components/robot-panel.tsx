import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowDown, ArrowUp, BatteryCharging, BatteryMedium, Bot, Check, ChefHat, Home, Loader2, MapPin, PackageCheck, Undo2, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { kitchenApi } from '@/lib/api/kitchen'
import type { Order, Robot, RobotFault, StopStatus, Trip, TripStop } from '@/lib/api/types'
import { isActiveTrip, upsertTrip } from '@/lib/trips'
import { cn } from '@/lib/utils'
import { robotKeys, useTripAction } from '../use-robots'
import { CancelDialog } from './cancel-dialog'
import { LoadDialog } from './load-dialog'

type Props = {
  robots: Robot[]
  trips: Trip[]
  /** Ready orders not on any trip yet. */
  loadable: Order[]
  locale: string
  now: number
}

/** The robots column: one card per robot, its trip and what to do next. */
export function RobotPanel({ robots, trips, loadable, locale, now }: Props) {
  const { t } = useTranslation()
  return (
    <section className="flex min-h-0 flex-col rounded-2xl bg-muted/50">
      <header className="flex items-center gap-3 px-4 pt-4 pb-3">
        <h2 className="flex items-center gap-3 text-[1.35rem] font-semibold">
          <Bot className="size-6" />
          {t('kitchen.robot.title')}
        </h2>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pb-3">
        {robots.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed p-5 text-base text-muted-foreground">{t('kitchen.robot.none')}</p>
        ) : (
          ranked(robots, trips).map(({ robot: r, recommended }) => {
            const mine = trips.filter((tr) => tr.robot_id === r.id)
            return (
              <RobotCard
                key={r.id}
                robot={r}
                recommended={recommended}
                trip={mine.find(isActiveTrip)}
                last={mine.find((tr) => !isActiveTrip(tr))}
                loadable={loadable}
                locale={locale}
                now={now}
              />
            )
          })
        )}
      </div>
    </section>
  )
}

/**
 * Robots that can take a trip now come first, the fullest battery first,
 * and with more than one robot the first free one is recommended (TZ 5.5.10).
 */
function ranked(robots: Robot[], trips: Trip[]) {
  const busy = new Set(trips.filter(isActiveTrip).map((t) => t.robot_id))
  const free = (r: Robot) => r.online && r.ready && r.faults.length === 0 && !busy.has(r.id)
  const sorted = [...robots].sort(
    (a, b) => Number(free(b)) - Number(free(a)) || (b.battery_pct ?? -1) - (a.battery_pct ?? -1) || a.name.localeCompare(b.name),
  )
  return sorted.map((r, i) => ({ robot: r, recommended: robots.length > 1 && i === 0 && free(r) }))
}

type CardProps = {
  recommended?: boolean
  robot: Robot
  trip: Trip | undefined
  last: Trip | undefined
  loadable: Order[]
  locale: string
  now: number
}

function RobotCard({ robot, recommended, trip, last, loadable, locale, now }: CardProps) {
  const { t } = useTranslation()
  const action = useTripAction()
  const [loadOpen, setLoadOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const busy = action.isPending
  // A robot with a fault takes a move and stands still; the server refuses
  // to send it, so the buttons say so first.
  const canMove = robot.online && robot.faults.length === 0

  return (
    <article className={cn('space-y-4 rounded-2xl bg-card p-4 ring-1 ring-border', trip?.failure && 'ring-2 ring-status-late')}>
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-[1.5rem] leading-tight font-bold">{robot.name}</h3>
          {recommended && (
            <span className="rounded-full bg-status-ready/15 px-2.5 py-1 text-sm font-medium">{t('kitchen.robot.recommended')}</span>
          )}
          {robot.simulated && (
            <span className="rounded-full bg-muted px-2.5 py-1 text-sm font-medium text-muted-foreground">{t('kitchen.robot.simulated')}</span>
          )}
        </div>
        <RobotStatus robot={robot} />
      </header>

      {robot.online && robot.faults.length > 0 && <Faults faults={robot.faults} />}

      {!trip && (
        <div className="space-y-2.5">
          {last && <LastTrip trip={last} />}
          <Button
            className="h-16 w-full rounded-xl px-3 text-[clamp(1.05rem,1.3vw,1.25rem)] font-semibold"
            disabled={!robot.online || !robot.ready || busy}
            onClick={() => setLoadOpen(true)}
          >
            <PackageCheck className="size-6" />
            {t('kitchen.robot.load')}
            {loadable.length > 0 && (
              <span className="tabular ml-1 grid h-8 min-w-8 place-items-center rounded-full bg-primary-foreground/20 px-2 text-lg">
                {loadable.length}
              </span>
            )}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="h-14 min-w-0 rounded-xl px-2 text-[clamp(0.9rem,1.05vw,1rem)]"
              disabled={!canMove || !robot.ready || busy}
              onClick={() => action.mutate({ kind: 'errand', robotId: robot.id, to: 'kitchen' })}
            >
              <ChefHat className="size-5" />
              {t('kitchen.robot.toKitchen')}
            </Button>
            <Button
              variant="outline"
              className="h-14 min-w-0 rounded-xl px-2 text-[clamp(0.9rem,1.05vw,1rem)]"
              disabled={!canMove || !robot.ready || busy}
              onClick={() => action.mutate({ kind: 'errand', robotId: robot.id, to: 'home' })}
            >
              <Home className="size-5" />
              {t('kitchen.robot.toHome')}
            </Button>
          </div>
          {!robot.ready && <p className="text-base text-muted-foreground">{t('kitchen.robot.notReady')}</p>}
        </div>
      )}

      {trip?.status === 'loading' && (
        <LoadingChecklist key={trip.id} trip={trip} busy={busy} canMove={canMove} onSend={(confirmed) => action.mutate({ kind: 'send', id: trip.id, confirmed })} />
      )}

      {trip && trip.status !== 'loading' && <TripProgress trip={trip} now={now} />}

      {trip?.failure && (
        <p className="flex gap-2 rounded-xl bg-status-late/12 px-3 py-2.5 text-base font-medium">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-status-late" />
          {trip.failure}
        </p>
      )}

      {trip && trip.status !== 'returning' && (
        <Button variant="outline" className="h-14 w-full rounded-xl text-base text-destructive hover:text-destructive" disabled={busy} onClick={() => setCancelOpen(true)}>
          <Undo2 className="size-5" />
          {t(trip.status === 'loading' ? 'kitchen.robot.cancelLoading' : 'kitchen.robot.recall')}
        </Button>
      )}

      <LoadDialog robot={robot} orders={loadable} locale={locale} open={loadOpen} onOpenChange={setLoadOpen} />
      {trip && (
        <CancelDialog
          open={cancelOpen}
          title={t(trip.status === 'loading' ? 'kitchen.robot.cancelLoadingTitle' : 'kitchen.robot.recallTitle')}
          hint={t(trip.status === 'loading' ? 'kitchen.robot.cancelLoadingHint' : 'kitchen.robot.recallHint')}
          reasons={[t('kitchen.robot.reasons.wrongLoad'), t('kitchen.robot.reasons.guestLeft'), t('kitchen.robot.reasons.robotFault')]}
          onOpenChange={setCancelOpen}
          onConfirm={(reason) => {
            setCancelOpen(false)
            action.mutate({ kind: 'cancel', id: trip.id, reason })
          }}
        />
      )}
    </article>
  )
}

function Faults({ faults }: { faults: RobotFault[] }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="space-y-2 rounded-xl bg-status-late/12 px-3 py-2.5">
      <p className="flex items-center gap-2 text-lg font-semibold text-status-late">
        <AlertTriangle className="size-5 shrink-0" />
        {t('kitchen.robot.fault.title')}
      </p>
      <ul className="space-y-1.5">
        {faults.map((f) => (
          <li key={f.code} className="text-base leading-snug">
            <span className="font-medium">{t(`kitchen.robot.fault.${f.code}`)}</span>
            {f.code === 'drive_error' && <span className="block">{t('kitchen.robot.fault.drive_errorHint')}</span>}
            {f.detail && <span className="block text-sm break-words text-muted-foreground">{f.detail}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function RobotStatus({ robot }: { robot: Robot }) {
  const { t } = useTranslation()
  if (!robot.online) {
    return (
      <div className="flex items-center gap-2 text-base font-medium text-status-late">
        <WifiOff className="size-5" />
        {t('kitchen.robot.offline')}
      </div>
    )
  }
  const Battery = robot.charging ? BatteryCharging : BatteryMedium
  return (
    <div className="flex items-center gap-4 text-base text-muted-foreground">
      <span className="flex items-center gap-2 font-medium text-status-ready">
        <span className="size-2.5 rounded-full bg-status-ready" />
        {t('kitchen.robot.online')}
      </span>
      {robot.battery_pct !== null && (
        <span className={cn('tabular flex items-center gap-1.5', robot.battery_pct < 20 && 'font-semibold text-status-late')}>
          <Battery className="size-5" />
          {robot.battery_pct}%
        </span>
      )}
    </div>
  )
}

/**
 * The cook ticks every tray as it is loaded; only then can the robot go
 * (TZ 5.2.3). The ticks are a checklist for the cook; the server records
 * the confirmation itself.
 */
function LoadingChecklist({ trip, busy, canMove, onSend }: { trip: Trip; busy: boolean; canMove: boolean; onSend: (confirmed: boolean) => void }) {
  const { t } = useTranslation()
  const confirmed = trip.loaded_at !== null
  const [ticked, setTicked] = useState<Set<number>>(() => new Set(confirmed ? trip.slots.map((s) => s.tray) : []))
  useEffect(() => {
    if (confirmed) setTicked(new Set(trip.slots.map((s) => s.tray)))
  }, [confirmed, trip.slots])
  const tableOf = (stopId: string) => trip.stops.find((s) => s.id === stopId)?.table.number
  const all = trip.slots.every((s) => ticked.has(s.tray))

  return (
    <div className="space-y-2.5">
      {trip.stops.length > 1 && <Route trip={trip} />}
      <p className="text-base font-medium text-muted-foreground">{t('kitchen.robot.loadingHint')}</p>
      <ul className="space-y-2">
        {[...trip.slots]
          .sort((a, b) => a.tray - b.tray)
          .map((s) => {
            const on = ticked.has(s.tray)
            return (
              <li key={s.tray}>
                <button
                  type="button"
                  disabled={confirmed}
                  aria-pressed={on}
                  onClick={() =>
                    setTicked((prev) => {
                      const next = new Set(prev)
                      if (on) next.delete(s.tray)
                      else next.add(s.tray)
                      return next
                    })
                  }
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                    on ? 'bg-status-ready/12' : 'bg-muted/60 active:bg-muted',
                  )}
                >
                  <span className="tabular grid size-11 shrink-0 place-items-center rounded-lg bg-card text-xl font-bold ring-1 ring-border">
                    {s.tray}
                  </span>
                  <span className="min-w-0 flex-1 text-lg leading-tight">
                    <span className="tabular font-bold">#{s.order_number}</span>
                    <span className="ml-2 font-medium">{t('kitchen.table', { number: tableOf(s.stop_id) })}</span>
                  </span>
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-full ring-2',
                      on ? 'bg-status-ready text-white ring-status-ready' : 'ring-border',
                    )}
                  >
                    {on && <Check className="size-5" strokeWidth={3} />}
                  </span>
                </button>
              </li>
            )
          })}
      </ul>
      <Button
        className="h-16 w-full rounded-xl bg-status-ready text-xl font-semibold text-white hover:bg-status-ready/90"
        disabled={!all || !canMove || busy}
        onClick={() => onSend(confirmed)}
      >
        {busy && <Loader2 className="size-6 animate-spin" />}
        {t(confirmed ? 'kitchen.robot.send' : 'kitchen.robot.confirmAndSend')}
      </Button>
    </div>
  )
}

const stopTone: Record<StopStatus, string> = {
  pending: 'text-muted-foreground',
  starting: 'text-foreground',
  moving: 'text-foreground',
  arrived: 'text-status-new',
  done: 'text-status-ready',
  failed: 'text-status-late',
}

function TripProgress({ trip, now }: { trip: Trip; now: number }) {
  const { t } = useTranslation()
  return (
    <ol className="space-y-1.5">
      {trip.stops.map((s) => {
        const current = trip.status === 'delivering' && trip.current_stop === s.position
        const trays = trip.slots.filter((sl) => sl.stop_id === s.id).map((sl) => sl.tray)
        return (
          <li
            key={s.id}
            className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5', current ? 'bg-status-new/12 ring-2 ring-status-new' : 'bg-muted/60')}
          >
            <MapPin className={cn('size-6 shrink-0', stopTone[s.status])} />
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-tight font-semibold">{t('kitchen.table', { number: s.table.number })}</span>
              <span className={cn('block text-base', stopTone[s.status])}>
                <StopLabel stop={s} now={now} />
              </span>
            </span>
            <span className="tabular text-base text-muted-foreground">{t('kitchen.robot.trayList', { trays: trays.join(', ') })}</span>
          </li>
        )
      })}
      {trip.status === 'returning' && (
        <li className="flex items-center gap-3 rounded-xl bg-status-new/12 px-3 py-2.5 ring-2 ring-status-new">
          <Home className="size-6 shrink-0" />
          <span className="text-lg font-semibold">{t('kitchen.robot.returning')}</span>
        </li>
      )}
    </ol>
  )
}

function StopLabel({ stop, now }: { stop: TripStop; now: number }) {
  const { t } = useTranslation()
  if (stop.status === 'arrived' && stop.arrived_at) {
    const s = Math.max(0, Math.floor((now - Date.parse(stop.arrived_at)) / 1000))
    return <>{t('kitchen.robot.stop.waiting', { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` })}</>
  }
  return <>{t(`kitchen.robot.stop.${stop.status}`)}</>
}

function LastTrip({ trip }: { trip: Trip }) {
  const { t } = useTranslation()
  const delivered = trip.slots.filter((s) => s.order_status === 'delivered' || s.order_status === 'closed').length
  const bad = trip.status === 'failed' || trip.status === 'cancelled' || delivered < trip.slots.length
  return (
    <p className={cn('rounded-xl px-3 py-2.5 text-base', bad ? 'bg-status-late/12' : 'bg-status-ready/12')}>
      <span className="font-semibold">{t(`kitchen.robot.last.${trip.status}` as 'kitchen.robot.last.completed')}</span>
      <span className="ml-2 tabular">{t('kitchen.robot.last.delivered', { done: delivered, total: trip.slots.length })}</span>
      {trip.failure && <span className="mt-1 block text-muted-foreground">{trip.failure}</span>}
    </p>
  )
}

/**
 * The order the robot visits the tables in. The server proposes
 * nearest-first; the cook can move a table earlier or later before sending.
 */
function Route({ trip }: { trip: Trip }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const stops = [...trip.stops].sort((a, b) => a.position - b.position)
  const move = useMutation({
    mutationFn: (ids: string[]) => kitchenApi.reorderStops(trip.id, ids),
    onSuccess: (tr) => qc.setQueryData<Trip[]>(robotKeys.trips, (list) => list && upsertTrip(list, tr)),
    onError: () => toast.error(t('kitchen.robot.routeFailed')),
  })
  const swap = (i: number, j: number) => {
    const ids = stops.map((s) => s.id)
    ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
    move.mutate(ids)
  }
  return (
    <div className="space-y-1.5">
      <p className="text-base font-medium text-muted-foreground">{t('kitchen.robot.route')}</p>
      <ol className="space-y-1.5">
        {stops.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2 rounded-xl bg-muted/60 py-1 pr-1 pl-3">
            <span className="tabular grid size-8 shrink-0 place-items-center rounded-full bg-card text-base font-bold ring-1 ring-border">{i + 1}</span>
            <span className="flex-1 text-lg font-semibold">{t('kitchen.table', { number: s.table.number })}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={t('kitchen.robot.earlier', { number: s.table.number })}
              disabled={i === 0 || move.isPending}
              onClick={() => swap(i, i - 1)}
            >
              <ArrowUp className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={t('kitchen.robot.later', { number: s.table.number })}
              disabled={i === stops.length - 1 || move.isPending}
              onClick={() => swap(i, i + 1)}
            >
              <ArrowDown className="size-5" />
            </Button>
          </li>
        ))}
      </ol>
    </div>
  )
}
