import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Loader2, MessageSquareText } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { type Delivery, type HistoryEntry, adminApi, adminKeys } from '@/lib/api/admin'
import type { Currency, Order, OrderStatus } from '@/lib/api/types'
import { pick } from '@/lib/i18n/pick'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { PageHeader } from './admin-shell'

/** Filters by outcome; each maps to the statuses it covers. */
const FILTERS: Record<string, OrderStatus[]> = {
  all: [],
  active: ['new', 'accepted', 'cooking', 'ready', 'loaded', 'delivering', 'at_table'],
  delivered: ['delivered', 'closed'],
  not_received: ['not_received'],
  cancelled: ['cancelled'],
}

/** A business day's orders (TZ 5.3.5) and each one's full story. */
export function OrdersPage() {
  const { t, i18n } = useTranslation()
  const [date, setDate] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState<string | null>(null)
  const q = useQuery({
    queryKey: adminKeys.orders(date, FILTERS[filter]!),
    queryFn: ({ signal }) => adminApi.orders(date, FILTERS[filter]!, signal),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })
  const day = q.data?.date ?? date ?? ''
  const shift = (days: number) => setDate(addDays(day, days))

  return (
    <>
      <PageHeader title={t('admin.orders.title')} description={t('admin.orders.description')} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" aria-label={t('admin.orders.prevDay')} disabled={!day} onClick={() => shift(-1)}>
            <ChevronLeft />
          </Button>
          <Input type="date" className="w-40" value={day} max={q.data?.today} onChange={(e) => setDate(e.target.value || null)} />
          <Button variant="outline" size="icon" aria-label={t('admin.orders.nextDay')} disabled={!day || day === q.data?.today} onClick={() => shift(1)}>
            <ChevronRight />
          </Button>
          {q.data && day !== q.data.today && (
            <Button variant="ghost" onClick={() => setDate(null)}>
              {t('admin.orders.today')}
            </Button>
          )}
        </div>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          {Object.keys(FILTERS).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                'rounded-full px-3 py-1 text-sm ring-1',
                filter === f ? 'bg-foreground text-background ring-foreground' : 'ring-border hover:bg-muted',
              )}
            >
              {t(`admin.orders.filters.${f}` as 'admin.orders.filters.all')}
            </button>
          ))}
        </div>
        {q.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      {!q.data ? (
        <Skeleton className="h-80 rounded-lg" />
      ) : q.data.orders.length === 0 ? (
        <p className="rounded-lg bg-card p-8 text-center text-muted-foreground ring-1 ring-border">{t('admin.orders.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">#</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.orders.time')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.orders.table')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.orders.items')}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t('admin.orders.total')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.orders.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {q.data.orders.map((o) => (
                <tr key={o.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setOpen(o.id)}>
                  <td className="tabular px-4 py-2.5 font-semibold">
                    <button type="button" className="underline-offset-4 hover:underline" onClick={() => setOpen(o.id)}>
                      {o.number}
                    </button>
                  </td>
                  <td className="tabular px-4 py-2.5 text-muted-foreground">{time(o.created_at, i18n.language)}</td>
                  <td className="px-4 py-2.5">{o.table.number}</td>
                  <td className="max-w-80 truncate px-4 py-2.5">
                    {o.items.map((it) => `${it.quantity}× ${pick(it.name, i18n.language, o.guest_locale)}`).join(', ')}
                  </td>
                  <td className="tabular px-4 py-2.5 text-right whitespace-nowrap">{formatMoney(o.total, q.data.currency, i18n.language)}</td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <OrderDialog id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

const badgeTone: Partial<Record<OrderStatus, string>> = {
  new: 'bg-status-new/15 text-foreground',
  ready: 'bg-status-ready/15 text-foreground',
  delivered: 'bg-status-ready/15 text-foreground',
  closed: 'bg-status-ready/15 text-foreground',
  not_received: 'bg-status-late/15 text-foreground',
  cancelled: 'bg-muted text-muted-foreground',
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation()
  return (
    <Badge variant="secondary" className={cn('font-medium', badgeTone[status as OrderStatus])}>
      {t(`admin.orders.statuses.${status}` as 'admin.orders.statuses.new', { defaultValue: status })}
    </Badge>
  )
}

function OrderDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const q = useQuery({ queryKey: adminKeys.order(id), queryFn: ({ signal }) => adminApi.order(id, signal) })
  const d = q.data
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {d ? t('admin.orders.titleOne', { number: d.order.number, table: d.order.table.number }) : t('admin.orders.title')}
            {d && <StatusBadge status={d.order.status} />}
          </DialogTitle>
        </DialogHeader>
        {!d ? (
          <Skeleton className="h-64 rounded-lg" />
        ) : (
          <div className="space-y-6">
            <Items order={d.order} currency={d.currency} locale={i18n.language} />
            <section>
              <h3 className="mb-2 text-sm font-semibold">{t('admin.orders.history')}</h3>
              <ol className="space-y-0">
                {d.history.map((h, i) => (
                  <HistoryRow key={i} h={h} last={i === d.history.length - 1} locale={i18n.language} />
                ))}
              </ol>
            </section>
            {d.deliveries.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t('admin.orders.delivery')}</h3>
                {d.deliveries.map((dl) => (
                  <DeliveryCard key={dl.trip_id} d={dl} locale={i18n.language} />
                ))}
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Items({ order, currency, locale }: { order: Order; currency: Currency; locale: string }) {
  const { t } = useTranslation()
  return (
    <section className="space-y-2">
      <ul className="divide-y rounded-lg ring-1 ring-border">
        {order.items.map((it) => (
          <li key={it.id} className="flex items-start justify-between gap-4 px-3 py-2 text-sm">
            <span>
              <span className="tabular font-medium">{it.quantity}×</span> {pick(it.name, locale, order.guest_locale)}
              {it.note && <span className="block text-muted-foreground">{it.note}</span>}
            </span>
            <span className="tabular whitespace-nowrap">{formatMoney(it.unit_price * it.quantity, currency, locale)}</span>
          </li>
        ))}
        <li className="flex justify-between px-3 py-2 text-sm font-semibold">
          <span>{t('admin.orders.total')}</span>
          <span className="tabular">{formatMoney(order.total, currency, locale)}</span>
        </li>
      </ul>
      {order.note && (
        <p className="flex gap-2 rounded-lg bg-status-waiting/15 px-3 py-2 text-sm">
          <MessageSquareText className="mt-0.5 size-4 shrink-0" /> {order.note}
        </p>
      )}
      {order.cancel_reason && <p className="text-sm text-muted-foreground">{t('admin.orders.cancelReason', { reason: order.cancel_reason })}</p>}
    </section>
  )
}

function HistoryRow({ h, last, locale }: { h: HistoryEntry; last: boolean; locale: string }) {
  const { t } = useTranslation()
  const who =
    h.actor_type === 'system'
      ? t('admin.orders.actors.system')
      : `${t(`admin.orders.actors.${h.actor_type}`)}${h.actor_name ? `: ${h.actor_name}` : ''}`
  return (
    <li className="relative flex gap-3 pb-3 pl-5 text-sm">
      <span className="absolute top-1.5 left-0 size-2.5 rounded-full bg-foreground/70" />
      {!last && <span className="absolute top-4 bottom-0 left-[4.5px] w-px bg-border" />}
      <span className="tabular w-14 shrink-0 text-muted-foreground">{time(h.at, locale, true)}</span>
      <span>
        <span className="font-medium">{t(`admin.orders.statuses.${h.to}` as 'admin.orders.statuses.new', { defaultValue: h.to })}</span>
        <span className="text-muted-foreground"> · {who}</span>
        {h.reason && <span className="block text-muted-foreground">{h.reason}</span>}
      </span>
    </li>
  )
}

function DeliveryCard({ d, locale }: { d: Delivery; locale: string }) {
  const { t } = useTranslation()
  const row = (label: string, at: string | null) =>
    at && (
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="tabular">{time(at, locale, true)}</dd>
      </div>
    )
  return (
    <div className="space-y-2 rounded-lg p-3 text-sm ring-1 ring-border">
      <p className="font-medium">
        {t('admin.orders.carried', { robot: d.robot, tray: d.tray })}
        <span className="ml-2 font-normal text-muted-foreground">
          {t(`admin.orders.trip.${d.trip_status}` as 'admin.orders.trip.completed', { defaultValue: d.trip_status })}
        </span>
      </p>
      <dl className="grid gap-1 sm:grid-cols-2 sm:gap-x-6">
        {row(t('admin.orders.dispatched'), d.dispatched_at)}
        {row(t('admin.orders.arrived'), d.arrived_at)}
        {row(t('admin.orders.handedOver'), d.done_at)}
        {row(t('admin.orders.tripEnded'), d.finished_at)}
      </dl>
      {d.attempts > 1 && <p className="text-muted-foreground">{t('admin.orders.attempts', { count: d.attempts })}</p>}
      {d.failure && <p className="text-status-late">{d.failure}</p>}
      {d.handovers.length > 0 && (
        <ul className="space-y-0.5">
          {d.handovers.map((h, i) => (
            <li key={i} className={cn(h.result !== 'success' && 'text-status-late')}>
              <span className="tabular text-muted-foreground">{time(h.at, locale, true)}</span>{' '}
              {t(`admin.orders.handover.${h.result}`, { tray: h.tray ?? '' })}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function time(iso: string, locale: string, seconds = false) {
  return new Date(iso).toLocaleTimeString(locale === 'en' ? 'en-GB' : locale, {
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' } : {}),
  })
}

/** "2026-10-27" plus n days, calendar arithmetic in UTC. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
