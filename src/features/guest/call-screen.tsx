import { useMutation, useQueryClient } from '@tanstack/react-query'
import { BellRing, Navigation } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { guestApi } from '@/lib/api/guest'
import type { GuestRobot, RobotCall } from '@/lib/api/types'
import { robotKey } from './use-robot'

/** On the way to the table that called the robot. */
export function CallUnderway({ call }: { call: RobotCall }) {
  const { t } = useTranslation()
  return (
    <div className="grid h-dvh place-items-center bg-background p-10">
      <div className="flex flex-col items-center gap-8 text-center">
        <span className="relative my-10 grid size-36 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand/15 [animation-duration:2s]" />
          <Navigation className="size-16" strokeWidth={1.5} />
        </span>
        <div className="space-y-3">
          <p className="text-[1.6rem] text-muted-foreground">{t('guest.call.label')}</p>
          <h1 className="text-[clamp(3rem,7vw,5.5rem)] leading-none font-bold tracking-[-0.03em]">
            {t('guest.call.title', { number: call.table.number })}
          </h1>
          <p className="text-[1.4rem] text-muted-foreground">{t('guest.call.body')}</p>
        </div>
      </div>
    </div>
  )
}

/**
 * At the table that called: the menu shows below this. The robot leaves on
 * its own a little after the order, or when the guest says they need nothing.
 */
export function CallBanner() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const release = useMutation({
    mutationFn: () => guestApi.releaseCall(),
    onSuccess: (res) => qc.setQueryData<GuestRobot>(robotKey, res),
  })
  return (
    <div role="status" className="flex items-center gap-4 border-b bg-brand-soft px-6 py-3 text-brand-soft-foreground">
      <BellRing className="size-7 shrink-0" />
      <p className="flex-1 text-xl font-medium">{t('guest.call.banner')}</p>
      <Button variant="outline" className="h-12 rounded-xl px-6 text-lg" disabled={release.isPending} onClick={() => release.mutate()}>
        {t('guest.call.release')}
      </Button>
    </div>
  )
}
