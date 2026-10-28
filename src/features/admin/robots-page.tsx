import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BatteryMedium, Bot, CheckCircle2, KeyRound, Loader2, Plus, RefreshCw, Smartphone, Wifi, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useTick } from '@/hooks/use-tick'
import { type AdminRobot, type RobotAdd, adminApi, adminKeys } from '@/lib/api/admin'
import { cn } from '@/lib/utils'
import { AdminOnly, PageHeader } from './admin-shell'
import { Field, fieldErrors, useAgo, useErrorText } from './form'

/** Robots (TZ 5.3.3): register, connection, map points, kitchen and home. */
export function RobotsPage() {
  return (
    <AdminOnly>
      <RobotsList />
    </AdminOnly>
  )
}

function RobotsList() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: adminKeys.robots, queryFn: ({ signal }) => adminApi.robots(signal), refetchInterval: 10_000 })
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader
        title={t('admin.robots.title')}
        description={t('admin.robots.description')}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus /> {t('admin.robots.add')}
          </Button>
        }
      />
      {!q.data ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : q.data.length === 0 ? (
        <p className="rounded-lg bg-card p-8 text-center text-muted-foreground ring-1 ring-border">{t('admin.robots.empty')}</p>
      ) : (
        <div className="space-y-4">
          {q.data.map((r) => (
            <RobotCard key={r.id} robot={r} />
          ))}
        </div>
      )}
      {adding && <AddRobotDialog onClose={() => setAdding(false)} />}
    </>
  )
}

function RobotCard({ robot }: { robot: AdminRobot }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const ago = useAgo()
  const [pairing, setPairing] = useState(false)
  const [form, setForm] = useState({
    name: robot.name,
    address: robot.address,
    trays: String(robot.trays),
    kitchen_point_id: robot.kitchen_point_id,
    home_point_id: robot.home_point_id,
    active: robot.active,
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const refresh = () => qc.invalidateQueries({ queryKey: adminKeys.robots })

  const save = useMutation({
    mutationFn: () => adminApi.updateRobot(robot.id, { ...form, trays: Number(form.trays) }),
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      void refresh()
    },
    onError: (e) => toast.error(errText(e)),
  })
  const sync = useMutation({
    mutationFn: () => adminApi.syncRobot(robot.id),
    onSuccess: (r) => {
      toast.success(t('admin.robots.synced', { count: r.points.length }))
      void refresh()
    },
    onError: (e) => toast.error(t('admin.robots.syncFailed', { message: errText(e) })),
  })
  const test = useMutation({
    mutationFn: () => adminApi.testRobot(robot.id),
    onSuccess: (st) => {
      if (st.online && st.faults.length === 0) toast.success(t('admin.robots.testOk', { detail: st.detail ?? '' }))
      else if (st.online) toast.warning(t('admin.robots.testFault', { faults: st.faults.map((f) => t(`kitchen.robot.fault.${f.code}`)).join(', ') }))
      else toast.error(t('admin.robots.testOffline', { detail: st.detail ?? '' }))
      void refresh()
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(save.error)
  const delivery = robot.points.filter((p) => p.kind === 'delivery')
  const homeChoices = robot.points.filter((p) => p.kind === 'delivery' || p.kind === 'charger')

  return (
    <section className={cn('rounded-lg bg-card ring-1 ring-border', !robot.active && 'opacity-70')}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-muted">
            <Bot className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold">
              {robot.name}
              {robot.simulated && (
                <Badge variant="secondary" className="ml-2">
                  {t('kitchen.robot.simulated')}
                </Badge>
              )}
              {!robot.active && (
                <Badge variant="outline" className="ml-2">
                  {t('admin.robots.outOfFleet')}
                </Badge>
              )}
            </h2>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
              {robot.online ? (
                <span className="inline-flex items-center gap-1 text-status-ready">
                  <Wifi className="size-3.5" /> {t('kitchen.robot.online')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-status-late">
                  <WifiOff className="size-3.5" /> {t('kitchen.robot.offline')}
                </span>
              )}
              {robot.battery_pct != null && (
                <span className="inline-flex items-center gap-1">
                  <BatteryMedium className="size-3.5" /> {robot.battery_pct}%
                </span>
              )}
              <span>{t(`admin.robots.drivers.${robot.driver}`)}</span>
              <span>{t('admin.robots.checked', { ago: ago(robot.checked_at) })}</span>
            </p>
            {robot.driver === 'autoxing_link' && (
              <p className={cn('mt-0.5 flex items-center gap-1 text-sm', robot.link ? 'text-muted-foreground' : 'text-status-late')}>
                <Smartphone className="size-3.5" />
                {robot.link ? t('admin.robots.link.connected', { device: robot.link.device, app: robot.link.app }) : t('admin.robots.link.notConnected')}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {robot.driver === 'autoxing_link' && (
            <Button variant="outline" size="sm" onClick={() => setPairing(true)}>
              <KeyRound />
              {t('admin.robots.link.pair')}
            </Button>
          )}
          <Button variant="outline" size="sm" disabled={test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? <Loader2 className="animate-spin" /> : <Wifi />}
            {t('admin.robots.test')}
          </Button>
          <Button variant="outline" size="sm" disabled={sync.isPending} onClick={() => sync.mutate()}>
            {sync.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            {t('admin.robots.sync')}
          </Button>
        </div>
      </header>
      {robot.faults.length > 0 && (
        <p className="border-b bg-status-late/10 px-5 py-2 text-sm text-status-late">
          {robot.faults.map((f) => t(`kitchen.robot.fault.${f.code}`)).join(' · ')}
        </p>
      )}
      <form
        className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <Field label={t('admin.robots.name')} error={errors.name}>
          {(id, invalid) => <Input id={id} aria-invalid={invalid} value={form.name} onChange={(e) => set('name', e.target.value)} />}
        </Field>
        {robot.driver === 'autoxing_local' && (
          <Field label={t('admin.robots.address')} error={errors.address}>
            {(id, invalid) => <Input id={id} aria-invalid={invalid} value={form.address} onChange={(e) => set('address', e.target.value)} />}
          </Field>
        )}
        <Field label={t('admin.robots.trays')} error={errors.trays}>
          {(id, invalid) => (
            <Input id={id} type="number" min={1} max={8} aria-invalid={invalid} value={form.trays} onChange={(e) => set('trays', e.target.value)} />
          )}
        </Field>
        <Field
          label={t('admin.robots.kitchenPoint')}
          hint={robot.points.length ? undefined : t('admin.robots.noPoints')}
          error={errors.kitchen_point_id}
        >
          {(id, invalid) => (
            <NativeSelect id={id} aria-invalid={invalid} value={form.kitchen_point_id} onChange={(e) => set('kitchen_point_id', e.target.value)}>
              <option value="">—</option>
              {delivery.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label={t('admin.robots.homePoint')} hint={t('admin.robots.homeHint')} error={errors.home_point_id}>
          {(id, invalid) => (
            <NativeSelect id={id} aria-invalid={invalid} value={form.home_point_id} onChange={(e) => set('home_point_id', e.target.value)}>
              <option value="">—</option>
              {homeChoices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.kind === 'charger' ? ` (${t('admin.robots.charger')})` : ''}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <label className="flex items-center justify-between gap-4 self-end rounded-md border px-3 py-2 text-sm">
          <span className="font-medium">{t('admin.robots.inFleet')}</span>
          <Switch checked={form.active} onCheckedChange={(v) => set('active', v)} />
        </label>
        <div className="flex items-center justify-between gap-4 sm:col-span-2 lg:col-span-3">
          <p className="text-sm text-muted-foreground">{t('admin.robots.points', { count: robot.points.length })}</p>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t('admin.common.save')}
          </Button>
        </div>
      </form>
      {pairing && <PairDialog robot={robot} onClose={() => setPairing(false)} />}
    </section>
  )
}

/**
 * A code to type on the robot's screen. The dialog watches the robot list
 * and turns to "paired" once the app connects with its new key.
 */
function PairDialog({ robot, onClose }: { robot: AdminRobot; onClose: () => void }) {
  const { t } = useTranslation()
  const errText = useErrorText()
  const now = useTick()
  // A link that started after the dialog opened is the new pairing.
  const [before] = useState(() => robot.link?.since ?? null)
  // Each code replaces the robot's previous one, so ask exactly once per
  // round: a query, unlike an effect, is not run twice on mount.
  const [round, setRound] = useState(0)
  const issue = useQuery({
    queryKey: ['admin', 'link-code', robot.id, round],
    queryFn: () => adminApi.linkCode(robot.id),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  // errText is a new function each render; the error alone decides.
  useEffect(() => {
    if (issue.error) toast.error(errText(issue.error))
  }, [issue.error]) // eslint-disable-line react-hooks/exhaustive-deps
  const robots = useQuery({ queryKey: adminKeys.robots, queryFn: ({ signal }) => adminApi.robots(signal), refetchInterval: 2_000 })
  const live = robots.data?.find((r) => r.id === robot.id)?.link
  const paired = live && live.since !== before ? live : null

  const code = issue.data?.code
  const left = issue.data ? Math.max(0, Math.round((Date.parse(issue.data.expires_at) - now) / 1000)) : 0
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('admin.robots.link.title', { name: robot.name })}</DialogTitle>
        </DialogHeader>
        {paired ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 className="size-14 text-status-ready" strokeWidth={1.5} />
            <p className="text-lg font-medium">{t('admin.robots.link.paired', { device: paired.device })}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p
              className="tabular rounded-lg bg-muted py-5 text-center font-mono text-4xl font-semibold tracking-[0.2em] select-all"
              aria-live="polite"
            >
              {code ? `${code.slice(0, 4)}-${code.slice(4)}` : <Loader2 className="mx-auto size-9 animate-spin" />}
            </p>
            <p className="text-sm">{t('admin.robots.link.steps')}</p>
            {issue.data && (
              <p className={cn('text-sm', left === 0 ? 'text-status-late' : 'text-muted-foreground')}>
                {left === 0 ? t('admin.robots.link.expired') : t('admin.robots.link.expiresIn', { time })}
              </p>
            )}
            {left > 0 && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {t('admin.robots.link.waiting')}
              </p>
            )}
            {robot.link && <p className="text-sm text-status-late">{t('admin.robots.link.repairWarning')}</p>}
          </div>
        )}
        <DialogFooter>
          {!paired && (
            <Button variant="outline" disabled={issue.isFetching} onClick={() => setRound((n) => n + 1)}>
              {t('admin.robots.link.newCode')}
            </Button>
          )}
          <Button onClick={onClose}>{paired ? t('admin.common.done') : t('admin.common.cancel')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddRobotDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const [form, setForm] = useState<RobotAdd>({ name: '', driver: 'autoxing_link', address: '', serial: '', trays: 4 })
  const set = <K extends keyof RobotAdd>(k: K, v: RobotAdd[K]) => setForm((f) => ({ ...f, [k]: v }))
  const add = useMutation({
    mutationFn: () => adminApi.addRobot(form),
    onSuccess: (res) => {
      if (res.sync_error) toast.warning(t('admin.robots.addedNotSynced', { message: res.sync_error }))
      else toast.success(t('admin.robots.added', { count: res.robot.points.length }))
      void qc.invalidateQueries({ queryKey: adminKeys.robots })
      onClose()
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(add.error)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('admin.robots.add')}</DialogTitle>
        </DialogHeader>
        <form
          id="robot-form"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            add.mutate()
          }}
        >
          <Field label={t('admin.robots.name')} error={errors.name}>
            {(id, invalid) => <Input id={id} required aria-invalid={invalid} value={form.name} onChange={(e) => set('name', e.target.value)} />}
          </Field>
          <Field label={t('admin.robots.driver')} error={errors.driver}>
            {(id) => (
              <NativeSelect id={id} value={form.driver} onChange={(e) => set('driver', e.target.value as RobotAdd['driver'])}>
                <option value="autoxing_link">{t('admin.robots.drivers.autoxing_link')}</option>
                <option value="autoxing_local">{t('admin.robots.drivers.autoxing_local')}</option>
                <option value="fake">{t('admin.robots.drivers.fake')}</option>
              </NativeSelect>
            )}
          </Field>
          {form.driver === 'autoxing_local' && (
            <Field label={t('admin.robots.address')} hint={t('admin.robots.addressHint')} error={errors.address}>
              {(id, invalid) => (
                <Input id={id} required aria-invalid={invalid} placeholder="192.168.100.192" value={form.address} onChange={(e) => set('address', e.target.value)} />
              )}
            </Field>
          )}
          {form.driver !== 'fake' && (
            <Field label={t('admin.robots.serial')} hint={t('admin.robots.serialHint')} error={errors.serial}>
              {(id) => <Input id={id} value={form.serial} onChange={(e) => set('serial', e.target.value)} />}
            </Field>
          )}
          <Field label={t('admin.robots.trays')} error={errors.trays}>
            {(id, invalid) => (
              <Input id={id} type="number" min={1} max={8} aria-invalid={invalid} value={form.trays} onChange={(e) => set('trays', Number(e.target.value))} />
            )}
          </Field>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('admin.common.cancel')}
          </Button>
          <Button type="submit" form="robot-form" disabled={add.isPending}>
            {add.isPending && <Loader2 className="animate-spin" />}
            {t('admin.robots.add')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
