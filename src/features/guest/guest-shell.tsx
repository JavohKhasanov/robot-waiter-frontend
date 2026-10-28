import { type ReactNode, useEffect, useMemo, useState } from 'react'
import type { Dish } from '@/lib/api/types'
import { useSurface } from '@/hooks/use-surface'
import { useApplyTheme } from '@/hooks/use-theme'
import { useDevice } from '@/stores/device'
import { CallBanner, CallUnderway } from './call-screen'
import { DeliveryScreen } from './delivery-screen'
import { DeviceSettings } from './components/device-settings'
import { DishDialog } from './components/dish-dialog'
import { GuestHeader } from './components/guest-header'
import { PairScreen } from './components/pair-screen'
import { MenuError, MenuSkeleton, OfflineBanner } from './components/states'
import { TableSetup } from './components/table-setup'
import { GuestProvider } from './guest-context'
import { useOnline } from './use-online'
import { useGuestRobot } from './use-robot'
import { indexDishes, useGuestLocale, useMenuQuery, useTablesQuery } from './use-guest'

type Props = {
  children: ReactNode
  /** Bind the device to this table number (from ?table=), then forget it. */
  tableNumber?: number
  onTableApplied?: () => void
}

/**
 * Everything the robot screen needs before showing a page: menu, table,
 * language, theme. Pages render inside it and share the header.
 * Column widths are fluid between a 10" and a 15.6" screen.
 */
export function GuestShell({ children, tableNumber, onTableApplied }: Props) {
  useSurface('guest')
  // Light by default, as on self-order kiosks: legible in daylight and
  // shows fewer reflections. Staff can switch a device to dark.
  useApplyTheme('light')
  const paired = useDevice((s) => s.deviceKey !== null)
  const menuQ = useMenuQuery(paired)
  const tablesQ = useTablesQuery(paired)
  const loc = useGuestLocale(menuQ.data)
  // A screen mounted on a robot shows the delivery instead of the menu
  // while the robot is on a trip.
  const robot = useGuestRobot(paired)
  const deviceTable = useDevice((s) => s.tableId)
  // Called to a table, the robot serves that table instead of its own.
  const call = robot.call
  const tableId = call?.status === 'arrived' ? call.table.id : deviceTable
  const setTable = useDevice((s) => s.setTable)
  const online = useOnline()
  const [dialogDish, setDialogDish] = useState<Dish | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    if (tableNumber === undefined || !tablesQ.data) return
    const match = tablesQ.data.find((t) => t.number === tableNumber)
    if (match) setTable(match.id)
    onTableApplied?.()
  }, [tableNumber, tablesQ.data, setTable, onTableApplied])

  const menu = menuQ.data
  const dishes = useMemo(() => indexDishes(menu), [menu])
  const table = tablesQ.data?.find((t) => t.id === tableId)
  const ctx = useMemo(
    () => (menu && table ? { menu, dishes, table, loc, openDish: setDialogDish } : null),
    [menu, dishes, table, loc],
  )

  let body: ReactNode
  if (!paired) {
    body = <PairScreen />
  } else if (menuQ.isPending || tablesQ.isPending) {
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
  } else if (robot.trip) {
    const delivery = (
      <DeliveryScreen trip={robot.trip} handoverSeconds={robot.query.data?.handover_seconds ?? 120} languages={ctx !== null} />
    )
    body = ctx ? <GuestProvider value={ctx}>{delivery}</GuestProvider> : delivery
  } else if (call?.status === 'sent') {
    body = <CallUnderway call={call} />
  } else if (!table || !ctx) {
    body = (
      <div className="h-dvh overflow-y-auto">
        <TableSetup tables={tablesQ.data} locale={loc.locale} fallbackLocale={menu.restaurant.default_locale} />
      </div>
    )
  } else {
    body = (
      <GuestProvider value={ctx}>
        <div className="grid h-dvh grid-rows-[auto_auto_1fr]">
          <GuestHeader table={table} onOpenSettings={() => setSettingsOpen(true)} />
          <div>
            {(!online || menuQ.isRefetchError) && <OfflineBanner />}
            {call?.status === 'arrived' && <CallBanner />}
          </div>
          <div className="min-h-0">{children}</div>
        </div>
        <DishDialog dish={dialogDish} onClose={() => setDialogDish(null)} />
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
