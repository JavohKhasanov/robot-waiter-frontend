import { ChefHat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

/**
 * Browsers allow sound, full screen and keeping the screen awake only after
 * a tap. One tap at the start of the shift turns all three on.
 */
export function StartShift({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-background/92 p-10 backdrop-blur">
      <div className="flex max-w-lg flex-col items-center gap-6 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground">
          <ChefHat className="size-12" strokeWidth={1.5} />
        </span>
        <div className="space-y-2">
          <h1 className="text-[2.2rem] font-semibold">{t('kitchen.startShift.title')}</h1>
          <p className="text-lg text-muted-foreground">{t('kitchen.startShift.body')}</p>
        </div>
        <Button onClick={onStart} className="h-20 w-full rounded-2xl text-2xl font-semibold">
          {t('kitchen.startShift.button')}
        </Button>
      </div>
    </div>
  )
}

/** Fullscreen and wake lock are best effort: not every browser has them. */
export async function enterShiftMode() {
  try {
    await document.documentElement.requestFullscreen?.()
  } catch {
    // Kiosk browsers often run full screen already.
  }
  await keepAwake()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void keepAwake()
  })
}

async function keepAwake() {
  try {
    await navigator.wakeLock?.request('screen')
  } catch (err) {
    console.info('wake lock unavailable (needs HTTPS):', err)
  }
}
