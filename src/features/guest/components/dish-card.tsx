import { ChefHat, Clock, Flame, Leaf, Plus, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Dish } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { selectQty, useCart } from '../cart-store'
import { useGuest } from '../guest-context'
import { DishImage } from './dish-image'
import { Price } from './price'
import { QtyStepper } from './qty-stepper'

/**
 * A dish on the menu. Chef's picks ("signature") get a wide card: size tells
 * the guest what the kitchen recommends.
 */
export function DishCard({ dish }: { dish: Dish }) {
  const { t } = useTranslation()
  const { loc, openDish } = useGuest()
  const qty = useCart(selectQty(dish.id))
  const increment = useCart((s) => s.increment)
  const decrement = useCart((s) => s.decrement)

  const featured = dish.tags.includes('signature')
  const inCart = qty > 0
  const name = loc.text(dish.name)
  const open = () => dish.available && openDish(dish)

  return (
    <article
      className={cn(
        'relative flex flex-col overflow-hidden rounded-2xl bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-border transition-[box-shadow] duration-200',
        featured && '@min-[44rem]:col-span-2 @min-[44rem]:flex-row',
        inCart && 'ring-2 ring-brand',
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={open}
        disabled={!dish.available}
        className={cn('relative block shrink-0 overflow-hidden', featured && '@min-[44rem]:w-[56%]')}
      >
        <DishImage
          dish={dish}
          className={cn('aspect-[4/3] w-full', featured && '@min-[44rem]:aspect-auto @min-[44rem]:h-full @min-[44rem]:min-h-[19rem]')}
          sizes={featured ? '(min-width: 1600px) 640px, 50vw' : '(min-width: 1600px) 400px, 33vw'}
        />
        {featured && dish.available && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-background/90 px-3.5 py-2 text-[0.95rem] font-semibold text-foreground shadow-sm backdrop-blur">
            <ChefHat className="size-5 text-brand" />
            {t('guest.chefPick')}
          </span>
        )}
        {!dish.available && (
          <span className="absolute inset-0 grid place-items-center bg-background/45">
            <span className="rounded-full bg-foreground px-5 py-2.5 text-lg font-semibold text-background">
              {t('guest.unavailable')}
            </span>
          </span>
        )}
      </button>

      <div className={cn('flex flex-1 flex-col gap-2 p-5', featured && '@min-[44rem]:p-7')}>
        <button type="button" onClick={open} disabled={!dish.available} className="text-left">
          <h3
            className={cn(
              'leading-tight font-semibold tracking-[-0.01em] text-balance',
              featured ? 'text-[1.45rem] @min-[44rem]:text-[2rem]' : 'text-[1.3rem]',
              !dish.available && 'text-muted-foreground',
            )}
          >
            {name}
          </h3>
          <p
            className={cn(
              'mt-1.5 text-[0.95rem] leading-snug text-muted-foreground',
              featured ? 'line-clamp-2 @min-[44rem]:line-clamp-4 @min-[44rem]:text-[1.05rem]' : 'line-clamp-2',
            )}
          >
            {loc.text(dish.description)}
          </p>
        </button>

        <DishMeta dish={dish} />

        {/* wraps on narrow cards so the stepper never overflows */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2">
          <Price
            minor={dish.price}
            className={cn(featured ? 'text-[1.5rem] @min-[44rem]:text-[1.75rem]' : 'text-[1.35rem]', !dish.available && 'text-muted-foreground')}
          />
          {dish.available &&
            (inCart ? (
              <QtyStepper size="md" qty={qty} className="ml-auto" onIncrement={() => increment(dish.id)} onDecrement={() => decrement(dish.id)} />
            ) : (
              <button
                type="button"
                onClick={() => increment(dish.id)}
                aria-label={`${t('guest.add')}: ${name}`}
                className="ml-auto grid size-[3.25rem] shrink-0 place-items-center rounded-full bg-brand text-brand-foreground shadow-sm transition-transform duration-100 active:scale-90"
              >
                <Plus className="size-7" strokeWidth={2.25} />
              </button>
            ))}
        </div>
      </div>
    </article>
  )
}

const PREP_MINUTES_WORTH_SHOWING = 5

export function DishMeta({ dish, className }: { dish: Dish; className?: string }) {
  const { t } = useTranslation()
  const items: { icon: typeof Clock; label: string; tone?: string }[] = []
  // Short waits (drinks, bread) are noise; show only times worth knowing.
  if (dish.prep_minutes && dish.prep_minutes >= PREP_MINUTES_WORTH_SHOWING)
    items.push({ icon: Clock, label: t('guest.prepMinutes', { count: dish.prep_minutes }) })
  if (dish.tags.includes('spicy')) items.push({ icon: Flame, label: t('guest.tag.spicy'), tone: 'text-status-late' })
  if (dish.tags.includes('vegetarian')) items.push({ icon: Leaf, label: t('guest.tag.vegetarian'), tone: 'text-status-ready' })
  if (dish.tags.includes('new')) items.push({ icon: Sparkles, label: t('guest.tag.new'), tone: 'text-brand' })
  if (items.length === 0) return null

  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.85rem] text-muted-foreground', className)}>
      {items.map(({ icon: Icon, label, tone }) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <Icon className={cn('size-4', tone)} />
          {label}
        </li>
      ))}
    </ul>
  )
}
