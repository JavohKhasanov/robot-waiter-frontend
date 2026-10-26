import { motion } from 'motion/react'
import { useMemo } from 'react'
import type { Category } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { useCart } from '../cart-store'
import { useGuest } from '../guest-context'

type Props = {
  categories: Category[]
  active: string | null
  onSelect: (id: string) => void
}

/** Category list. A badge shows how many items from it are in the order. */
export function CategoryRail({ categories, active, onSelect }: Props) {
  const { loc, dishes } = useGuest()
  const lines = useCart((s) => s.lines)
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const l of lines) {
      const cat = dishes.get(l.dishId)?.category_id
      if (cat) m.set(cat, (m.get(cat) ?? 0) + l.qty)
    }
    return m
  }, [lines, dishes])

  return (
    <nav className="scrollbar-none flex min-h-0 flex-col gap-1.5 overflow-y-auto px-3 py-5">
      {categories.map((c) => {
        const isActive = c.id === active
        const count = counts.get(c.id) ?? 0
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            aria-current={isActive ? 'true' : undefined}
            className={cn(
              'relative flex min-h-16 items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-[1.05rem] leading-tight font-medium transition-colors',
              isActive ? 'text-foreground' : 'text-muted-foreground active:bg-muted',
            )}
          >
            {isActive && (
              <motion.span
                layoutId="rail-active"
                className="absolute inset-0 rounded-xl bg-card shadow-sm ring-1 ring-border"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            {isActive && (
              <motion.span
                layoutId="rail-bar"
                className="absolute inset-y-3 left-0 w-1 rounded-full bg-brand"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">{loc.text(c.name)}</span>
            {count > 0 && (
              <span className="tabular relative grid h-7 min-w-7 place-items-center rounded-full bg-brand px-2 text-sm font-semibold text-brand-foreground">
                {count}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
