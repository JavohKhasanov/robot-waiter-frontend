import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, ChefHat, Hand, Home, Loader2, Navigation, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api/client'
import { guestApi } from '@/lib/api/guest'
import type { GuestRobot, RobotTrip, TrayCheck } from '@/lib/api/types'
import { useTick } from '@/hooks/use-tick'
import { cn } from '@/lib/utils'
import { LanguageSwitch } from './components/guest-header'
import { robotKey } from './use-robot'

type Props = {
  trip: RobotTrip
  handoverSeconds: number
  /** The language switch needs the guest context; off without a table. */
  languages: boolean
}

/**
 * The robot's screen while it delivers. The menu is closed: on the way it
 * says where it is going; at a table it shows which tray is the guest's
 * and refuses the others loudly (no locks on this robot, TZ 5.1.4).
 */
export function DeliveryScreen({ trip, handoverSeconds, languages }: Props) {
  const stop = trip.stop
  const now = useTick()
  // "Enjoy your meal" stays up a moment even if the robot moves on at once.
  const [servedAt, setServedAt] = useState(0)
  let view: UnderwayView | 'arrived'
  if (now - servedAt < 3_000) view = 'served'
  else if (trip.status === 'loading') view = 'loading'
  else if (trip.status === 'returning' || !stop) view = 'returning'
  else if (stop.status === 'arrived') view = 'arrived'
  else if (stop.status === 'done') view = 'served'
  else view = 'moving'

  return (
    <div className="relative h-dvh overflow-hidden bg-background">
      {languages && <LanguageSwitch className="absolute top-6 right-6 z-10" />}
      <AnimatePresence mode="wait">
        <motion.div
          key={view === 'arrived' || view === 'moving' ? `${view}:${stop?.id}` : view}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          className="h-full"
        >
          {view === 'arrived' ? (
            <Handover trip={trip} handoverSeconds={handoverSeconds} onServed={() => setServedAt(Date.now())} />
          ) : (
            <Underway view={view} trip={trip} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

type UnderwayView = 'loading' | 'moving' | 'served' | 'returning'
const underwayIcon = { loading: ChefHat, moving: Navigation, served: Check, returning: Home }

function Underway({ view, trip }: { view: UnderwayView; trip: RobotTrip }) {
  const { t } = useTranslation()
  const Icon = underwayIcon[view]
  return (
    <div className="grid h-full place-items-center p-10">
      <div className="flex flex-col items-center gap-8 text-center">
        <span
          className={cn(
            // margin keeps the pulsing halo clear of the text
            'relative my-10 grid size-36 place-items-center rounded-full',
            view === 'served' ? 'bg-status-ready text-white' : 'bg-brand-soft text-brand-soft-foreground',
          )}
        >
          {view === 'moving' && <span className="absolute inset-0 animate-ping rounded-full bg-brand/15 [animation-duration:2s]" />}
          <Icon className="size-16" strokeWidth={1.5} />
        </span>
        <div className="space-y-3">
          <p className="text-[1.6rem] text-muted-foreground">{t(`guest.delivery.${view}.label`)}</p>
          <h1 className="text-[clamp(3rem,7vw,5.5rem)] leading-none font-bold tracking-[-0.03em]">
            {view === 'moving' && trip.stop ? t('guest.table', { number: trip.stop.table.number }) : t(`guest.delivery.${view}.title`)}
          </h1>
          <p className="text-[1.4rem] text-muted-foreground">{t(`guest.delivery.${view}.body`)}</p>
        </div>
        {view === 'moving' && trip.stops > 1 && trip.stop && (
          <div className="flex gap-2.5" aria-label={t('guest.delivery.stopOf', { n: trip.stop.position + 1, total: trip.stops })}>
            {Array.from({ length: trip.stops }, (_, i) => (
              <span key={i} className={cn('h-2.5 w-10 rounded-full', i <= trip.stop!.position ? 'bg-brand' : 'bg-muted')} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Handover({ trip, handoverSeconds, onServed }: { trip: RobotTrip; handoverSeconds: number; onServed: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const stop = trip.stop!
  const now = useTick()
  const [wrong, setWrong] = useState<TrayCheck | null>(null)

  const mine = trip.trays.filter((tr) => tr.here)
  const left = stop.arrived_at ? Math.max(0, handoverSeconds - Math.floor((now - Date.parse(stop.arrived_at)) / 1000)) : handoverSeconds

  const check = useMutation({
    mutationFn: (tray: number) => guestApi.checkTray(tray),
    onSuccess: (res) => {
      if (res.correct) toast.success(t('guest.delivery.tray.confirmed', { tray: res.tray }))
      else setWrong(res)
    },
    onError: () => toast.error(t('guest.delivery.failed')),
  })
  const done = useMutation({
    mutationFn: () => guestApi.handover(stop.id),
    onSuccess: (res) => {
      onServed()
      qc.setQueryData<GuestRobot>(robotKey, res)
    },
    onError: (err) => {
      // The robot already moved on (timeout, or another tap won the race).
      if (err instanceof ApiError && err.status === 409) void qc.invalidateQueries({ queryKey: robotKey })
      else toast.error(t('guest.delivery.failed'))
    },
  })

  useEffect(() => {
    if (!wrong) return
    const id = window.setTimeout(() => setWrong(null), 6_000)
    return () => window.clearTimeout(id)
  }, [wrong])

  return (
    <div className="grid h-full grid-cols-[1fr_min(30rem,40vw)] gap-10 p-10 pt-24">
      <div className="flex min-h-0 flex-col justify-center gap-8">
        <div className="space-y-4">
          <p className="text-[1.6rem] font-medium text-status-ready">{t('guest.table', { number: stop.table.number })}</p>
          <h1 className="text-[clamp(2.8rem,5.5vw,4.5rem)] leading-[1.05] font-bold tracking-[-0.03em]">{t('guest.delivery.arrived.title')}</h1>
          <p className="max-w-[34ch] text-[1.5rem] leading-snug text-muted-foreground">
            {t('guest.delivery.arrived.body', { count: mine.length, trays: mine.map((m) => m.tray).join(', ') })}
          </p>
        </div>

        <div className="space-y-3">
          <Button
            className="h-24 w-full max-w-xl rounded-3xl bg-status-ready text-[1.75rem] font-semibold text-white hover:bg-status-ready/90"
            disabled={done.isPending}
            onClick={() => done.mutate()}
          >
            {done.isPending ? <Loader2 className="size-8 animate-spin" /> : <Hand className="size-8" />}
            {t('guest.delivery.arrived.took')}
          </Button>
          <div className="max-w-xl space-y-1.5">
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-status-ready transition-[width] duration-1000 ease-linear" style={{ width: `${(left / handoverSeconds) * 100}%` }} />
            </div>
            <p className="tabular text-base text-muted-foreground">{t('guest.delivery.arrived.leavesIn', { seconds: left })}</p>
          </div>
        </div>
      </div>

      <ol aria-label={t('guest.delivery.trays')} className="flex min-h-0 flex-col gap-3">
        {trip.trays.map((tr) => (
          <li key={tr.tray} className="flex min-h-0 flex-1">
            <button
              type="button"
              disabled={!tr.occupied || check.isPending}
              onClick={() => check.mutate(tr.tray)}
              className={cn(
                'flex w-full items-center gap-5 rounded-3xl px-6 text-left transition-transform active:scale-[0.98]',
                tr.here && 'bg-status-ready text-white shadow-lg shadow-status-ready/25',
                tr.occupied && !tr.here && 'bg-muted text-muted-foreground',
                !tr.occupied && 'border-2 border-dashed border-border text-muted-foreground',
              )}
            >
              <span className={cn('tabular grid size-16 shrink-0 place-items-center rounded-2xl text-[1.9rem] font-bold', tr.here ? 'bg-white/20' : 'bg-card')}>
                {tr.tray}
              </span>
              <span className="min-w-0">
                <span className="block text-[1.5rem] leading-tight font-semibold">
                  {tr.here ? t('guest.delivery.tray.yours') : tr.occupied ? t('guest.delivery.tray.other') : t('guest.delivery.tray.empty')}
                </span>
                {tr.here && tr.order_number && (
                  <span className="tabular mt-1 block text-lg opacity-90">{t('guest.order.title', { number: tr.order_number })}</span>
                )}
              </span>
              {tr.here && <Check className="ml-auto size-10 shrink-0" strokeWidth={2.5} />}
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence>
        {wrong && (
          <motion.div
            role="alert"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-status-late p-10 text-white"
            onClick={() => setWrong(null)}
          >
            <div className="flex max-w-3xl flex-col items-center gap-8 text-center">
              <span className="grid size-36 place-items-center rounded-full bg-white/20">
                <X className="size-20" strokeWidth={2.5} />
              </span>
              <h2 className="text-[clamp(2.6rem,5vw,4.2rem)] leading-tight font-bold">{t('guest.delivery.wrong.title')}</h2>
              <p className="text-[1.6rem] leading-snug">
                {t('guest.delivery.wrong.body', { tray: wrong.tray, table: wrong.table_number, mine: mine.map((m) => m.tray).join(', ') })}
              </p>
              <Button variant="secondary" className="h-20 rounded-2xl px-12 text-[1.4rem] font-semibold" onClick={() => setWrong(null)}>
                {t('guest.delivery.wrong.ok')}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
