import { Minus, Plus, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { MAX_QTY } from '../cart-store'

type Props = {
  qty: number
  onIncrement: () => void
  onDecrement: () => void
  /** 0: the last decrement removes the line (shows a bin); 1: never below one. */
  min?: 0 | 1
  size?: 'md' | 'lg'
  className?: string
}

export function QtyStepper({ qty, onIncrement, onDecrement, min = 0, size = 'lg', className }: Props) {
  const { t } = useTranslation()
  const btn = cn(
    'grid shrink-0 place-items-center rounded-full transition-transform duration-100 active:scale-90 disabled:opacity-35',
    size === 'lg' ? 'size-14' : 'size-12',
  )
  const removes = min === 0 && qty === 1

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full bg-brand-soft text-brand-soft-foreground',
        className,
      )}
    >
      <button
        type="button"
        className={btn}
        onClick={(e) => {
          e.stopPropagation()
          onDecrement()
        }}
        disabled={qty <= min}
        aria-label={t('guest.decrease')}
      >
        {removes ? <Trash2 className="size-5" /> : <Minus className="size-6" />}
      </button>
      <span
        className={cn('tabular relative grid min-w-[1.75em] place-items-center overflow-hidden font-semibold', size === 'lg' ? 'text-2xl' : 'text-xl')}
        aria-live="polite"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={qty}
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 14, opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            {qty}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        className={btn}
        onClick={(e) => {
          e.stopPropagation()
          onIncrement()
        }}
        disabled={qty >= MAX_QTY}
        aria-label={t('guest.increase')}
      >
        <Plus className="size-6" />
      </button>
    </div>
  )
}
