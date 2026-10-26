import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { guestApi } from '@/lib/api/guest'
import { useDevice } from '@/stores/device'
import { useCart } from '../cart-store'
import { useGuest } from '../guest-context'
import { useCartSummary } from './cart-panel'
import { Price } from './price'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Last check before the order goes to the kitchen (TZ 5.1.2). */
export function ConfirmDialog({ open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const { dishes, loc, table } = useGuest()
  const { lines, total } = useCartSummary()
  const ensurePendingKey = useCart((s) => s.ensurePendingKey)
  const clear = useCart((s) => s.clear)
  const rememberOrder = useDevice((s) => s.rememberOrder)
  const navigate = useNavigate()

  const send = useMutation({
    mutationFn: () =>
      guestApi.createOrder(
        {
          table_id: table.id,
          locale: loc.locale,
          items: lines.map((l) => ({ dish_id: l.dishId, quantity: l.qty, note: l.note || undefined })),
        },
        // Same key on every retry of this cart: the server returns the
        // existing order instead of creating a second one.
        ensurePendingKey(),
      ),
    onSuccess: (order) => {
      rememberOrder({ id: order.id, number: order.number, at: Date.now() })
      clear()
      onOpenChange(false)
      void navigate({ to: '/guest/orders/$orderId', params: { orderId: order.id } })
    },
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !send.isPending && onOpenChange(o)}>
      <DialogContent showCloseButton={false} className="w-[min(40rem,94vw)] max-w-none gap-6 rounded-3xl bg-card p-8 sm:max-w-none">
        <div className="space-y-2">
          <DialogTitle className="text-[2rem] leading-tight font-semibold tracking-[-0.015em]">{t('guest.confirm.title')}</DialogTitle>
          <DialogDescription className="text-lg text-muted-foreground">
            {t('guest.confirm.description', { number: table.number, area: loc.text(table.name) })}
          </DialogDescription>
        </div>

        <ul className="max-h-[40dvh] divide-y overflow-y-auto">
          {lines.map((l) => {
            const d = dishes.get(l.dishId)
            if (!d) return null
            return (
              <li key={l.dishId} className="flex items-baseline gap-4 py-3 text-lg">
                <span className="tabular w-10 shrink-0 text-muted-foreground">{l.qty}×</span>
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug font-medium">{loc.text(d.name)}</span>
                  {l.note && <span className="block text-base text-muted-foreground">{l.note}</span>}
                </span>
                <Price minor={d.price * l.qty} />
              </li>
            )
          })}
        </ul>

        <div className="flex items-baseline justify-between border-t pt-4">
          <span className="text-xl text-muted-foreground">{t('guest.cart.total')}</span>
          <Price minor={total} className="text-[2.2rem] tracking-[-0.01em]" />
        </div>

        {send.isError && (
          <div role="alert" className="flex gap-3 rounded-2xl bg-destructive/10 p-4 text-base text-destructive">
            <AlertCircle className="mt-0.5 size-6 shrink-0" />
            <p>{t('guest.confirm.failed')}</p>
          </div>
        )}

        <div className="grid grid-cols-[1fr_1.6fr] gap-3">
          <Button variant="outline" className="h-16 rounded-2xl text-lg" disabled={send.isPending} onClick={() => onOpenChange(false)}>
            {t('guest.confirm.back')}
          </Button>
          <Button className="h-16 rounded-2xl text-lg font-semibold" disabled={send.isPending || lines.length === 0} onClick={() => send.mutate()}>
            {send.isPending ? (
              <>
                <Loader2 className="size-6 animate-spin" />
                {t('guest.confirm.sending')}
              </>
            ) : send.isError ? (
              t('guest.confirm.retry')
            ) : (
              t('guest.confirm.send')
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
