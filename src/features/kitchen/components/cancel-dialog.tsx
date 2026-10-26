import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

type Props = {
  open: boolean
  number: number
  onOpenChange: (open: boolean) => void
  onConfirm: (reason: string) => void
}

/** Cancelling needs a reason (TZ 6.1); presets keep it to one tap. */
export function CancelDialog({ open, number, onOpenChange, onConfirm }: Props) {
  const { t } = useTranslation()
  const reasons = [
    t('kitchen.cancelDialog.reasons.outOfStock'),
    t('kitchen.cancelDialog.reasons.guest'),
    t('kitchen.cancelDialog.reasons.mistake'),
  ]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="w-[min(34rem,94vw)] max-w-none gap-5 rounded-3xl bg-card p-7 sm:max-w-none">
        <DialogTitle className="text-[1.6rem] leading-tight font-semibold">{t('kitchen.cancelDialog.title', { number })}</DialogTitle>
        <DialogDescription className="text-base text-muted-foreground">{t('kitchen.cancelDialog.hint')}</DialogDescription>
        <div className="grid gap-2.5">
          {reasons.map((r) => (
            <Button
              key={r}
              variant="outline"
              className="h-16 justify-start rounded-xl px-5 text-lg text-destructive hover:text-destructive"
              onClick={() => onConfirm(r)}
            >
              {r}
            </Button>
          ))}
        </div>
        <Button variant="secondary" className="h-16 rounded-xl text-lg" onClick={() => onOpenChange(false)}>
          {t('kitchen.cancelDialog.keep')}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
