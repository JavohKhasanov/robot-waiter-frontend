import { useQuery } from '@tanstack/react-query'
import { Bot } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'
import { kitchenApi } from '@/lib/api/kitchen'
import { HALL_STATUSES, hallTone } from '@/lib/hall'
import { pick } from '@/lib/i18n/pick'
import { cn } from '@/lib/utils'

export const hallKey = ['kitchen', 'hall'] as const

type Props = { locale: string; now: number }

/**
 * The hall at a glance: every table coloured by what it waits for, read
 * from across the kitchen. Order and trip messages refresh it (use-board).
 */
export function HallView({ locale, now }: Props) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: hallKey, queryFn: ({ signal }) => kitchenApi.hall(signal), refetchInterval: 15_000 })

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
        {tables.map((tb) => {
          const tone = hallTone[tb.status]
          const minutes = tb.since ? Math.max(0, Math.floor((now - Date.parse(tb.since)) / 60_000)) : null
          return (
            <li key={tb.id} className={cn('relative flex min-h-40 flex-col gap-3 overflow-hidden rounded-2xl p-5 pl-7 ring-1 ring-border', tone.tint)}>
              <span aria-hidden className={cn('absolute inset-y-0 left-0 w-2', tone.bar)} />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="tabular text-[2.6rem] leading-none font-bold tracking-[-0.02em]">{tb.number}</p>
                  <p className="mt-1 text-lg text-muted-foreground">{pick(tb.name, locale, locale)}</p>
                </div>
                {minutes != null && <span className="tabular text-xl font-semibold text-muted-foreground">{t('hall.minutes', { count: minutes })}</span>}
              </div>
              <span className={cn('self-start rounded-full px-3 py-1 text-base font-semibold', tone.chip)}>{t(`hall.status.${tb.status}`)}</span>
              {(tb.orders.length > 0 || tb.robot) && (
                <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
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
            </li>
          )
        })}
      </ol>
    </div>
  )
}
