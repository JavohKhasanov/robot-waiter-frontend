import { Outlet, createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'
import { GuestShell } from '@/features/guest/guest-shell'

type GuestSearch = {
  /** Table number to bind this device to, e.g. /guest?table=7 during setup. */
  table?: number
}

export const Route = createFileRoute('/guest')({
  validateSearch: (search: Record<string, unknown>): GuestSearch => {
    const n = Number(search.table)
    return Number.isInteger(n) && n > 0 ? { table: n } : {}
  },
  component: GuestLayout,
})

function GuestLayout() {
  const { table } = Route.useSearch()
  const navigate = Route.useNavigate()
  const clearTable = useCallback(() => void navigate({ search: {}, replace: true }), [navigate])
  return (
    <GuestShell tableNumber={table} onTableApplied={clearTable}>
      <Outlet />
    </GuestShell>
  )
}
