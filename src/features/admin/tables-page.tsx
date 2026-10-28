import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Loader2, MapPinOff, Pencil, Plus, Printer, QrCode, RefreshCw } from 'lucide-react'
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
import { type AdminTable, type MapPoint, adminApi, adminKeys } from '@/lib/api/admin'
import type { Text } from '@/lib/api/types'
import { pick } from '@/lib/i18n/pick'
import { callUrl, printTableCodes, qrSvg } from '@/lib/qr'
import { cn } from '@/lib/utils'
import { AdminOnly, PageHeader } from './admin-shell'
import { Field, LocaleFields, fieldErrors, useErrorText } from './form'

/** Tables and the robot map point at each (TZ 5.3.2). */
export function TablesPage() {
  return (
    <AdminOnly>
      <TablesList />
    </AdminOnly>
  )
}

function TablesList() {
    const { t, i18n } = useTranslation()
    const q = useQuery({ queryKey: adminKeys.tables, queryFn: ({ signal }) => adminApi.tables(signal) })
    const settings = useQuery({ queryKey: adminKeys.settings, queryFn: ({ signal }) => adminApi.settings(signal) })
    const [edit, setEdit] = useState<AdminTable | 'new' | null>(null)
    const [qr, setQr] = useState<AdminTable | null>(null)
    const restaurant = settings.data?.name ?? ''
    const printAll = () =>
      void printTableCodes(
        restaurant,
        (q.data?.tables ?? []).filter((tb) => tb.active).map((tb) => ({ number: tb.number, token: tb.call_token })),
      )
    const pointName = (id: string) => q.data?.points.find((p) => p.id === id)
    const locales = settings.data?.locales ?? ['uz']
    const defaultLocale = settings.data?.default_locale ?? 'uz'

    return (
      <>
        <PageHeader
          title={t('admin.tables.title')}
          description={t('admin.tables.description')}
          actions={
            <>
              <Button variant="outline" onClick={printAll} disabled={!q.data?.tables.length}>
                <Printer /> {t('admin.tables.qr.printAll')}
              </Button>
              <Button onClick={() => setEdit('new')} disabled={!q.data}>
                <Plus /> {t('admin.tables.add')}
              </Button>
            </>
          }
        />
        {!q.data ? (
          <Skeleton className="h-80 rounded-lg" />
        ) : q.data.tables.length === 0 ? (
          <p className="rounded-lg bg-card p-8 text-center text-muted-foreground ring-1 ring-border">{t('admin.tables.empty')}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
            <table className="w-full text-sm">
              <thead className="border-b text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{t('admin.tables.number')}</th>
                  <th className="px-4 py-2.5 font-medium">{t('admin.tables.name')}</th>
                  <th className="px-4 py-2.5 font-medium">{t('admin.tables.seats')}</th>
                  <th className="px-4 py-2.5 font-medium">{t('admin.tables.point')}</th>
                  <th className="w-24 px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {q.data.tables.map((tb) => {
                  const p = tb.point_id ? pointName(tb.point_id) : undefined
                  return (
                    <tr key={tb.id} className={cn(!tb.active && 'opacity-55')}>
                      <td className="tabular px-4 py-2.5 text-base font-semibold">{tb.number}</td>
                      <td className="px-4 py-2.5">
                        {pick(tb.name, i18n.language, defaultLocale) || <span className="text-muted-foreground">—</span>}
                        {!tb.active && (
                          <Badge variant="outline" className="ml-2">
                            {t('admin.common.inactive')}
                          </Badge>
                        )}
                      </td>
                      <td className="tabular px-4 py-2.5">{tb.seats ?? '—'}</td>
                      <td className="px-4 py-2.5">
                        {p ? (
                          <span className={cn(!p.robot_active && 'text-muted-foreground')}>
                            {p.name}{' '}
                            <span className="text-muted-foreground">
                              · {p.robot_name}
                              {!p.robot_active && ` (${t('admin.robots.outOfFleet').toLowerCase()})`}
                            </span>
                          </span>
                        ) : tb.point_id ? (
                          <span className="text-status-late">{t('admin.tables.pointMissing')}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                            <MapPinOff className="size-4" /> {t('admin.tables.noPoint')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        <Button variant="ghost" size="icon" aria-label={t('admin.tables.qr.button')} onClick={() => setQr(tb)}>
                          <QrCode />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={t('admin.common.edit')} onClick={() => setEdit(tb)}>
                          <Pencil />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {qr && <QrDialog table={q.data?.tables.find((x) => x.id === qr.id) ?? qr} restaurant={restaurant} onClose={() => setQr(null)} />}
        {q.data && edit && (
          <TableDialog
            table={edit === 'new' ? null : edit}
            next={Math.max(0, ...q.data.tables.map((x) => x.number)) + 1}
            points={q.data.points}
            locales={locales}
            defaultLocale={defaultLocale}
            onClose={() => setEdit(null)}
          />
        )}
      </>
    )
}

function TableDialog({
  table,
  next,
  points,
  locales,
  defaultLocale,
  onClose,
}: {
  table: AdminTable | null
  next: number
  points: MapPoint[]
  locales: string[]
  defaultLocale: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const [number, setNumber] = useState(String(table?.number ?? next))
  const [name, setName] = useState<Text>(table?.name ?? {})
  const [seats, setSeats] = useState(table?.seats != null ? String(table.seats) : '')
  const [point, setPoint] = useState(table?.point_id ?? '')
  const [active, setActive] = useState(table?.active ?? true)
  const save = useMutation({
    mutationFn: () =>
      adminApi.saveTable(table?.id ?? null, {
        number: Number(number),
        name,
        seats: seats === '' ? null : Number(seats),
        point_id: point,
        active,
      }),
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      void qc.invalidateQueries({ queryKey: adminKeys.tables })
      onClose()
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(save.error)
  // New links go to robots in service only.
  const robots = [...new Set(points.filter((p) => p.robot_active).map((p) => p.robot_name))]

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{table ? t('admin.tables.edit', { number: table.number }) : t('admin.tables.add')}</DialogTitle>
        </DialogHeader>
        <form
          id="table-form"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('admin.tables.number')} error={errors.number}>
              {(id, invalid) => (
                <Input id={id} type="number" min={1} max={999} required aria-invalid={invalid} value={number} onChange={(e) => setNumber(e.target.value)} />
              )}
            </Field>
            <Field label={t('admin.tables.seats')} error={errors.seats}>
              {(id, invalid) => (
                <Input id={id} type="number" min={1} max={50} aria-invalid={invalid} value={seats} onChange={(e) => setSeats(e.target.value)} />
              )}
            </Field>
          </div>
          <LocaleFields label={t('admin.tables.name')} value={name} onChange={setName} locales={locales} defaultLocale={defaultLocale} error={errors.name} />
          <Field label={t('admin.tables.point')} hint={points.length ? t('admin.tables.pointHint') : t('admin.tables.noRobotPoints')} error={errors.point_id}>
            {(id, invalid) => (
              <NativeSelect id={id} aria-invalid={invalid} value={point} onChange={(e) => setPoint(e.target.value)}>
                <option value="">{t('admin.tables.noPoint')}</option>
                {robots.map((r) => (
                  <optgroup key={r} label={r}>
                    {points
                      .filter((p) => p.robot_name === r && p.kind === 'delivery')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </NativeSelect>
            )}
          </Field>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              <span className="font-medium">{t('admin.common.active')}</span>
              <span className="block text-muted-foreground">{t('admin.tables.activeHint')}</span>
            </span>
            <Switch checked={active} onCheckedChange={setActive} />
          </label>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('admin.common.cancel')}
          </Button>
          <Button type="submit" form="table-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t('admin.common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** A table's QR code: to show, copy, print, or renew if a copy went astray. */
function QrDialog({ table, restaurant, onClose }: { table: AdminTable; restaurant: string; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const [svg, setSvg] = useState('')
  const url = callUrl(table.call_token)
  useEffect(() => {
    let live = true
    void qrSvg(url).then((s) => live && setSvg(s))
    return () => {
      live = false
    }
  }, [url])
  const renew = useMutation({
    mutationFn: () => adminApi.newCallToken(table.id),
    onSuccess: () => {
      toast.success(t('admin.tables.qr.renewed'))
      void qc.invalidateQueries({ queryKey: adminKeys.tables })
    },
    onError: (e) => toast.error(errText(e)),
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('admin.tables.qr.title', { number: table.number })}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{t('admin.tables.qr.hint')}</p>
          {/* The SVG comes from the qrcode library, built from our own URL. */}
          <div className="mx-auto size-56 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="truncate rounded-md bg-muted px-3 py-2 font-mono text-xs" title={url}>
            {url}
          </p>
          {!table.point_id && <p className="text-sm text-status-late">{t('admin.tables.qr.noPoint')}</p>}
        </div>
        <DialogFooter className="flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => void navigator.clipboard.writeText(url).then(() => toast.success(t('admin.tables.qr.copied')))}
          >
            <Copy /> {t('admin.tables.qr.copy')}
          </Button>
          <Button variant="outline" onClick={() => void printTableCodes(restaurant, [{ number: table.number, token: table.call_token }])}>
            <Printer /> {t('admin.tables.qr.print')}
          </Button>
          <Button variant="outline" disabled={renew.isPending} title={t('admin.tables.qr.renewHint')} onClick={() => renew.mutate()}>
            {renew.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />} {t('admin.tables.qr.renew')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
