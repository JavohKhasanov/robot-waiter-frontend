import { LayoutGroup } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSurface } from '@/hooks/use-surface'
import { useApplyTheme } from '@/hooks/use-theme'
import { useTick } from '@/hooks/use-tick'
import { StaffGate } from '@/features/auth/staff-gate'
import type { RealtimeMessage } from '@/lib/realtime/socket'
import { isActiveTrip } from '@/lib/trips'
import { useDevice } from '@/stores/device'
import { BoardColumn } from './components/board-column'
import { KitchenHeader } from './components/kitchen-header'
import { RobotPanel } from './components/robot-panel'
import { HallView } from './hall-view'
import { StartShift, enterShiftMode } from './components/start-shift'
import { playAlert, playNewOrderChime, unlockAudio } from './sound'
import { BOARD_STATUSES, useBoard } from './use-board'
import { type TripDetail, useRobots, useTrips } from './use-robots'

/** Kitchen display: three order columns and the robots, readable from 2–3 metres. */
export function KitchenScreen() {
  useSurface('kitchen')
  // Dark by default: less glare in a bright kitchen, the KDS convention.
  useApplyTheme('dark')
  const { i18n } = useTranslation()
  const locale = useDevice((s) => s.kitchenLocale)

  useEffect(() => {
    if (i18n.language !== locale) void i18n.changeLanguage(locale)
    document.documentElement.lang = locale
  }, [i18n, locale])

  return (
    <StaffGate>
      <KitchenBoard locale={locale} />
    </StaffGate>
  )
}

function KitchenBoard({ locale }: { locale: string }) {
  const view = useDevice((s) => s.kitchenView)
  const { t } = useTranslation()
  const [started, setStarted] = useState(false)

  // The admin can turn the chime off; the board reads it with the orders.
  const sound = useRef(true)
  const onNewOrder = useCallback(() => {
    if (sound.current) playNewOrderChime()
  }, [])
  // Trouble on a trip needs someone to walk over, so it sounds and stays
  // on screen, big, until someone dismisses it.
  const [alerts, setAlerts] = useState<{ id: number; text: string }[]>([])
  const onTripEvent = useCallback(
    (m: RealtimeMessage) => {
      const d = (m.detail ?? {}) as TripDetail
      let text: string
      if (m.type === 'trip.wrong_tray') {
        text = t('kitchen.robot.alerts.wrongTray', { tray: d.tray, table: d.at_table, owner: d.belongs_to_table })
      } else if (m.type === 'trip.problem' && d.fault) {
        text = t('kitchen.robot.alerts.held', { fault: t(`kitchen.robot.fault.${d.fault}`) })
      } else if (m.type === 'trip.problem' && !d.retrying) {
        text = t('kitchen.robot.alerts.stopFailed', { table: d.table, reason: d.reason })
      } else if (m.type === 'trip.failed') {
        text = t('kitchen.robot.alerts.failed', { reason: d.reason })
      } else {
        return
      }
      playAlert()
      setAlerts((a) => [{ id: m.event_id ?? Date.now(), text }, ...a.filter((x) => x.id !== m.event_id)].slice(0, 3))
    },
    [t],
  )
  const { query, connection, columns, offsetMs } = useBoard(onNewOrder, onTripEvent)
  useEffect(() => {
    sound.current = query.data?.sound ?? true
  }, [query.data?.sound])
  const robotsQ = useRobots()
  const tripsQ = useTrips()
  const now = useTick() + offsetMs
  const robots = robotsQ.data ?? []
  const trips = useMemo(() => tripsQ.data ?? [], [tripsQ.data])
  // Ready orders already on a loading robot are not offered again.
  const loadable = useMemo(() => {
    const onRobot = new Set(trips.filter(isActiveTrip).flatMap((tr) => tr.slots.map((s) => s.order_id)))
    return columns.ready.filter((o) => !onRobot.has(o.id))
  }, [columns.ready, trips])
  const withRobots = robots.length > 0
  // Columns keep a readable width; a screen too narrow for all of them
  // scrolls sideways instead of squeezing the cards.
  const grid = withRobots ? 'grid-cols-[repeat(3,minmax(13rem,1fr))_minmax(15rem,18rem)]' : 'grid-cols-[repeat(3,minmax(13rem,1fr))]'

  const thresholds = query.data?.thresholds ?? { warn_minutes: 10, late_minutes: 20 }

  return (
    <div className="grid h-dvh grid-rows-[auto_auto_1fr] bg-background">
      <KitchenHeader connection={connection} now={now} />
      <div>
        {query.isError && (
          <div role="alert" className="bg-status-late px-6 py-2.5 text-center text-base font-medium text-white">
            {t('kitchen.loadError')}
          </div>
        )}
        {alerts.map((a) => (
          <div key={a.id} role="alert" className="flex items-center gap-4 border-b border-black/10 bg-status-late px-6 py-3 text-white">
            <AlertTriangle className="size-8 shrink-0" />
            <p className="flex-1 text-[1.35rem] leading-snug font-semibold">{a.text}</p>
            <Button
              variant="secondary"
              className="h-12 rounded-xl px-6 text-lg"
              onClick={() => setAlerts((list) => list.filter((x) => x.id !== a.id))}
            >
              {t('kitchen.robot.alerts.dismiss')}
            </Button>
          </div>
        ))}
      </div>
      {view === 'hall' ? (
        <HallView locale={locale} now={now} />
      ) : query.isPending ? (
        <div className={`grid min-h-0 gap-4 p-4 ${grid}`}>
          {BOARD_STATUSES.map((s) => (
            <Skeleton key={s} className="rounded-2xl" />
          ))}
        </div>
      ) : (
        <LayoutGroup>
          <main className={`grid min-h-0 gap-4 overflow-x-auto p-4 ${grid}`}>
            {BOARD_STATUSES.map((s) => (
              <BoardColumn key={s} status={s} orders={columns[s]} locale={locale} now={now} thresholds={thresholds} />
            ))}
            {withRobots && <RobotPanel robots={robots} trips={trips} loadable={loadable} locale={locale} now={now} />}
          </main>
        </LayoutGroup>
      )}

      {!started && (
        <StartShift
          onStart={() => {
            unlockAudio()
            void enterShiftMode()
            setStarted(true)
          }}
        />
      )}
    </div>
  )
}
