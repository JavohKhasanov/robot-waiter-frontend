import { LayoutGroup } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'
import { useSurface } from '@/hooks/use-surface'
import { useApplyTheme } from '@/hooks/use-theme'
import { useTick } from '@/hooks/use-tick'
import { StaffGate } from '@/features/auth/staff-gate'
import { useDevice } from '@/stores/device'
import { BoardColumn } from './components/board-column'
import { KitchenHeader } from './components/kitchen-header'
import { StartShift, enterShiftMode } from './components/start-shift'
import { playNewOrderChime, unlockAudio } from './sound'
import { BOARD_STATUSES, useBoard } from './use-board'

/** Kitchen display: one screen, four columns, readable from 2–3 metres. */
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
  const { t } = useTranslation()
  const [started, setStarted] = useState(false)

  const onNewOrder = useCallback(() => playNewOrderChime(), [])
  const { query, connection, columns, offsetMs } = useBoard(onNewOrder)
  const now = useTick() + offsetMs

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
      </div>
      {query.isPending ? (
        <div className="grid min-h-0 grid-cols-4 gap-4 p-4">
          {BOARD_STATUSES.map((s) => (
            <Skeleton key={s} className="rounded-2xl" />
          ))}
        </div>
      ) : (
        <LayoutGroup>
          <main className="grid min-h-0 grid-cols-4 gap-4 p-4">
            {BOARD_STATUSES.map((s) => (
              <BoardColumn key={s} status={s} orders={columns[s]} locale={locale} now={now} thresholds={thresholds} />
            ))}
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
