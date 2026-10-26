import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

export function IdlePrompt({ countdown, onKeep }: { countdown: number | null; onKeep: () => void }) {
  const { t } = useTranslation()
  return (
    <Dialog open={countdown !== null} onOpenChange={(o) => !o && onKeep()}>
      <DialogContent showCloseButton={false} className="w-[min(32rem,94vw)] max-w-none gap-6 rounded-3xl bg-card p-8 text-center sm:max-w-none">
        <div className="tabular mx-auto grid size-24 place-items-center rounded-full bg-brand-soft text-[2.4rem] font-bold text-brand-soft-foreground">
          {countdown}
        </div>
        <DialogTitle className="text-[1.8rem] font-semibold">{t('guest.idle.title')}</DialogTitle>
        <DialogDescription className="text-lg text-muted-foreground">
          {t('guest.idle.body', { count: countdown ?? 0 })}
        </DialogDescription>
        <Button className="h-16 rounded-2xl text-xl font-semibold" onClick={onKeep}>
          {t('guest.idle.keep')}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
