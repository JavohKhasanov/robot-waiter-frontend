import { Link, Outlet } from '@tanstack/react-router'
import { Bot, ChartColumn, ChefHat, LayoutGrid, LogOut, MonitorSmartphone, ReceiptText, ScrollText, Settings, ShieldX, Users, UtensilsCrossed } from 'lucide-react'
import { type ReactNode, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useSurface } from '@/hooks/use-surface'
import { useApplyTheme } from '@/hooks/use-theme'
import { StaffGate } from '@/features/auth/staff-gate'
import { type StaffRole, signOut, useStaff } from '@/lib/auth/staff'
import { localeNames } from '@/lib/i18n/messages'
import { cn } from '@/lib/utils'
import { useDevice } from '@/stores/device'

type NavItem = { to: string; label: string; icon: typeof Bot; roles: StaffRole[] }

const LOCALES = ['uz', 'ru', 'en']

/** The admin panel's frame: navigation by role, language, sign-out. */
export function AdminShell() {
  useSurface('admin')
  useApplyTheme('light')
  const { t, i18n } = useTranslation()
  const locale = useDevice((s) => s.adminLocale)

  useEffect(() => {
    if (i18n.language !== locale) void i18n.changeLanguage(locale)
    document.documentElement.lang = locale
  }, [i18n, locale])

  return (
    <StaffGate title={t('admin.signIn')} icon={<Bot className="size-10" strokeWidth={1.5} />}>
      <RoleGate>
        <Frame />
      </RoleGate>
    </StaffGate>
  )
}

/** Cooks have the board; the panel is for managers and administrators. */
function RoleGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const role = useStaff((s) => s.user?.role)
  if (role === 'manager' || role === 'admin') return children
  return (
    <div className="grid min-h-dvh place-items-center bg-background p-8">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <ShieldX className="size-12 text-muted-foreground" strokeWidth={1.5} />
        <h1 className="text-xl font-semibold">{t('admin.noAccess.title')}</h1>
        <p className="text-muted-foreground">{t('admin.noAccess.body')}</p>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/kitchen">{t('admin.nav.kitchen')}</Link>
          </Button>
          <Button variant="ghost" onClick={() => void signOut()}>
            {t('admin.nav.signOut')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Frame() {
  const { t } = useTranslation()
  const user = useStaff((s) => s.user)!
  const nav: NavItem[] = [
    { to: '/admin/orders', label: t('admin.nav.orders'), icon: ReceiptText, roles: ['manager', 'admin'] },
    { to: '/admin/reports', label: t('admin.nav.reports'), icon: ChartColumn, roles: ['manager', 'admin'] },
    { to: '/admin/menu', label: t('admin.nav.menu'), icon: UtensilsCrossed, roles: ['manager', 'admin'] },
    { to: '/admin/tables', label: t('admin.nav.tables'), icon: LayoutGrid, roles: ['admin'] },
    { to: '/admin/robots', label: t('admin.nav.robots'), icon: Bot, roles: ['admin'] },
    { to: '/admin/staff', label: t('admin.nav.staff'), icon: Users, roles: ['admin'] },
    { to: '/admin/screens', label: t('admin.nav.screens'), icon: MonitorSmartphone, roles: ['manager', 'admin'] },
    { to: '/admin/logs', label: t('admin.nav.logs'), icon: ScrollText, roles: ['manager', 'admin'] },
    { to: '/admin/settings', label: t('admin.nav.settings'), icon: Settings, roles: ['admin'] },
  ]
  const items = nav.filter((n) => n.roles.includes(user.role))

  return (
    <div className="flex min-h-dvh flex-col bg-muted/40 md:flex-row">
      <aside className="flex shrink-0 flex-col border-b bg-card md:sticky md:top-0 md:h-dvh md:w-60 md:border-r md:border-b-0">
        <div className="flex items-center gap-2.5 px-5 py-4">
          <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-foreground">
            <Bot className="size-5" />
          </span>
          <span className="font-semibold">{t('admin.title')}</span>
        </div>
        <nav aria-label={t('admin.title')} className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible">
          {items.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              activeProps={{ className: 'bg-muted text-foreground' }}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
          <Link
            to="/kitchen"
            className="flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:mt-auto"
          >
            <ChefHat className="size-4" />
            {t('admin.nav.kitchen')}
          </Link>
        </nav>
        <div className="hidden items-center justify-between gap-2 border-t px-4 py-3 md:flex">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">{t(`admin.roles.${user.role}`)}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label={t('admin.nav.signOut')} onClick={() => void signOut()}>
            <LogOut className="size-4" />
          </Button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex justify-end px-6 pt-4">
          <LocaleSwitch />
        </div>
        <main className="mx-auto max-w-6xl px-6 pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function LocaleSwitch() {
  const locale = useDevice((s) => s.adminLocale)
  const setLocale = useDevice((s) => s.setAdminLocale)
  return (
    <div role="radiogroup" className="flex rounded-md bg-card p-0.5 ring-1 ring-border">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === locale}
          lang={l}
          onClick={() => setLocale(l)}
          className={cn(
            'rounded px-2.5 py-1 text-xs font-medium',
            l === locale ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {localeNames[l] ?? l}
        </button>
      ))}
    </div>
  )
}

/** Title row of a page with its actions on the right. */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  )
}

/** Shown when a manager opens an administrator's page by URL. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const role = useStaff((s) => s.user?.role)
  if (role === 'admin') return children
  return <p className="rounded-lg bg-card p-6 text-muted-foreground ring-1 ring-border">{t('admin.noAccess.adminOnly')}</p>
}
