import { Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Order } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import type { BoardStatus } from '../use-board'
import { OrderCard } from './order-card'

type Props = {
  status: BoardStatus
  orders: Order[]
  locale: string
  now: number
  thresholds: { warn_minutes: number; late_minutes: number }
}

const accent: Record<BoardStatus, string> = {
  new: 'bg-status-new',
  cooking: 'bg-status-waiting',
  ready: 'bg-status-ready',
}

export function BoardColumn({ status, orders, locale, now, thresholds }: Props) {
  const { t } = useTranslation()
  return (
    <section className="flex min-h-0 flex-col rounded-2xl bg-muted/50">
      <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h2 className="flex min-w-0 items-center gap-3 text-[clamp(1rem,1.25vw,1.35rem)] font-semibold">
          <span className={cn('size-3 shrink-0 rounded-full', accent[status])} />
          <span className="truncate">{t(`kitchen.columns.${status}`)}</span>
        </h2>
        <span className="tabular grid h-9 min-w-9 shrink-0 place-items-center rounded-full bg-card px-2.5 text-lg font-bold ring-1 ring-border">
          {orders.length}
        </span>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pb-3">
        {orders.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-base text-muted-foreground">
            <Inbox className="size-7 opacity-60" strokeWidth={1.5} />
            {t(`kitchen.empty.${status}`)}
          </div>
        ) : (
          orders.map((o) => <OrderCard key={o.id} order={o} locale={locale} now={now} thresholds={thresholds} />)
        )}
      </div>
    </section>
  )
}
