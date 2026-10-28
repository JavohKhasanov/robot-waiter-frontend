import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { Order, Robot } from '@/lib/api/types'
import { pick } from '@/lib/i18n/pick'
import { cn } from '@/lib/utils'
import { useTripAction } from '../use-robots'

type Props = {
  robot: Robot
  /** Ready orders not already on a robot. */
  orders: Order[]
  locale: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Picks ready orders for a robot. Trays fill in the order orders are
 * tapped, top tray first, and the plan is shown as the robot's tray stack
 * so the cook loads exactly what the screen says.
 */
export function LoadDialog({ robot, orders, locale, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const action = useTripAction()
  const [picked, setPicked] = useState<string[]>([])

  useEffect(() => {
    if (open) setPicked([])
  }, [open])

  const byId = new Map(orders.map((o) => [o.id, o]))
  const full = picked.length >= robot.trays
  // A table's ready orders go together: one stop, and no second robot to
  // the same table while this one is out (the server refuses that).
  const toggle = (id: string) =>
    setPicked((p) => {
      if (p.includes(id)) return p.filter((x) => x !== id)
      const table = byId.get(id)?.table.id
      const same = orders.filter((o) => o.id !== id && o.table.id === table && !p.includes(o.id)).map((o) => o.id)
      return [...p, id, ...same].slice(0, Math.max(p.length, robot.trays))
    })

  const submit = () =>
    action.mutate(
      { kind: 'create', robotId: robot.id, assignments: picked.map((id, i) => ({ order_id: id, tray: i + 1 })) },
      { onSuccess: () => onOpenChange(false) },
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="grid max-h-[92dvh] w-[min(68rem,96vw)] max-w-none grid-rows-[auto_1fr_auto] gap-6 rounded-3xl bg-card p-8 sm:max-w-none"
      >
        <div className="space-y-1.5">
          <DialogTitle className="text-[1.8rem] font-semibold">{t('kitchen.robot.loadTitle', { name: robot.name })}</DialogTitle>
          <DialogDescription className="text-lg text-muted-foreground">{t('kitchen.robot.loadHint', { count: robot.trays })}</DialogDescription>
        </div>

        <div className="grid min-h-0 grid-cols-[1fr_20rem] gap-6">
          <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
            {orders.length === 0 ? (
              <p className="grid h-40 place-items-center rounded-2xl border-2 border-dashed text-lg text-muted-foreground">
                {t('kitchen.robot.noReady')}
              </p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3">
                {orders.map((o) => {
                  const tray = picked.indexOf(o.id) + 1
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={tray > 0}
                      disabled={!tray && full}
                      onClick={() => toggle(o.id)}
                      className={cn(
                        'relative rounded-2xl p-4 text-left ring-2 transition-[background-color,transform] active:scale-[0.98] disabled:opacity-40',
                        tray ? 'bg-status-ready/12 ring-status-ready' : 'bg-muted/60 ring-transparent',
                      )}
                    >
                      <div className="tabular text-[2rem] leading-none font-bold">#{o.number}</div>
                      <div className="mt-2 text-lg font-semibold">
                        {t('kitchen.table', { number: o.table.number })}
                        <span className="ml-2 font-normal text-muted-foreground">{pick(o.table.name, locale, 'uz')}</span>
                      </div>
                      <div className="mt-1 text-base text-muted-foreground">
                        {t('kitchen.robot.dishes', { count: o.items.reduce((n, i) => n + i.quantity, 0) })}
                      </div>
                      {tray > 0 && (
                        <span className="tabular absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-status-ready text-xl font-bold text-white">
                          {tray}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <ol aria-label={t('kitchen.robot.trays')} className="flex flex-col gap-2.5 rounded-2xl bg-muted/60 p-3">
            {Array.from({ length: robot.trays }, (_, i) => {
              const o = byId.get(picked[i] ?? '')
              return (
                <li
                  key={i}
                  className={cn(
                    'flex min-h-16 flex-1 items-center gap-3 rounded-xl px-3',
                    o ? 'bg-card ring-2 ring-status-ready' : 'border-2 border-dashed border-border',
                  )}
                >
                  <span className="tabular grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-xl font-bold">{i + 1}</span>
                  {o ? (
                    <span className="min-w-0 text-lg leading-tight">
                      <span className="tabular font-bold">#{o.number}</span>
                      <span className="ml-2 font-medium">{t('kitchen.table', { number: o.table.number })}</span>
                    </span>
                  ) : (
                    <span className="text-base text-muted-foreground">{t('kitchen.robot.trayEmpty')}</span>
                  )}
                </li>
              )
            })}
          </ol>
        </div>

        <div className="flex gap-3">
          <Button variant="secondary" className="h-16 rounded-xl px-8 text-lg" onClick={() => onOpenChange(false)}>
            {t('kitchen.cancelDialog.keep')}
          </Button>
          <Button className="h-16 flex-1 rounded-xl text-xl font-semibold" disabled={picked.length === 0 || action.isPending} onClick={submit}>
            {action.isPending && <Loader2 className="size-6 animate-spin" />}
            {t('kitchen.robot.startLoading', { count: picked.length })}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
