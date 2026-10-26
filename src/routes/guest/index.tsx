import { createFileRoute } from '@tanstack/react-router'
import { GuestScreen } from '@/features/guest/guest-screen'

type GuestSearch = {
  /** Table number to bind this device to, e.g. /guest?table=7 during setup. */
  table?: number
}

export const Route = createFileRoute('/guest/')({
  validateSearch: (search: Record<string, unknown>): GuestSearch => {
    const n = Number(search.table)
    return Number.isInteger(n) && n > 0 ? { table: n } : {}
  },
  component: GuestRoute,
})

function GuestRoute() {
  const { table } = Route.useSearch()
  const navigate = Route.useNavigate()
  return <GuestScreen tableNumber={table} onTableApplied={() => void navigate({ search: {}, replace: true })} />
}
