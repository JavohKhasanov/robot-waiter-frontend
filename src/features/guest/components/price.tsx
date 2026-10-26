import { cn } from '@/lib/utils'
import { useGuest } from '../guest-context'

/** Amount with a smaller currency label: "65 000 soʻm". */
export function Price({ minor, className }: { minor: number; className?: string }) {
  const { loc } = useGuest()
  const p = loc.moneyParts(minor)
  return (
    <span className={cn('tabular inline-flex items-baseline gap-[0.3em] font-semibold whitespace-nowrap', className)}>
      <span>{p.amount}</span>
      <span className="text-[0.62em] font-medium text-muted-foreground">{p.currency}</span>
    </span>
  )
}
