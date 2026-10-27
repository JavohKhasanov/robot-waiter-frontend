import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { type RestaurantSettings, type Settings, adminApi, adminKeys } from '@/lib/api/admin'
import { AdminOnly, PageHeader } from './admin-shell'
import { Field, fieldErrors, useErrorText } from './form'

/** Restaurant settings (TZ 5.3.7). */
export function SettingsPage() {
  return (
    <AdminOnly>
      <SettingsForm />
    </AdminOnly>
  )
}

function SettingsForm() {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: adminKeys.settings, queryFn: ({ signal }) => adminApi.settings(signal) })
  return (
    <>
      <PageHeader title={t('admin.settings.title')} />
      {q.data ? <Form initial={q.data} /> : <Skeleton className="h-96 rounded-lg" />}
    </>
  )
}

function Form({ initial }: { initial: RestaurantSettings }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const [name, setName] = useState(initial.name)
  const [s, setS] = useState<Settings>(initial.settings)
  useEffect(() => {
    setName(initial.name)
    setS(initial.settings)
  }, [initial])
  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS((p) => ({ ...p, [k]: Number(e.target.value) }))

  const save = useMutation({
    mutationFn: () => adminApi.saveSettings({ name, settings: s }),
    onSuccess: (r) => {
      qc.setQueryData(adminKeys.settings, r)
      toast.success(t('admin.common.saved'))
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(save.error)

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
    >
      <Section title={t('admin.settings.restaurant')}>
        <Field label={t('admin.settings.name')} error={errors.name}>
          {(id, invalid) => <Input id={id} required aria-invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label={t('admin.settings.dayStartsAt')} hint={t('admin.settings.dayStartsAtHint')} error={errors.day_starts_at}>
          {(id, invalid) => (
            <Input id={id} type="time" required aria-invalid={invalid} value={s.day_starts_at} onChange={(e) => setS((p) => ({ ...p, day_starts_at: e.target.value }))} />
          )}
        </Field>
        <dl className="grid grid-cols-3 gap-3 text-sm sm:col-span-2">
          <Fixed label={t('admin.settings.currency')} value={initial.currency} />
          <Fixed label={t('admin.settings.timezone')} value={initial.timezone} />
          <Fixed label={t('admin.settings.languages')} value={initial.locales.join(', ')} />
        </dl>
      </Section>

      <Section title={t('admin.settings.kitchen')}>
        <Field label={t('admin.settings.warnMinutes')} hint={t('admin.settings.warnHint')} error={errors.kitchen_warn_minutes}>
          {(id, invalid) => <Input id={id} type="number" min={1} max={120} aria-invalid={invalid} value={s.kitchen_warn_minutes} onChange={num('kitchen_warn_minutes')} />}
        </Field>
        <Field label={t('admin.settings.lateMinutes')} hint={t('admin.settings.lateHint')} error={errors.kitchen_late_minutes}>
          {(id, invalid) => <Input id={id} type="number" min={2} max={240} aria-invalid={invalid} value={s.kitchen_late_minutes} onChange={num('kitchen_late_minutes')} />}
        </Field>
        <label className="flex items-center justify-between gap-4 rounded-md border px-3 py-2.5 text-sm sm:col-span-2">
          <span>
            <span className="font-medium">{t('admin.settings.sound')}</span>
            <span className="block text-muted-foreground">{t('admin.settings.soundHint')}</span>
          </span>
          <Switch checked={s.kitchen_sound} onCheckedChange={(v) => setS((p) => ({ ...p, kitchen_sound: v }))} />
        </label>
      </Section>

      <Section title={t('admin.settings.guestAndRobot')}>
        <Field label={t('admin.settings.handoverSeconds')} hint={t('admin.settings.handoverHint')} error={errors.handover_timeout_seconds}>
          {(id, invalid) => (
            <Input id={id} type="number" min={30} max={900} aria-invalid={invalid} value={s.handover_timeout_seconds} onChange={num('handover_timeout_seconds')} />
          )}
        </Field>
        <Field label={t('admin.settings.idleSeconds')} hint={t('admin.settings.idleHint')} error={errors.guest_idle_seconds}>
          {(id, invalid) => <Input id={id} type="number" min={30} max={1800} aria-invalid={invalid} value={s.guest_idle_seconds} onChange={num('guest_idle_seconds')} />}
        </Field>
      </Section>

      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {t('admin.common.save')}
        </Button>
      </div>
    </form>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-card p-5 ring-1 ring-border">
      <h2 className="mb-4 font-semibold">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

function Fixed({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}
