import { ChefHat, Loader2, WifiOff } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { refreshSession, signIn, useStaff } from '@/lib/auth/staff'
import { LoginForm } from './login-form'

/**
 * Shows children only to signed-in staff. On load it tries the refresh
 * cookie first, so a kitchen tablet stays signed in across reloads.
 */
export function StaffGate({ children, title, icon }: { children: ReactNode; title?: string; icon?: ReactNode }) {
  const { t } = useTranslation()
  const status = useStaff((s) => s.status)
  const [offline, setOffline] = useState(false)

  const check = () => {
    setOffline(false)
    refreshSession().catch(() => setOffline(true))
  }
  useEffect(() => {
    if (useStaff.getState().status === 'unknown') check()
  }, [])

  if (status === 'signedIn') return children

  return (
    <div className="grid min-h-dvh place-items-center overflow-y-auto bg-background p-8">
      {offline ? (
        <div className="flex max-w-lg flex-col items-center gap-5 text-center">
          <WifiOff className="size-12 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-lg">{t('auth.offline')}</p>
          <Button className="h-16 rounded-2xl px-8 text-lg" onClick={check}>
            {t('auth.retry')}
          </Button>
        </div>
      ) : status === 'unknown' ? (
        <p className="flex items-center gap-3 text-lg text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
          {t('auth.checking')}
        </p>
      ) : (
        <LoginForm
          icon={icon ?? <ChefHat className="size-10" strokeWidth={1.5} />}
          title={title ?? t('auth.title')}
          hint={t('auth.hint')}
          submitLabel={t('auth.submit')}
          submittingLabel={t('auth.submitting')}
          onSubmit={signIn}
        />
      )}
    </div>
  )
}
