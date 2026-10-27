import { useInfiniteQuery } from '@tanstack/react-query'
import { AlertTriangle, Bot, Loader2, Server, Truck } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { type ActionEntry, type ErrorEntry, type HandoverEntry, type Page, adminApi, adminKeys } from '@/lib/api/admin'
import { useStaff } from '@/lib/auth/staff'
import { fullDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { PageHeader } from './admin-shell'

type Tab = 'errors' | 'handovers' | 'audit'

/** Journals (TZ 5.3.6): what went wrong, handovers at tables, who changed what. */
export function LogsPage() {
  const { t } = useTranslation()
  const isAdmin = useStaff((s) => s.user?.role === 'admin')
  const [tab, setTab] = useState<Tab>('errors')
  const tabs: Tab[] = isAdmin ? ['errors', 'handovers', 'audit'] : ['errors', 'handovers']
  return (
    <>
      <PageHeader title={t('admin.logs.title')} description={t('admin.logs.description')} />
      <div role="tablist" className="mb-4 flex gap-1 border-b">
        {tabs.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm font-medium',
              tab === k ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t(`admin.logs.tabs.${k}`)}
          </button>
        ))}
      </div>
      {tab === 'errors' && <Journal<ErrorEntry> kind="errors" render={(e) => <ErrorRow e={e} />} />}
      {tab === 'handovers' && <Journal<HandoverEntry> kind="handovers" render={(e) => <HandoverRow e={e} />} />}
      {tab === 'audit' && <Journal<ActionEntry> kind="audit" render={(e) => <ActionRow e={e} />} />}
    </>
  )
}

function Journal<T extends { id: number }>({ kind, render }: { kind: Tab; render: (e: T) => ReactNode }) {
  const { t } = useTranslation()
  const q = useInfiniteQuery({
    queryKey: adminKeys.log(kind),
    queryFn: ({ pageParam, signal }) => adminApi.log<T>(kind, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last: Page<T>) => last.next || undefined,
    refetchInterval: 30_000,
  })
  if (!q.data) return <Skeleton className="h-64 rounded-lg" />
  const entries = q.data.pages.flatMap((p) => p.entries)
  if (entries.length === 0) {
    return <p className="rounded-lg bg-card p-8 text-center text-muted-foreground ring-1 ring-border">{t('admin.logs.empty')}</p>
  }
  return (
    <div className="space-y-3">
      <ul className="divide-y rounded-lg bg-card ring-1 ring-border">
        {entries.map((e) => (
          <li key={e.id} className="px-4 py-2.5 text-sm">
            {render(e)}
          </li>
        ))}
      </ul>
      {q.hasNextPage && (
        <Button variant="outline" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          {q.isFetchingNextPage && <Loader2 className="animate-spin" />}
          {t('admin.logs.more')}
        </Button>
      )}
    </div>
  )
}

function When({ at }: { at: string }) {
  const d = new Date(at)
  return (
    <span className="tabular w-40 shrink-0 whitespace-nowrap text-muted-foreground">
      {fullDay(at)} {d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
    </span>
  )
}

const sourceIcon = { robot: Bot, trip: Truck, server: Server }

function ErrorRow({ e }: { e: ErrorEntry }) {
  const { t } = useTranslation()
  const Icon = sourceIcon[e.source] ?? AlertTriangle
  return (
    <div className="flex gap-3">
      <When at={e.at} />
      <Icon className="mt-0.5 size-4 shrink-0 text-status-late" />
      <div className="min-w-0">
        <p className="font-medium">
          {t(`admin.logs.codes.${e.code.replace('.', '_')}` as 'admin.logs.codes.robot_offline', { defaultValue: e.code })}
          {e.robot && <span className="ml-2 font-normal text-muted-foreground">{e.robot}</span>}
        </p>
        <p className="break-words text-muted-foreground">{e.message}</p>
      </div>
    </div>
  )
}

function HandoverRow({ e }: { e: HandoverEntry }) {
  const { t } = useTranslation()
  const tone = e.result === 'success' ? 'bg-status-ready/15' : 'bg-status-late/15'
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <When at={e.at} />
      <Badge variant="secondary" className={cn('font-medium text-foreground', tone)}>
        {t(`admin.logs.handover.${e.result}`)}
      </Badge>
      <span>
        {t('admin.logs.handoverAt', { table: e.table_number })}
        {e.tray != null && <> · {t('admin.logs.tray', { tray: e.tray })}</>}
        {e.order_number != null && <> · #{e.order_number}</>}
      </span>
      <span className="text-muted-foreground">
        {e.robot}
        {e.screen && ` · ${e.screen}`}
      </span>
    </div>
  )
}

function ActionRow({ e }: { e: ActionEntry }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const changes = diff(e.old, e.new)
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <When at={e.at} />
        <span className="font-medium">{e.actor || t('admin.logs.system')}</span>
        <span>{t(`admin.logs.actions.${e.action}` as 'admin.logs.actions.auth.login', { defaultValue: e.action })}</span>
        {e.ip && <span className="text-xs text-muted-foreground">{e.ip}</span>}
        {changes.length > 0 && (
          <button type="button" className="text-xs text-muted-foreground underline underline-offset-2" onClick={() => setOpen((o) => !o)}>
            {t(open ? 'admin.logs.hide' : 'admin.logs.changes', { count: changes.length })}
          </button>
        )}
      </div>
      {open && (
        <dl className="mt-2 ml-40 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md bg-muted/50 p-2 font-mono text-xs">
          {changes.map(([k, a, b]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="break-all">
                {a !== undefined && <span className="text-status-late line-through">{show(a)}</span>} {b !== undefined && <span>{show(b)}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

/** Top-level fields that differ between the old and new values of a change. */
function diff(old: unknown, now: unknown): [string, unknown, unknown][] {
  const a = (old && typeof old === 'object' ? old : {}) as Record<string, unknown>
  const b = (now && typeof now === 'object' ? now : {}) as Record<string, unknown>
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])]
  return keys.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => [k, a[k], b[k]])
}

function show(v: unknown) {
  return typeof v === 'string' ? v : JSON.stringify(v)
}
