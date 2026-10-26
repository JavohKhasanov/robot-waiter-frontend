import { UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'
import type { Dish } from '@/lib/api/types'
import { cn } from '@/lib/utils'

type Props = {
  dish: Dish
  className?: string
  /** CSS sizes hint so the browser picks the 640 or 1280 variant. */
  sizes?: string
  eager?: boolean
}

export function DishImage({ dish, className, sizes = '25vw', eager }: Props) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading')

  if (!dish.image || state === 'failed') {
    return (
      <div className={cn('grid place-items-center bg-muted text-muted-foreground', className)}>
        <UtensilsCrossed className="size-1/5 max-h-12 min-h-5 opacity-50" strokeWidth={1.5} />
      </div>
    )
  }

  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      <img
        src={dish.image.thumb_url}
        srcSet={`${dish.image.thumb_url} 640w, ${dish.image.url} 1280w`}
        sizes={sizes}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={() => setState('loaded')}
        onError={() => setState('failed')}
        className={cn(
          'absolute inset-0 size-full object-cover transition-opacity duration-500',
          state === 'loaded' ? 'opacity-100' : 'opacity-0',
          !dish.available && 'grayscale',
        )}
      />
    </div>
  )
}
