import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { guestApi } from '@/lib/api/guest'
import type { GuestRobot } from '@/lib/api/types'
import { cn } from '@/lib/utils'
import { type ThemePref, useDevice } from '@/stores/device'
import { useGuest } from '../guest-context'
import { robotKey } from '../use-robot'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Staff-only settings for this screen. */
export function DeviceSettings({ open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const { table, loc } = useGuest()
  const theme = useDevice((s) => s.theme) ?? 'light'
  const setTheme = useDevice((s) => s.setTheme)
  const setTable = useDevice((s) => s.setTable)
  const themes: { value: ThemePref; label: string }[] = [
    { value: 'system', label: t('guest.settings.themeSystem') },
    { value: 'light', label: t('guest.settings.themeLight') },
    { value: 'dark', label: t('guest.settings.themeDark') },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="w-[min(36rem,94vw)] max-w-none gap-7 rounded-3xl bg-card p-8 sm:max-w-none">
        <DialogTitle className="text-[1.8rem] font-semibold">{t('guest.settings.title')}</DialogTitle>

        <section className="space-y-3">
          <h3 className="text-base text-muted-foreground">{t('guest.settings.table')}</h3>
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-muted p-4">
            <span className="text-xl font-semibold">
              {t('guest.table', { number: table.number })}
              <span className="ml-2 font-normal text-muted-foreground">{loc.text(table.name)}</span>
            </span>
            <Button
              variant="outline"
              className="h-14 rounded-xl px-5 text-base"
              onClick={() => {
                setTable(null)
                onOpenChange(false)
              }}
            >
              {t('guest.settings.changeTable')}
            </Button>
          </div>
        </section>

        {open && <RobotSection />}

        <section className="space-y-3">
          <h3 className="text-base text-muted-foreground">{t('guest.settings.theme')}</h3>
          <div role="radiogroup" className="grid grid-cols-3 gap-2 rounded-2xl bg-muted p-1.5">
            {themes.map((th) => (
              <button
                key={th.value}
                type="button"
                role="radio"
                aria-checked={theme === th.value}
                onClick={() => setTheme(th.value)}
                className={cn(
                  'h-14 rounded-xl text-base font-medium transition-colors',
                  theme === th.value ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground',
                )}
              >
                {th.label}
              </button>
            ))}
          </div>
        </section>

        <DialogClose asChild>
          <button
            type="button"
            aria-label={t('guest.close')}
            className="absolute top-5 right-5 grid size-14 place-items-center rounded-full bg-muted transition-transform active:scale-90"
          >
            <X className="size-7" />
          </button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}

/** Which robot this screen is mounted on; it then follows that robot's trips. */
function RobotSection() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const robots = useQuery({ queryKey: ['guest', 'robots'], queryFn: ({ signal }) => guestApi.robots(signal) })
  const robotQ = useQuery({ queryKey: robotKey, queryFn: ({ signal }) => guestApi.robot(signal) })
  const current = robotQ.data?.robot?.id ?? null
  const mount = useMutation({
    mutationFn: guestApi.mountOnRobot,
    onSuccess: (res) => qc.setQueryData<GuestRobot>(robotKey, res),
    onError: (err) => toast.error(err.message),
  })
  const selected = mount.isPending ? (mount.variables ?? null) : current
  if (!robots.data?.length) return null
  const options = [{ id: null, name: t('guest.settings.noRobot') }, ...robots.data]

  return (
    <section className="space-y-3">
      <h3 className="text-base text-muted-foreground">{t('guest.settings.robot')}</h3>
      <div role="radiogroup" className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2 rounded-2xl bg-muted p-1.5">
        {options.map((r) => (
          <button
            key={r.id ?? 'none'}
            type="button"
            role="radio"
            aria-checked={selected === r.id}
            disabled={mount.isPending}
            onClick={() => mount.mutate(r.id)}
            className={cn(
              'h-14 truncate rounded-xl px-3 text-base font-medium transition-colors',
              selected === r.id ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground',
            )}
          >
            {r.name}
          </button>
        ))}
      </div>
    </section>
  )
}
