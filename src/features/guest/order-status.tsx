import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Check, CircleX, SearchX } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/lib/api/client'
import { guestApi } from '@/lib/api/guest'
import type { Order, OrderStatus } from '@/lib/api/types'
import { isOrderMessage, newer } from '@/lib/orders'
import { useRealtime } from '@/lib/realtime/socket'
import { cn } from '@/lib/utils'
import { useDevice } from '@/stores/device'
import { Price } from './components/price'
import { useGuest } from './guest-context'

const STEPS = ['new', 'accepted', 'cooking', 'ready', 'delivering'] as const
type Headline = 'new' | 'accepted' | 'cooking' | 'ready' | 'delivering' | 'delivered' | 'cancelled'

/** Index of the step the order is on; STEPS.length when it is all done. */
function stepOf(s: OrderStatus): number {
  switch (s) {
    case 'new':
      return 0
    case 'accepted':
      return 1
    case 'cooking':
      return 2
    case 'ready':
      return 3
    case 'loaded':
    case 'delivering':
    case 'at_table':
      return 4
    default:
      return STEPS.length
  }
}

function headlineOf(s: OrderStatus): Headline {
  if (s === 'cancelled') return 'cancelled'
  if (s === 'delivered' || s === 'closed' || s === 'not_received') return 'delivered'
  return STEPS[Math.min(stepOf(s), STEPS.length - 1)]!
}

/** Live status of one order, shown after sending (TZ 5.1.3). */
export function OrderStatusScreen({ orderId }: { orderId: string }) {
  const qc = useQueryClient()
  const key = ['guest', 'order', orderId] as const
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => guestApi.order(orderId, signal),
    refetchInterval: 15_000,
  })
  useRealtime(
    [`guest:${orderId}`],
    (m) => {
      if (isOrderMessage(m.type) && m.data) qc.setQueryData<Order>(key, (cur) => newer(cur, m.data as Order))
    },
    () => void qc.invalidateQueries({ queryKey: key }),
    async () => ({ device_key: useDevice.getState().deviceKey ?? '' }),
  )

  if (query.isPending) {
    return (
      <div className="grid h-full grid-cols-[1fr_var(--cart-w)]">
        <div className="space-y-6 p-12">
          <Skeleton className="h-24 w-96" />
          <Skeleton className="h-10 w-[32rem]" />
          <Skeleton className="h-24 w-full max-w-4xl" />
        </div>
        <div className="border-l bg-card" />
      </div>
    )
  }
  if (query.isError && !query.data) {
    const missing = query.error instanceof ApiError && query.error.status === 404
    return <NotFound missing={missing} />
  }
  return <StatusView order={query.data!} />
}

function StatusView({ order }: { order: Order }) {
  const { t } = useTranslation()
  const { loc } = useGuest()
  const navigate = useNavigate()
  const step = stepOf(order.status)
  const headline = headlineOf(order.status)
  const cancelled = order.status === 'cancelled'

  return (
    <div className="grid h-full min-h-0 grid-cols-[1fr_var(--cart-w)]">
      <section className="flex min-h-0 flex-col justify-center gap-10 overflow-y-auto px-14 py-10">
        <div className="space-y-4">
          <p className="text-xl font-medium text-muted-foreground">
            {t('guest.table', { number: order.table.number })}, {loc.text(order.table.name)}
          </p>
          <div className="tabular text-[7rem] leading-[0.9] font-bold tracking-[-0.04em]">#{order.number}</div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={headline}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl space-y-2"
            >
              <h1 className={cn('text-[2.6rem] leading-tight font-semibold tracking-[-0.02em] text-balance', cancelled && 'text-destructive')}>
                {t(`guest.order.headline.${headline}`)}
              </h1>
              <p className="text-xl text-muted-foreground">{t(`guest.order.body.${headline}`)}</p>
              {cancelled && order.cancel_reason && (
                <p className="text-xl">{t('guest.order.reason', { reason: order.cancel_reason })}</p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {cancelled ? (
          <div className="flex items-center gap-3 text-destructive">
            <CircleX className="size-8" />
          </div>
        ) : (
          <Progress step={step} />
        )}
      </section>

      <aside className="flex min-h-0 flex-col border-l bg-card">
        <h2 className="px-6 pt-6 pb-3 text-[1.6rem] font-semibold">{t('guest.cart.title')}</h2>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-6">
          {order.items.map((it) => (
            <li key={it.id} className="flex items-start gap-3 py-2.5">
              <span className="tabular w-9 shrink-0 text-lg text-muted-foreground">{it.quantity}×</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-medium">{loc.text(it.name)}</span>
                {it.note && <span className="block text-sm text-muted-foreground">{it.note}</span>}
              </span>
              <AnimatePresence initial={false}>
                {it.ready_at && !cancelled && (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-status-ready/15 px-2.5 py-1 text-sm font-semibold text-status-ready"
                  >
                    <Check className="size-4" strokeWidth={3} />
                    {t('guest.order.itemReady')}
                  </motion.span>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
        <footer className="space-y-4 border-t px-6 pt-4 pb-5">
          <div className="flex items-baseline justify-between">
            <span className="text-lg text-muted-foreground">{t('guest.cart.total')}</span>
            <Price minor={order.total} className="text-[2rem]" />
          </div>
          <Button className="h-16 w-full rounded-2xl text-xl font-semibold" onClick={() => void navigate({ to: '/guest' })}>
            {t('guest.order.newOrder')}
          </Button>
        </footer>
      </aside>
    </div>
  )
}

/** Five steps along one line; the line fills as the order moves. */
function Progress({ step }: { step: number }) {
  const { t } = useTranslation()
  const fill = Math.min(step, STEPS.length - 1) / (STEPS.length - 1)

  return (
    <ol className="relative grid max-w-4xl grid-cols-5" aria-label="progress">
      <span aria-hidden className="absolute top-7 right-[10%] left-[10%] h-1.5 rounded-full bg-muted" />
      <motion.span
        aria-hidden
        className="absolute top-7 left-[10%] h-1.5 origin-left rounded-full bg-brand"
        initial={false}
        animate={{ width: `${fill * 80}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 22 }}
      />
      {STEPS.map((s, i) => {
        const done = i < step
        const current = i === step
        return (
          <li key={s} className="relative flex flex-col items-center gap-3 text-center">
            <span
              className={cn(
                'relative grid size-[3.75rem] place-items-center rounded-full text-xl font-semibold transition-colors duration-300',
                done && 'bg-brand text-brand-foreground',
                current && 'bg-card text-brand ring-4 ring-brand',
                !done && !current && 'bg-muted text-muted-foreground',
              )}
            >
              {current && <span className="absolute inset-0 animate-ping rounded-full ring-4 ring-brand/40" />}
              {done ? <Check className="size-7" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn('text-lg font-medium', current ? 'text-foreground' : 'text-muted-foreground')}>
              {t(`guest.order.steps.${s}`)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function NotFound({ missing }: { missing: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <div className="grid h-full place-items-center p-10">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-muted text-muted-foreground">
          <SearchX className="size-11" strokeWidth={1.5} />
        </span>
        <h1 className="text-[2rem] font-semibold">{missing ? t('guest.order.notFound') : t('guest.menuError.title')}</h1>
        <Button className="h-16 rounded-2xl px-8 text-lg" onClick={() => void navigate({ to: '/guest' })}>
          {t('guest.order.newOrder')}
        </Button>
      </div>
    </div>
  )
}
