import { Link, createFileRoute } from '@tanstack/react-router'
import { ChefHat, Settings, TabletSmartphone } from 'lucide-react'

// Demo launcher: pick which screen this device shows.
export const Route = createFileRoute('/')({
  component: Launcher,
})

function Launcher() {
  const tiles = [
    { to: '/guest', icon: TabletSmartphone, title: 'Robot screen', body: 'Menu, cart and order status for guests' },
    { to: '/kitchen', icon: ChefHat, title: 'Kitchen board', body: 'Live orders for the cooks' },
    { to: '/admin', icon: Settings, title: 'Admin panel', body: 'Menu, tables, robots, staff and settings' },
  ] as const
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-8">
      <div className="grid w-full max-w-5xl gap-5 sm:grid-cols-3">
        {tiles.map(({ to, icon: Icon, title, body }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col gap-4 rounded-3xl bg-card p-8 ring-1 ring-border transition-transform active:scale-[0.98]"
          >
            <span className="grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand-soft-foreground">
              <Icon className="size-8" strokeWidth={1.5} />
            </span>
            <span className="text-2xl font-semibold">{title}</span>
            <span className="text-base text-muted-foreground">{body}</span>
          </Link>
        ))}
      </div>
    </main>
  )
}
