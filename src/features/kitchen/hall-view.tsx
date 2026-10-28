import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BatteryMedium, Bot, Loader2, Navigation, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/lib/api/client'
import { kitchenApi } from '@/lib/api/kitchen'
import type { HallTable } from '@/lib/api/types'
import { HALL_STATUSES, hallTone } from '@/lib/hall'
import { pick } from '@/lib/i18n/pick'
import { cn } from '@/lib/utils'
import { robotKeys, useRobots } from './use-robots'

export const hallKey = ['kitchen', 'hall'] as const

const callErrors = ['robot_busy', 'robot_on_call', 'table_has_call', 'table_has_no_point', 'robot_fault']

type Props = { locale: string; now: number }

/**
 * The hall at a glance: every table coloured by what it waits for, read
 * from across the kitchen. Staff send a robot to a table from here, or
 * cancel a guest's call. Order, trip and call messages refresh it.
 */
export function HallView({ locale, now }: Props) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: hallKey, queryFn: ({ signal }) => kitchenApi.hall(signal), refetchInterval: 15_000 })
  const [sendTo, setSendTo] = useState<HallTable | null>(null)

  if (q.isPending) return <Skeleton className="m-4 rounded-2xl" />
  if (!q.data) return <p className="m-4 rounded-2xl bg-status-late p-6 text-xl font-medium text-white">{t('hall.loadError')}</p>
  const tables = q.data.tables
  if (tables.length === 0) return <p className="m-4 rounded-2xl bg-muted p-8 text-xl">{t('hall.empty')}</p>

  return (
    <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4">
      <ul aria-label={t('hall.title')} className="flex flex-wrap gap-x-6 gap-y-2 text-lg">
        {HALL_STATUSES.map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span className={cn('size-3.5 rounded-full', hallTone[s].dot)} />
            {t(`hall.status.${s}`)}
            <span className="tabular text-muted-foreground">{tables.filter((tb) => tb.status === s).length}</span>
          </li>
        ))}
      </ul>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
        {tables.map((tb) => (
          <TableCard key={tb.id} table={tb} locale={locale} now={now} onSend={() => setSendTo(tb)} />
        ))}
      </ol>
      {sendTo && <SendDialog table={sendTo} onClose={() => setSendTo(null)} />}
    </div>
  )
}

function TableCard({ table: tb, locale, now, onSend }: { table: HallTable; locale: string; now: number; onSend: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const tone = hallTone[tb.status]
  const minutes = tb.since ? Math.max(0, Math.floor((now - Date.parse(tb.since)) / 60_000)) : null
  const cancel = useMutation({
    mutationFn: (id: string) => kitchenApi.cancelCall(id),
    onSuccess: () => toast.success(t('hall.cancelled')),
    onError: (e) => toast.error(t('kitchen.failed', { message: e.message })),
    onSettled: () => void qc.invalidateQueries({ queryKey: hallKey }),
  })

  return (
    <li className={cn('relative flex min-h-44 flex-col gap-3 overflow-hidden rounded-2xl p-5 pl-7 ring-1 ring-border', tone.tint)}>
      <span aria-hidden className={cn('absolute inset-y-0 left-0 w-2', tone.bar)} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="tabular text-[2.6rem] leading-none font-bold tracking-[-0.02em]">{tb.number}</p>
          <p className="mt-1 text-lg text-muted-foreground">{pick(tb.name, locale, locale)}</p>
        </div>
        {minutes != null && <span className="tabular text-xl font-semibold text-muted-foreground">{t('hall.minutes', { count: minutes })}</span>}
      </div>
      <p className="flex flex-wrap items-center gap-2">
        <span className={cn('rounded-full px-3 py-1 text-base font-semibold', tone.chip)}>{t(`hall.status.${tb.status}`)}</span>
        {tb.call && <span className="text-base text-muted-foreground">{t(`hall.call.${tb.call.status}` as 'hall.call.sent')}</span>}
      </p>
      {(tb.orders.length > 0 || tb.robot) && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
          {tb.orders.map((o) => (
            <span key={o.id} className="tabular font-semibold">
              #{o.number}
            </span>
          ))}
          {tb.robot && (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Bot className="size-5" />
              {tb.robot}
            </span>
          )}
        </p>
      )}
      <div className="mt-auto">
        {tb.call ? (
          <Button variant="outline" className="h-11 rounded-xl text-base" disabled={cancel.isPending} onClick={() => cancel.mutate(tb.call!.id)}>
            {cancel.isPending ? <Loader2 className="animate-spin" /> : <X />}
            {t('hall.cancelCall')}
          </Button>
        ) : (
          tb.status !== 'delivering' && (
            <Button variant="outline" className="h-11 rounded-xl text-base" onClick={onSend}>
              <Navigation />
              {t('hall.send')}
            </Button>
          )
        )}
      </div>
    </li>
  )
}

/** Picks the robot to send; the server refuses one that is busy or faulty. */
function SendDialog({ table, onClose }: { table: HallTable; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const robots = useRobots()
  const free = (robots.data ?? []).filter((r) => r.online && r.faults.length === 0 && r.ready)
  const send = useMutation({
    mutationFn: (robotId: string) => kitchenApi.sendToTable(robotId, table.id),
    onSuccess: (call) => {
      toast.success(t('hall.sent', { robot: call.robot ?? '', number: table.number }))
      onClose()
    },
    onError: (e) => {
      const known = e instanceof ApiError && callErrors.includes(e.code)
      toast.error(known ? t(`kitchen.robot.errors.${(e as ApiError).code}` as 'kitchen.robot.errors.robot_busy') : t('kitchen.failed', { message: e.message }))
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: hallKey })
      void qc.invalidateQueries({ queryKey: robotKeys.robots })
    },
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl">{t('hall.sendTitle', { number: table.number })}</DialogTitle>
        </DialogHeader>
        {free.length === 0 ? (
          <p className="rounded-xl bg-muted p-5 text-lg">{t('hall.sendNone')}</p>
        ) : (
          <ul className="space-y-2">
            {free.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  disabled={send.isPending}
                  onClick={() => send.mutate(r.id)}
                  className="flex w-full items-center gap-4 rounded-xl p-4 text-left ring-1 ring-border transition-colors hover:bg-muted disabled:opacity-60"
                >
                  <Bot className="size-7 shrink-0" />
                  <span className="flex-1 text-xl font-semibold">{r.name}</span>
                  {r.battery_pct != null && (
                    <span className="tabular inline-flex items-center gap-1 text-lg text-muted-foreground">
                      <BatteryMedium className="size-5" />
                      {r.battery_pct}%
                    </span>
                  )}
                  {send.isPending && send.variables === r.id && <Loader2 className="size-6 animate-spin" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
