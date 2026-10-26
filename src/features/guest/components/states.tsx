import { RotateCw, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

/** Mirrors the real layout so nothing jumps when the menu arrives. */
export function MenuSkeleton() {
  return (
    <div className="grid h-dvh grid-rows-[auto_1fr]" aria-busy>
      <div className="flex h-20 items-center gap-5 border-b bg-card px-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-11 w-36 rounded-full" />
        <Skeleton className="ml-auto h-14 w-96 rounded-full" />
      </div>
      <div className="grid min-h-0 grid-cols-[var(--rail-w)_1fr_var(--cart-w)]">
        <div className="space-y-2 px-3 py-5">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
        <div className="space-y-5 px-8 pt-6">
          <Skeleton className="h-10 w-72" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))] gap-5">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="border-l bg-card" />
      </div>
    </div>
  )
}

export function MenuError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="grid h-dvh place-items-center p-10">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-muted text-muted-foreground">
          <WifiOff className="size-11" strokeWidth={1.5} />
        </span>
        <div className="space-y-2">
          <h1 className="text-[2rem] font-semibold">{t('guest.menuError.title')}</h1>
          <p className="text-lg text-muted-foreground">{t('guest.menuError.body')}</p>
        </div>
        <Button onClick={onRetry} disabled={retrying} className="h-16 rounded-2xl px-8 text-lg">
          <RotateCw className={retrying ? 'size-5 animate-spin' : 'size-5'} />
          {t('guest.menuError.retry')}
        </Button>
      </div>
    </div>
  )
}

/** Thin bar shown while cached data is on screen but the server is unreachable. */
export function OfflineBanner() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-center justify-center gap-3 bg-foreground px-6 py-2.5 text-base text-background">
      <WifiOff className="size-5" />
      {t('guest.offline')}
    </div>
  )
}
