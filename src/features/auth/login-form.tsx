import { AlertCircle, Loader2 } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { authErrorMessage } from './auth-error'

type Props = {
  icon: ReactNode
  title: string
  hint: string
  submitLabel: string
  submittingLabel: string
  /** Extra fields above login/password (e.g. screen name). */
  children?: ReactNode
  notice?: string
  onSubmit: (login: string, password: string) => Promise<void>
}

/** Big, touch-friendly credentials form shared by kitchen sign-in and screen pairing. */
export function LoginForm({ icon, title, hint, submitLabel, submittingLabel, children, notice, onSubmit }: Props) {
  const { t } = useTranslation()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      className="mx-auto flex w-full max-w-xl flex-col gap-6"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        try {
          await onSubmit(login, password)
        } catch (err) {
          setError(authErrorMessage(err, t))
          setPassword('')
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-brand-soft text-brand-soft-foreground">{icon}</span>
        <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.015em]">{title}</h1>
        <p className="text-base text-muted-foreground">{hint}</p>
      </div>

      {notice && (
        <p role="status" className="rounded-2xl bg-status-waiting/20 px-4 py-3 text-base">
          {notice}
        </p>
      )}

      {children}
      <Field label={t('auth.login')}>
        <input
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          className={inputClass}
        />
      </Field>
      <Field label={t('auth.password')}>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>

      {error && (
        <div role="alert" className="flex gap-3 rounded-2xl bg-destructive/10 p-4 text-base text-destructive">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          {error}
        </div>
      )}

      <Button type="submit" disabled={busy || !login || !password} className="h-16 rounded-2xl text-xl font-semibold">
        {busy && <Loader2 className="size-6 animate-spin" />}
        {busy ? submittingLabel : submitLabel}
      </Button>
    </form>
  )
}

export const inputClass = cn(
  'h-16 w-full rounded-2xl border bg-card px-5 text-xl outline-none transition-shadow',
  'focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/30',
)

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="text-base font-medium">{label}</span>
      {children}
    </label>
  )
}
