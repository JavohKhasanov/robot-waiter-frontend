import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { type Report, type ReportDay, adminApi, adminKeys } from '@/lib/api/admin'
import type { Currency } from '@/lib/api/types'
import { dayLabel, shortDay } from '@/lib/dates'
import { pick } from '@/lib/i18n/pick'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { PageHeader } from './admin-shell'
import { addDays } from './orders-page'

type Range = { preset: 'today' | '7' | '30' | 'custom'; from: string | null; to: string | null }

/** Business-day reports (TZ 5.3.5). */
export function ReportsPage() {
  const { t, i18n } = useTranslation()
  const [range, setRange] = useState<Range>({ preset: '7', from: null, to: null })
  const q = useQuery({
    queryKey: adminKeys.report(range.from, range.to),
    queryFn: ({ signal }) => adminApi.report(range.from, range.to, signal),
    placeholderData: keepPreviousData,
  })
  const rep = q.data
  const preset = (p: Range['preset']) => {
    if (!rep) return
    const today = rep.today
    const back = p === 'today' ? 0 : p === '7' ? 6 : 29
    setRange({ preset: p, from: addDays(today, -back), to: today })
  }

  return (
    <>
      <PageHeader title={t('admin.reports.title')} description={t('admin.reports.description')} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="radiogroup" className="flex gap-1.5">
          {(['today', '7', '30'] as const).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={range.preset === p}
              onClick={() => preset(p)}
              className={cn(
                'rounded-full px-3 py-1 text-sm ring-1',
                range.preset === p ? 'bg-foreground text-background ring-foreground' : 'ring-border hover:bg-muted',
              )}
            >
              {t(`admin.reports.presets.${p}`)}
            </button>
          ))}
        </div>
        {rep && (
          <div className="flex items-center gap-2 text-sm">
            <Input
              type="date"
              className="w-40"
              value={rep.from}
              max={rep.to}
              aria-label={t('admin.reports.from')}
              onChange={(e) => e.target.value && setRange({ preset: 'custom', from: e.target.value, to: rep.to })}
            />
            <span className="text-muted-foreground">—</span>
            <Input
              type="date"
              className="w-40"
              value={rep.to}
              min={rep.from}
              max={rep.today}
              aria-label={t('admin.reports.to')}
              onChange={(e) => e.target.value && setRange({ preset: 'custom', from: rep.from, to: e.target.value })}
            />
          </div>
        )}
        {q.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>
      {q.error && <p className="mb-4 text-sm text-destructive">{(q.error as Error).message}</p>}
      {!rep ? <Skeleton className="h-96 rounded-lg" /> : <ReportBody rep={rep} locale={i18n.language} />}
    </>
  )
}

function ReportBody({ rep, locale }: { rep: Report; locale: string }) {
  const { t } = useTranslation()
  const dur = useDuration()
  const days = useMemo(() => fillDays(rep), [rep])
  const tot = rep.total
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label={t('admin.reports.orders')} value={String(tot.orders)} sub={t('admin.reports.cancelledN', { count: tot.cancelled })} />
        <Stat label={t('admin.reports.revenue')} value={formatMoney(tot.revenue, rep.currency, locale)} />
        <Stat label={t('admin.reports.avgCook')} value={dur(tot.avg_cook_seconds)} sub={t('admin.reports.avgCookHint')} />
        <Stat label={t('admin.reports.avgDelivery')} value={dur(tot.avg_delivery_seconds)} sub={t('admin.reports.avgDeliveryHint')} />
        <Stat
          label={t('admin.reports.notReceived')}
          value={String(tot.not_received)}
          sub={t('admin.reports.deliveredN', { count: tot.delivered })}
          alert={tot.not_received > 0}
        />
      </div>

      {days.length > 1 && (
        <section className="rounded-lg bg-card p-5 ring-1 ring-border">
          <h2 className="font-semibold">{t('admin.reports.ordersPerDay')}</h2>
          <OrdersChart days={days} currency={rep.currency} locale={locale} />
        </section>
      )}

      <section className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
        <h2 className="px-4 pt-4 pb-2 font-semibold">{t('admin.reports.byDay')}</h2>
        <table className="w-full text-sm">
          <thead className="border-y text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">{t('admin.reports.date')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.orders')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.delivered')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.notReceived')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.cancelled')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.revenue')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.avgCook')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('admin.reports.avgDelivery')}</th>
            </tr>
          </thead>
          <tbody className="tabular divide-y">
            {rep.days.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
                  {t('admin.reports.noOrders')}
                </td>
              </tr>
            ) : (
              [...rep.days].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="px-4 py-2">{dayLabel(d.date!, locale)}</td>
                  <td className="px-4 py-2 text-right">{d.orders}</td>
                  <td className="px-4 py-2 text-right">{d.delivered}</td>
                  <td className={cn('px-4 py-2 text-right', d.not_received > 0 && 'font-semibold text-status-late')}>{d.not_received}</td>
                  <td className="px-4 py-2 text-right">{d.cancelled}</td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">{formatMoney(d.revenue, rep.currency, locale)}</td>
                  <td className="px-4 py-2 text-right">{dur(d.avg_cook_seconds)}</td>
                  <td className="px-4 py-2 text-right">{dur(d.avg_delivery_seconds)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg bg-card ring-1 ring-border">
          <h2 className="px-4 pt-4 pb-2 font-semibold">{t('admin.reports.topDishes')}</h2>
          {rep.dishes.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-muted-foreground">{t('admin.reports.noOrders')}</p>
          ) : (
            <ol className="divide-y border-t text-sm">
              {rep.dishes.map((d, i) => {
                const share = d.quantity / rep.dishes[0]!.quantity
                return (
                  <li key={d.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 px-4 py-2">
                    <span className="tabular text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate">{pick(d.name, locale, 'uz')}</span>
                      <span className="mt-1 block h-1.5 rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-chart-1" style={{ width: `${Math.max(4, share * 100)}%` }} />
                      </span>
                    </span>
                    <span className="tabular text-right">
                      {t('admin.reports.portions', { count: d.quantity })}
                      <span className="block text-xs text-muted-foreground">{formatMoney(d.revenue, rep.currency, locale)}</span>
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </section>
        <section className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
          <h2 className="px-4 pt-4 pb-2 font-semibold">{t('admin.reports.robots')}</h2>
          <table className="w-full text-sm">
            <thead className="border-y text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">{t('admin.reports.robot')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('admin.reports.trips')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('admin.reports.carried')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('admin.reports.failedTrips')}</th>
                <th className="px-4 py-2 text-right font-medium">{t('admin.reports.busy')}</th>
              </tr>
            </thead>
            <tbody className="tabular divide-y">
              {rep.robots.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2">{r.name}</td>
                  <td className="px-4 py-2 text-right">{r.trips}</td>
                  <td className="px-4 py-2 text-right">{r.orders}</td>
                  <td className={cn('px-4 py-2 text-right', r.failed > 0 && 'text-status-late')}>{r.failed}</td>
                  <td className="px-4 py-2 text-right">{dur(r.busy_seconds || null, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  )
}

function Stat({ label, value, sub, alert }: { label: string; value: string; sub?: string; alert?: boolean }) {
  return (
    <div className="rounded-lg bg-card p-4 ring-1 ring-border">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn('tabular mt-1 text-2xl font-semibold tracking-tight', alert && 'text-status-late')}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

/** Orders per business day: one series, so no legend; the title names it. */
function OrdersChart({ days, currency, locale }: { days: ReportDay[]; currency: Currency; locale: string }) {
  const { t } = useTranslation()
  const dur = useDuration()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, e!.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const height = 220
  const pad = { top: 12, right: 8, bottom: 26, left: 36 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom
  const max = niceMax(Math.max(1, ...days.map((d) => d.orders)))
  const ticks = [0, max / 2, max].filter((v) => Number.isInteger(v))
  const band = plotW / days.length
  const barW = Math.max(2, Math.min(24, band - 2)) // capped width; at least a 2px surface gap
  const y = (v: number) => pad.top + plotH - (v / max) * plotH
  const labelEvery = Math.ceil(days.length / Math.max(1, Math.floor(plotW / 44)))
  const hovered = hover != null ? days[hover] : null

  return (
    <div ref={box} className="relative mt-3">
      <svg width={width} height={height} role="img" aria-label={t('admin.reports.ordersPerDay')} onMouseLeave={() => setHover(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
            <text x={pad.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px]">
              {v}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const cx = pad.left + band * i + band / 2
          const h = y(0) - y(d.orders)
          return (
            <g key={d.date}>
              {d.orders > 0 && (
                <path d={columnPath(cx - barW / 2, y(d.orders), barW, h, 4)} className={cn('fill-chart-1', hover != null && hover !== i && 'opacity-55')} />
              )}
              {i % labelEvery === 0 && (
                <text x={cx} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                  {shortDay(d.date!)}
                </text>
              )}
              {/* The whole band is the hover target, wider than the bar. */}
              <rect x={pad.left + band * i} y={pad.top} width={band} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          )
        })}
      </svg>
      {hovered && hover != null && (
        <div
          className="pointer-events-none absolute z-10 min-w-40 rounded-md bg-popover px-3 py-2 text-xs shadow-md ring-1 ring-border"
          style={{
            left: Math.min(width - 170, Math.max(0, pad.left + band * hover + band / 2 - 80)),
            top: Math.max(0, y(hovered.orders) - 80),
          }}
        >
          <p className="font-medium">{dayLabel(hovered.date!, locale)}</p>
          <p className="tabular mt-1 flex justify-between gap-4">
            <span className="text-muted-foreground">{t('admin.reports.orders')}</span> {hovered.orders}
          </p>
          <p className="tabular flex justify-between gap-4">
            <span className="text-muted-foreground">{t('admin.reports.revenue')}</span> {formatMoney(hovered.revenue, currency, locale)}
          </p>
          <p className="tabular flex justify-between gap-4">
            <span className="text-muted-foreground">{t('admin.reports.avgCook')}</span> {dur(hovered.avg_cook_seconds)}
          </p>
        </div>
      )}
    </div>
  )
}

/** A column with rounded top corners and a square foot on the baseline. */
function columnPath(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`
}

/** A clean axis top: 1, 2, 4, 6, 8 or 10 times a power of ten, so the midpoint tick is whole too. */
function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v))
  for (const m of [1, 2, 4, 6, 8, 10]) if (m * p >= v) return m * p
  return 10 * p
}

/** Every day of the range, zero where nothing was ordered. */
function fillDays(rep: Report): ReportDay[] {
  const by = new Map(rep.days.map((d) => [d.date, d]))
  const out: ReportDay[] = []
  for (let d = rep.from; d <= rep.to; d = addDays(d, 1)) {
    out.push(
      by.get(d) ?? { date: d, orders: 0, cancelled: 0, delivered: 0, not_received: 0, revenue: 0, avg_cook_seconds: null, avg_delivery_seconds: null },
    )
    if (out.length > 400) break
  }
  return out
}

function useDuration() {
  const { t } = useTranslation()
  return (seconds: number | null, long = false) => {
    if (seconds == null) return '—'
    const s = Math.round(seconds)
    if (long && s >= 3600) return t('admin.reports.hm', { h: Math.floor(s / 3600), m: Math.round((s % 3600) / 60) })
    if (s < 60) return t('admin.reports.s', { s })
    return t('admin.reports.ms', { m: Math.floor(s / 60), s: s % 60 })
  }
}

