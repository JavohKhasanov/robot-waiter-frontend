import type { Ref } from 'react'
import type { Category, Dish } from '@/lib/api/types'
import { useGuest } from '../guest-context'
import { DishCard } from './dish-card'

type Props = {
  categories: Category[]
  dishesByCategory: Map<string, Dish[]>
  scrollRef: Ref<HTMLDivElement>
}

/** One continuous scroll of all categories; the rail jumps between them. */
export function MenuSections({ categories, dishesByCategory, scrollRef }: Props) {
  const { loc } = useGuest()

  return (
    <div ref={scrollRef} className="@container relative min-h-0 overflow-y-auto overscroll-contain scroll-smooth">
      <div className="space-y-12 px-8 pt-6 pb-16">
        {categories.map((c) => {
          const dishes = dishesByCategory.get(c.id) ?? []
          if (dishes.length === 0) return null
          return (
            <section key={c.id} data-section={c.id} aria-labelledby={`cat-${c.id}`} className="scroll-mt-2">
              <h2 id={`cat-${c.id}`} className="mb-5 text-[2.1rem] leading-none font-semibold tracking-[-0.02em]">
                {loc.text(c.name)}
              </h2>
              <div className="grid grid-flow-dense grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))] gap-5">
                {dishes.map((d) => (
                  <DishCard key={d.id} dish={d} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
