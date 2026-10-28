import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { signOut, useStaff } from '@/lib/auth/staff'
import { localeNames } from '@/lib/i18n/messages'
import type { ConnectionState } from '@/lib/realtime/socket'
import { cn } from '@/lib/utils'
import { useDevice } from '@/stores/device'

type Props = {
  connection: ConnectionState
  now: number
}

const LOCALES = ['uz', 'ru', 'en']

export function KitchenHeader({ connection, now }: Props) {
  const { t } = useTranslation()
  const locale = useDevice((s) => s.kitchenLocale)
  const setLocale = useDevice((s) => s.setKitchenLocale)
  const view = useDevice((s) => s.kitchenView)
  const setView = useDevice((s) => s.setKitchenView)
  const user = useStaff((s) => s.user)
  const live = connection === 'open'
  const clock = new Date(now).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <header className="flex h-[4.5rem] shrink-0 items-center gap-6 border-b bg-card px-6">
      <h1 className="text-[1.6rem] font-semibold tracking-[-0.01em]">{t('kitchen.title')}</h1>
      <span
        role="status"
        className={cn(
          'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-base font-medium',
          live ? 'bg-status-ready/15 text-status-ready' : 'bg-status-waiting/20 text-foreground',
        )}
      >
        <span className={cn('size-2.5 rounded-full', live ? 'bg-status-ready' : 'animate-pulse bg-status-waiting')} />
        {live ? t('kitchen.live') : t('kitchen.reconnecting')}
      </span>

      <div role="radiogroup" aria-label={t('hall.title')} className="ml-4 flex rounded-full bg-muted p-1">
        {(['board', 'hall'] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={v === view}
            onClick={() => setView(v)}
            className={cn(
              'h-12 rounded-full px-5 text-lg font-semibold',
              v === view ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground',
            )}
          >
            {t(v === 'board' ? 'hall.board' : 'hall.title')}
          </button>
        ))}
      </div>

      <div role="radiogroup" className="ml-auto flex rounded-full bg-muted p-1">
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={l === locale}
            aria-label={localeNames[l]}
            onClick={() => setLocale(l)}
            className={cn(
              'h-12 min-w-14 rounded-full px-4 text-base font-semibold uppercase',
              l === locale ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground',
            )}
          >
            {l}
          </button>
        ))}
      </div>
      <time className="tabular text-[1.8rem] font-semibold">{clock}</time>
      {user && (
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-muted px-4 text-base font-medium active:scale-95"
        >
          <span className="max-w-48 truncate">{user.name}</span>
          <LogOut className="size-5" aria-label={t('auth.logout')} />
        </button>
      )}
    </header>
  )
}
