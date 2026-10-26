import { ShoppingBag } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { type CartLine, useCart } from '../cart-store'
import { useGuest } from '../guest-context'
import { DishImage } from './dish-image'
import { Price } from './price'
import { QtyStepper } from './qty-stepper'

/** Totals for the cart against the current menu. Prices are recomputed by the server. */
export function useCartSummary() {
  const { dishes } = useGuest()
  const lines = useCart((s) => s.lines)
  let total = 0
  let count = 0
  let blocked = false
  for (const l of lines) {
    const d = dishes.get(l.dishId)
    if (!d || !d.available) {
      blocked = true
      continue
    }
    total += d.price * l.qty
    count += l.qty
  }
  return { lines, total, count, blocked }
}

/** The order, always visible next to the menu. */
export function CartPanel({ onCheckout }: { onCheckout: () => void }) {
  const { t } = useTranslation()
  const { lines, total, count, blocked } = useCartSummary()
  const empty = lines.length === 0

  return (
    <aside className="flex min-h-0 flex-col border-l bg-card">
      <header className="flex items-baseline justify-between gap-3 px-6 pt-6 pb-3">
        <h2 className="text-[1.6rem] font-semibold tracking-[-0.01em]">{t('guest.cart.title')}</h2>
        {!empty && <span className="tabular text-base text-muted-foreground">{t('guest.cart.count', { count })}</span>}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
        {empty ? (
          <EmptyCart />
        ) : (
          <ul className="pb-3">
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.li
                  key={l.dishId}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
                  className="overflow-hidden"
                >
                  <CartRow line={l} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <footer className="space-y-3 border-t px-6 pt-4 pb-5">
        <div className="flex items-baseline justify-between">
          <span className="text-lg text-muted-foreground">{t('guest.cart.total')}</span>
          <motion.span key={total} initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: 0.2 }} className="origin-right">
            <Price minor={total} className="text-[2rem] tracking-[-0.01em]" />
          </motion.span>
        </div>
        <Button onClick={onCheckout} disabled={empty || blocked} className="h-16 w-full rounded-2xl text-xl font-semibold">
          {t('guest.cart.checkout')}
        </Button>
        {!empty && <ClearCartButton />}
      </footer>
    </aside>
  )
}

function CartRow({ line }: { line: CartLine }) {
  const { t } = useTranslation()
  const { dishes, loc, openDish } = useGuest()
  const increment = useCart((s) => s.increment)
  const decrement = useCart((s) => s.decrement)
  const remove = useCart((s) => s.remove)
  const dish = dishes.get(line.dishId)
  const unavailable = !dish || !dish.available

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 rounded-xl px-3 py-3">
      {dish ? (
        <DishImage dish={dish} sizes="80px" className="size-14 rounded-lg" />
      ) : (
        <div className="size-14 rounded-lg bg-muted" />
      )}
      <button
        type="button"
        onClick={() => dish && !unavailable && openDish(dish)}
        className="self-center text-left"
      >
        <span className={cn('line-clamp-2 text-[1.05rem] leading-snug font-medium', unavailable && 'text-muted-foreground line-through')}>
          {dish ? loc.text(dish.name) : '—'}
        </span>
        {line.note && <span className="mt-0.5 block truncate text-sm text-muted-foreground">{line.note}</span>}
      </button>
      {unavailable ? (
        <div className="col-span-2 flex items-center justify-between gap-2">
          <span className="text-sm text-destructive">{t('guest.cart.unavailableLine')}</span>
          <Button variant="outline" className="h-12 shrink-0 rounded-full px-4" onClick={() => remove(line.dishId)}>
            {t('guest.remove')}
          </Button>
        </div>
      ) : (
        <div className="col-span-2 flex items-center justify-between gap-2">
          <Price minor={dish.price * line.qty} className="text-lg" />
          <QtyStepper size="md" qty={line.qty} onIncrement={() => increment(line.dishId)} onDecrement={() => decrement(line.dishId)} />
        </div>
      )}
    </div>
  )
}

function EmptyCart() {
  const { t } = useTranslation()
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 py-10 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-muted text-muted-foreground">
        <ShoppingBag className="size-9" strokeWidth={1.5} />
      </span>
      <div className="space-y-1">
        <p className="text-xl font-semibold">{t('guest.cart.emptyTitle')}</p>
        <p className="text-base text-muted-foreground">{t('guest.cart.emptyHint')}</p>
      </div>
    </div>
  )
}

/** Two taps to clear: the first arms the button for three seconds. */
function ClearCartButton() {
  const { t } = useTranslation()
  const clear = useCart((s) => s.clear)
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return
    const id = window.setTimeout(() => setArmed(false), 3000)
    return () => window.clearTimeout(id)
  }, [armed])

  return (
    <Button
      variant="ghost"
      onClick={() => (armed ? (clear(), setArmed(false)) : setArmed(true))}
      className={cn('h-12 w-full rounded-xl text-base text-muted-foreground', armed && 'bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive')}
    >
      {armed ? t('guest.cart.clearConfirm') : t('guest.cart.clear')}
    </Button>
  )
}
