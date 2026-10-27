import { type ReactNode, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/lib/api/client'
import type { Text } from '@/lib/api/types'
import { fullDay } from '@/lib/dates'
import { localeNames } from '@/lib/i18n/messages'
import { cn } from '@/lib/utils'

/** A labelled control with its hint or the server's complaint about it. */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string
  hint?: string
  error?: string
  children: (id: string, invalid: boolean) => ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children(id, Boolean(error))}
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        hint && <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/** One input per language the restaurant offers; the default comes first. */
export function LocaleFields({
  label,
  value,
  onChange,
  locales,
  defaultLocale,
  error,
  multiline,
  required,
}: {
  label: string
  value: Text
  onChange: (v: Text) => void
  locales: string[]
  defaultLocale: string
  error?: string
  multiline?: boolean
  required?: boolean
}) {
  const ordered = [defaultLocale, ...locales.filter((l) => l !== defaultLocale)]
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="space-y-2">
        {ordered.map((l) => {
          const props = {
            value: value[l] ?? '',
            lang: l,
            'aria-label': `${label} (${localeNames[l] ?? l})`,
            'aria-invalid': Boolean(error) && l === defaultLocale,
            required: required && l === defaultLocale,
          }
          return (
            <div key={l} className="flex items-start gap-2">
              <span className="mt-2.5 w-8 shrink-0 text-xs font-semibold text-muted-foreground uppercase">{l}</span>
              {multiline ? (
                <Textarea rows={2} {...props} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
              ) : (
                <Input {...props} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
              )}
            </div>
          )
        })}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </fieldset>
  )
}

/** Field complaints from a 400 answer, keyed like the request body. */
export function fieldErrors(err: unknown): Record<string, string> {
  return err instanceof ApiError && err.fields ? err.fields : {}
}

/** A message for toasts: a known code in the user's language, else the server's words. */
export function useErrorText() {
  const { t } = useTranslation()
  return (err: unknown) => {
    if (err instanceof ApiError) {
      const key = `admin.errors.${err.code}`
      const known = t(key as 'admin.errors.forbidden', { defaultValue: '' })
      if (known) return known
      if (err.isTransport) return t('auth.offline')
      return err.message
    }
    return String(err)
  }
}

/** Minor units to an editable amount, e.g. 6500000 with exponent 2 -> "65000". */
export function toMajor(minor: number, exponent: number): string {
  const s = (minor / 10 ** exponent).toFixed(exponent)
  return exponent > 0 ? s.replace(/\.?0+$/, '') : s
}

/** An entered amount to minor units; null when it is not a number. */
export function toMinor(major: string, exponent: number): number | null {
  const clean = major.replace(/[\s ]/g, '').replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(clean)) return null
  return Math.round(Number(clean) * 10 ** exponent)
}

/** A short "time ago" for last-seen columns. */
export function useAgo() {
  const { t } = useTranslation()
  return (iso: string | null) => {
    // The server sends the zero time for "not checked yet".
    if (!iso || Date.parse(iso) < Date.UTC(2000, 0, 1)) return t('admin.common.never')
    const min = Math.round((Date.now() - Date.parse(iso)) / 60_000)
    if (min < 1) return t('admin.common.justNow')
    if (min < 60) return t('admin.common.minutesAgo', { count: min })
    const h = Math.round(min / 60)
    if (h < 48) return t('admin.common.hoursAgo', { count: h })
    return fullDay(iso)
  }
}
