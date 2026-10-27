import { useNavigate } from '@tanstack/react-router'
import { ReceiptText } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Table } from '@/lib/api/types'
import { localeNames } from '@/lib/i18n/messages'
import { cn } from '@/lib/utils'
import { useDevice } from '@/stores/device'
import { useCart } from '../cart-store'
import { useGuest } from '../guest-context'

const LONG_PRESS_MS = 2000

type Props = {
  table: Table
  onOpenSettings: () => void
}

export function GuestHeader({ table, onOpenSettings }: Props) {
  const { t } = useTranslation()
  const { menu, loc } = useGuest()
  const press = useLongPress(onOpenSettings)

  return (
    <header className="flex h-20 shrink-0 items-center gap-5 border-b bg-card px-6">
      {/* Staff open device settings by holding the name; guests never need it. */}
      <div {...press} className="text-[1.5rem] font-semibold tracking-[-0.02em] select-none" onContextMenu={(e) => e.preventDefault()}>
        {menu.restaurant.name}
      </div>
      <div className="flex items-baseline gap-2 rounded-full bg-brand-soft px-4 py-2 text-brand-soft-foreground">
        <span className="text-lg font-semibold">{t('guest.table', { number: table.number })}</span>
        <span className="text-base opacity-75">{loc.text(table.name)}</span>
      </div>
      <MyOrders className="ml-auto" />
      <LanguageSwitch />
    </header>
  )
}

/** Way back to orders placed from this screen, e.g. after a reload. */
function MyOrders({ className }: { className?: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const latest = useDevice((s) => s.recentOrders[0])
  if (!latest) return null
  return (
    <button
      type="button"
      onClick={() => void navigate({ to: '/guest/orders/$orderId', params: { orderId: latest.id } })}
      className={cn(
        'inline-flex h-14 items-center gap-2.5 rounded-full bg-muted px-5 text-base font-medium transition-transform active:scale-95',
        className,
      )}
    >
      <ReceiptText className="size-5" />
      {t('guest.myOrders')}
      <span className="tabular font-semibold">#{latest.number}</span>
    </button>
  )
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { t } = useTranslation()
  const { menu, loc } = useGuest()
  const setLocale = useCart((s) => s.setLocale)

  return (
    <div role="radiogroup" aria-label={t('guest.language')} className={cn('flex rounded-full bg-muted p-1', className)}>
      {menu.restaurant.locales.map((l) => {
        const active = l === loc.locale
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={active}
            lang={l}
            onClick={() => setLocale(l)}
            className={cn(
              'relative h-12 rounded-full px-5 text-base font-medium transition-colors',
              active ? 'text-foreground' : 'text-muted-foreground active:text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId="lang-active"
                className="absolute inset-0 rounded-full bg-card shadow-sm ring-1 ring-border"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">{localeNames[l] ?? l.toUpperCase()}</span>
          </button>
        )
      })}
    </div>
  )
}

function useLongPress(onLongPress: () => void) {
  const timer = useRef<number | null>(null)
  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }
  return {
    onPointerDown: () => {
      cancel()
      timer.current = window.setTimeout(() => {
        timer.current = null
        onLongPress()
      }, LONG_PRESS_MS)
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
  }
}
