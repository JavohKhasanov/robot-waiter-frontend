import { useCallback, useMemo, useState } from 'react'
import type { Dish } from '@/lib/api/types'
import { useCart } from './cart-store'
import { CartPanel } from './components/cart-panel'
import { CategoryRail } from './components/category-rail'
import { ConfirmDialog } from './components/confirm-dialog'
import { IdlePrompt } from './components/idle-prompt'
import { MenuSections } from './components/menu-sections'
import { useGuest } from './guest-context'
import { useIdleReset } from './use-idle-reset'
import { useScrollSpy } from './use-scroll-spy'

/** Menu and cart: the screen a guest orders on. */
export function GuestMenuScreen() {
  const { menu } = useGuest()
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const dishesByCategory = useMemo(() => {
    const m = new Map<string, Dish[]>()
    for (const d of menu.dishes) m.set(d.category_id, [...(m.get(d.category_id) ?? []), d])
    return m
  }, [menu])
  const categories = useMemo(() => menu.categories.filter((c) => dishesByCategory.has(c.id)), [menu, dishesByCategory])
  const spy = useScrollSpy(scrollEl, useMemo(() => categories.map((c) => c.id), [categories]))

  const hasCart = useCart((s) => s.lines.length > 0)
  const resetSession = useCart((s) => s.resetSession)
  const onIdle = useCallback(() => {
    setConfirmOpen(false)
    resetSession()
    scrollEl?.scrollTo({ top: 0 })
  }, [resetSession, scrollEl])
  const idle = useIdleReset(menu.restaurant.idle_seconds, hasCart && !confirmOpen, onIdle)

  return (
    <>
      <div className="grid h-full min-h-0 grid-cols-[var(--rail-w)_1fr_var(--cart-w)]">
        <CategoryRail categories={categories} active={spy.active} onSelect={spy.scrollTo} />
        <MenuSections categories={categories} dishesByCategory={dishesByCategory} scrollRef={setScrollEl} />
        <CartPanel onCheckout={() => setConfirmOpen(true)} />
      </div>
      <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} />
      <IdlePrompt countdown={idle.countdown} onKeep={idle.dismiss} />
    </>
  )
}
