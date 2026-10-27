import { Check, Loader2, MessageSquareText, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { Order, OrderItem } from '@/lib/api/types'
import { pick } from '@/lib/i18n/pick'
import { cn } from '@/lib/utils'
import { useOrderAction } from '../use-board'
import { CancelDialog } from './cancel-dialog'

export type Urgency = 'fresh' | 'warn' | 'late'

type Props = {
  order: Order
  locale: string
  now: number
  thresholds: { warn_minutes: number; late_minutes: number }
}

/**
 * One order, readable from across the kitchen. Everything is a tap target;
 * nothing depends on hover. Colour says how long the guest has waited.
 */
export function OrderCard({ order, locale, now, thresholds }: Props) {
  const { t } = useTranslation()
  const action = useOrderAction()
  const [cancelOpen, setCancelOpen] = useState(false)

  const ageMs = Math.max(0, now - Date.parse(order.created_at))
  const minutes = ageMs / 60_000
  const urgency: Urgency =
    order.status === 'ready' ? 'fresh' : minutes >= thresholds.late_minutes ? 'late' : minutes >= thresholds.warn_minutes ? 'warn' : 'fresh'
  const done = order.items.filter((i) => i.ready_at).length
  // Dishes can be ticked from the start: a drink ready at once skips the
  // order straight to ready, and the server records the steps in between.
  const itemsTappable = order.status === 'new' || order.status === 'accepted' || order.status === 'cooking' || order.status === 'ready'
  const cooking = order.status === 'accepted' || order.status === 'cooking'
  const busy = action.isPending
  const cancellable = order.status === 'new' || order.status === 'accepted' || order.status === 'cooking'

  const toggleItem = (item: OrderItem) => {
    if (!itemsTappable || busy) return
    action.mutate({ kind: 'item', id: order.id, itemId: item.id, ready: !item.ready_at })
  }

  return (
    <motion.article
      layout="position"
      layoutId={order.id}
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      className={cn(
        'relative overflow-hidden rounded-2xl bg-card ring-1 ring-border',
        'before:absolute before:inset-y-0 before:left-0 before:w-2',
        order.status === 'new' && 'before:bg-status-new',
        order.status === 'ready' && 'before:bg-status-ready',
        order.status !== 'new' && order.status !== 'ready' && urgency === 'fresh' && 'before:bg-border',
        urgency === 'warn' && 'before:bg-status-waiting',
        urgency === 'late' && 'ring-2 ring-status-late before:bg-status-late',
      )}
    >
      {order.status === 'new' && (
        <span aria-hidden className="pointer-events-none absolute inset-0 animate-pulse rounded-2xl ring-2 ring-status-new" />
      )}

      <div className="space-y-3 py-4 pr-3 pl-5">
        {/* Wraps rather than overlaps when the column is narrow. */}
        <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <div className="min-w-0">
            <div className="tabular text-[clamp(1.6rem,2.1vw,2.2rem)] leading-none font-bold tracking-[-0.02em]">#{order.number}</div>
            <div className="mt-1.5 text-lg font-semibold">
              {t('kitchen.table', { number: order.table.number })}
              <span className="ml-2 font-normal text-muted-foreground">{pick(order.table.name, locale, 'uz')}</span>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <Elapsed ms={ageMs} urgency={urgency} />
            {cooking && (
              <div className="tabular mt-1 text-sm text-muted-foreground">{t('kitchen.itemsReady', { done, total: order.items.length })}</div>
            )}
          </div>
        </header>

        <ul className="space-y-1.5">
          {order.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={!itemsTappable || busy}
                onClick={() => toggleItem(item)}
                className={cn(
                  'flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors',
                  itemsTappable && 'bg-muted/60 active:bg-muted',
                  item.ready_at && 'bg-status-ready/12',
                  !itemsTappable && 'cursor-default',
                )}
              >
                <span className="tabular w-9 shrink-0 text-[clamp(1rem,1.3vw,1.35rem)] leading-tight font-bold">{item.quantity}×</span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'block text-[clamp(0.95rem,1.15vw,1.2rem)] leading-tight font-semibold break-words',
                      item.ready_at && 'text-muted-foreground line-through decoration-2',
                    )}
                  >
                    {pick(item.name, locale, 'uz')}
                  </span>
                  {item.note && (
                    <span className="mt-1 inline-block rounded-md bg-status-waiting/20 px-2 py-0.5 text-base font-medium">{item.note}</span>
                  )}
                </span>
                {itemsTappable && (
                  <span
                    className={cn(
                      'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ring-2 transition-colors',
                      item.ready_at ? 'bg-status-ready text-white ring-status-ready' : 'ring-border',
                    )}
                  >
                    {item.ready_at && <Check className="size-5" strokeWidth={3} />}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {order.note && (
          <p className="flex gap-2 rounded-xl bg-status-waiting/15 px-3 py-2 text-base">
            <MessageSquareText className="mt-0.5 size-5 shrink-0" />
            {order.note}
          </p>
        )}

        <footer className="flex gap-2 pt-1">
          <PrimaryAction order={order} busy={busy} onAction={(kind) => action.mutate({ kind, id: order.id })} />
          {cancellable && (
            <Button
              variant="outline"
              size="icon"
              aria-label={t('kitchen.cancel')}
              className="size-16 shrink-0 rounded-xl"
              disabled={busy}
              onClick={() => setCancelOpen(true)}
            >
              <X className="size-7" />
            </Button>
          )}
        </footer>
      </div>

      <CancelDialog
        open={cancelOpen}
        title={t('kitchen.cancelDialog.title', { number: order.number })}
        hint={t('kitchen.cancelDialog.hint')}
        reasons={[
          t('kitchen.cancelDialog.reasons.outOfStock'),
          t('kitchen.cancelDialog.reasons.guest'),
          t('kitchen.cancelDialog.reasons.mistake'),
        ]}
        onOpenChange={setCancelOpen}
        onConfirm={(reason) => {
          setCancelOpen(false)
          action.mutate({ kind: 'cancel', id: order.id, reason })
        }}
      />
    </motion.article>
  )
}

function PrimaryAction({ order, busy, onAction }: { order: Order; busy: boolean; onAction: (k: 'start' | 'ready') => void }) {
  const { t } = useTranslation()
  const spinner = busy && <Loader2 className="size-6 animate-spin" />
  // Long labels wrap instead of pushing the cancel button off the card.
  const base = 'h-16 min-w-0 flex-1 shrink rounded-xl px-3 text-[clamp(0.95rem,1.2vw,1.25rem)] leading-tight font-semibold whitespace-normal'

  switch (order.status) {
    case 'new':
      // Accepts and starts in one tap; the order moves to "cooking".
      return (
        <Button className={base} disabled={busy} onClick={() => onAction('start')}>
          {spinner}
          {t('kitchen.accept')}
        </Button>
      )
    case 'accepted':
    case 'cooking':
      return (
        <Button
          className={cn(base, 'bg-status-ready text-white hover:bg-status-ready/90')}
          disabled={busy}
          onClick={() => onAction('ready')}
        >
          {spinner}
          {t('kitchen.allReady')}
        </Button>
      )
    default:
      return (
        <div className="flex h-16 flex-1 items-center justify-center rounded-xl bg-status-ready/12 text-lg font-medium text-status-ready">
          {t('kitchen.waiting')}
        </div>
      )
  }
}

function Elapsed({ ms, urgency }: { ms: number; urgency: Urgency }) {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const text = h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
  return (
    <div
      className={cn(
        'tabular text-[clamp(1.15rem,1.5vw,1.6rem)] leading-none font-bold',
        urgency === 'warn' && 'text-status-waiting',
        urgency === 'late' && 'text-status-late',
        urgency === 'fresh' && 'text-muted-foreground',
      )}
    >
      {text}
    </div>
  )
}
