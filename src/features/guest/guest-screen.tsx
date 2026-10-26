import { useEffect, useMemo, useState } from 'react'
import type { Dish } from '@/lib/api/types'
import { useSurface } from '@/hooks/use-surface'
import { useApplyTheme } from '@/hooks/use-theme'
import { useDevice } from '@/stores/device'
import { CartPanel } from './components/cart-panel'
import { CategoryRail } from './components/category-rail'
import { ConfirmDialog } from './components/confirm-dialog'
import { DeviceSettings } from './components/device-settings'
import { DishDialog } from './components/dish-dialog'
import { GuestHeader } from './components/guest-header'
import { MenuSections } from './components/menu-sections'
import { MenuError, MenuSkeleton, OfflineBanner } from './components/states'
import { TableSetup } from './components/table-setup'
import { GuestProvider } from './guest-context'
import { useOnline } from './use-online'
import { indexDishes, useGuestLocale, useMenuQuery, useTablesQuery } from './use-guest'
import { useScrollSpy } from './use-scroll-spy'

/**
 * The robot screen: menu, cart and order, landscape. Column widths are fluid
 * between a 10" and a 15.6" screen; nothing is pinned to one resolution.
 */
type Props = {
  /** Bind the device to this table number (from ?table=), then forget it. */
  tableNumber?: number
  onTableApplied?: () => void
}

export function GuestScreen({ tableNumber, onTableApplied }: Props) {
  useSurface('guest')
  // Light by default, as on self-order kiosks: legible in daylight and
  // shows fewer reflections. Staff can switch a device to dark.
  useApplyTheme('light')
  const menuQ = useMenuQuery()
  const tablesQ = useTablesQuery()
  const loc = useGuestLocale(menuQ.data)
  const tableId = useDevice((s) => s.tableId)
  const setTable = useDevice((s) => s.setTable)
  const online = useOnline()

  useEffect(() => {
    if (tableNumber === undefined || !tablesQ.data) return
    const match = tablesQ.data.find((t) => t.number === tableNumber)
    if (match) setTable(match.id)
    onTableApplied?.()
  }, [tableNumber, tablesQ.data, setTable, onTableApplied])

  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null)
  const [dialogDish, setDialogDish] = useState<Dish | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const menu = menuQ.data
  const dishes = useMemo(() => indexDishes(menu), [menu])
  const dishesByCategory = useMemo(() => {
    const m = new Map<string, Dish[]>()
    for (const d of menu?.dishes ?? []) m.set(d.category_id, [...(m.get(d.category_id) ?? []), d])
    return m
  }, [menu])
  const categories = useMemo(
    () => (menu?.categories ?? []).filter((c) => dishesByCategory.has(c.id)),
    [menu, dishesByCategory],
  )
  const spy = useScrollSpy(scrollEl, useMemo(() => categories.map((c) => c.id), [categories]))

  const table = tablesQ.data?.find((t) => t.id === tableId)

  const ctx = useMemo(
    () => (menu && table ? { menu, dishes, table, loc, openDish: setDialogDish } : null),
    [menu, dishes, table, loc],
  )

  let body
  if (menuQ.isPending || tablesQ.isPending) {
    body = <MenuSkeleton />
  } else if (!menu || !tablesQ.data) {
    body = (
      <MenuError
        retrying={menuQ.isFetching || tablesQ.isFetching}
        onRetry={() => {
          void menuQ.refetch()
          void tablesQ.refetch()
        }}
      />
    )
  } else if (!table || !ctx) {
    body = (
      <div className="h-dvh overflow-y-auto">
        <TableSetup tables={tablesQ.data} locale={loc.locale} fallbackLocale={menu.restaurant.default_locale} />
      </div>
    )
  } else {
    const stale = !online || menuQ.isRefetchError
    body = (
      <GuestProvider value={ctx}>
        <div className="grid h-dvh grid-rows-[auto_auto_1fr]">
          <GuestHeader table={table} onOpenSettings={() => setSettingsOpen(true)} />
          <div>{stale && <OfflineBanner />}</div>
          <div className="grid min-h-0 grid-cols-[var(--rail-w)_1fr_var(--cart-w)]">
            <CategoryRail categories={categories} active={spy.active} onSelect={spy.scrollTo} />
            <MenuSections categories={categories} dishesByCategory={dishesByCategory} scrollRef={setScrollEl} />
            <CartPanel onCheckout={() => setConfirmOpen(true)} />
          </div>
        </div>
        <DishDialog dish={dialogDish} onClose={() => setDialogDish(null)} />
        <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} />
        <DeviceSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
      </GuestProvider>
    )
  }

  return (
    <div className="[--cart-w:clamp(20rem,25vw,26rem)] [--rail-w:clamp(11rem,14vw,15rem)] select-none [&_input]:select-text [&_textarea]:select-text">
      {body}
    </div>
  )
}
