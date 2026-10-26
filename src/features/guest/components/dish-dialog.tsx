import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type { Dish } from '@/lib/api/types'
import { useCart } from '../cart-store'
import { useGuest } from '../guest-context'
import { DishMeta } from './dish-card'
import { DishImage } from './dish-image'
import { Price } from './price'
import { QtyStepper } from './qty-stepper'

const NOTE_MAX = 200

type Props = {
  dish: Dish | null
  onClose: () => void
}

/** Full view of a dish: big photo, description, quantity and a note for the chef. */
export function DishDialog({ dish, onClose }: Props) {
  const { t } = useTranslation()
  const { loc } = useGuest()
  const line = useCart((s) => (dish ? s.lines.find((l) => l.dishId === dish.id) : undefined))
  const setLine = useCart((s) => s.setLine)
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')

  // Start from what is already in the cart each time a dish opens; later
  // cart changes must not overwrite what the guest is editing.
  useEffect(() => {
    if (!dish) return
    setQty(line?.qty ?? 1)
    setNote(line?.note ?? '')
  }, [dish?.id])

  const save = () => {
    if (!dish) return
    setLine(dish.id, qty, note.trim())
    onClose()
  }

  return (
    <Dialog open={dish !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        // Focusing the note field would pop up the on-screen keyboard.
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-[min(70rem,94vw)] max-w-none gap-0 overflow-hidden rounded-3xl bg-card p-0 sm:max-w-none"
      >
        {dish && (
          <div className="grid max-h-[92dvh] md:grid-cols-[1.2fr_1fr]">
            <DishImage dish={dish} eager sizes="50vw" className="aspect-[4/3] md:aspect-auto md:min-h-[30rem]" />
            <div className="flex min-h-0 flex-col gap-5 overflow-y-auto p-8">
              <div className="space-y-3 pr-12">
                <DialogTitle className="text-[2.1rem] leading-tight font-semibold tracking-[-0.015em] text-balance">
                  {loc.text(dish.name)}
                </DialogTitle>
                <DialogDescription className="text-[1.1rem] leading-relaxed text-muted-foreground">
                  {loc.text(dish.description)}
                </DialogDescription>
                <DishMeta dish={dish} className="text-base" />
              </div>

              <label className="block space-y-2">
                <span className="text-base font-medium">{t('guest.noteLabel')}</span>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, NOTE_MAX))}
                  placeholder={t('guest.notePlaceholder')}
                  rows={2}
                  className="min-h-20 resize-none rounded-xl px-4 py-3 text-lg md:text-lg"
                />
              </label>

              <div className="mt-auto space-y-4 pt-2">
                <div className="flex items-center justify-between gap-4">
                  <QtyStepper qty={qty} min={1} onIncrement={() => setQty((q) => q + 1)} onDecrement={() => setQty((q) => q - 1)} />
                  <Price minor={dish.price * qty} className="text-[1.75rem] tracking-[-0.01em]" />
                </div>
                <Button onClick={save} className="h-16 w-full rounded-2xl text-xl font-semibold">
                  {line ? t('guest.update') : t('guest.add')}
                </Button>
              </div>
            </div>
          </div>
        )}
        <DialogClose asChild>
          <button
            type="button"
            aria-label={t('guest.close')}
            className="absolute top-4 right-4 grid size-14 place-items-center rounded-full bg-background/90 text-foreground shadow-md ring-1 ring-border backdrop-blur transition-transform active:scale-90"
          >
            <X className="size-7" />
          </button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
