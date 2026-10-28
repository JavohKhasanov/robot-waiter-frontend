import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Check, Hourglass, Loader2, Navigation, QrCode, TriangleAlert } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useApplyTheme } from '@/hooks/use-theme'
import { ApiError } from '@/lib/api/client'
import { publicApi } from '@/lib/api/public'
import type { CallStatus } from '@/lib/api/types'
import { localeNames } from '@/lib/i18n/messages'
import { pick } from '@/lib/i18n/pick'
import { cn } from '@/lib/utils'

const open = (s?: CallStatus) => s === 'waiting' || s === 'sent' || s === 'arrived'

/**
 * A guest's phone after scanning their table's code: one button calls a
 * robot to the table, then the page follows it until it arrives.
 */
export function CallPage({ token }: { token: string }) {
  useApplyTheme('light')
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const key = ['public', 'call', token]
  const q = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => publicApi.page(token, signal),
    refetchInterval: (query) => (open(query.state.data?.call?.status) ? 3_000 : 20_000),
    retry: (n, err) => !(err instanceof ApiError && err.status === 404) && n < 2,
  })
  const [problem, setProblem] = useState<string | null>(null)
  const page = q.data

  // Once, on the first answer: the phone's language when the restaurant
  // offers it, else the restaurant's own. The switch below changes it.
  const chosen = useRef(false)
  useEffect(() => {
    if (!page || chosen.current) return
    chosen.current = true
    const phone = navigator.language.slice(0, 2)
    void i18n.changeLanguage(page.locales.includes(phone) ? phone : page.default_locale)
  }, [page, i18n])
  useEffect(() => {
    document.documentElement.lang = i18n.language
  }, [i18n.language])

  const onError = (err: Error) => {
    if (err instanceof ApiError && err.status === 429) setProblem(t('callPage.tooSoon'))
    else if (err instanceof ApiError && err.code === 'table_has_no_point') setProblem(t('callPage.noPoint'))
    else setProblem(t('callPage.failedRequest'))
  }
  const call = useMutation({
    mutationFn: () => publicApi.call(token),
    onMutate: () => setProblem(null),
    onError,
    onSettled: () => void qc.invalidateQueries({ queryKey: key }),
  })
  const cancel = useMutation({
    mutationFn: () => publicApi.cancel(token),
    onError,
    onSettled: () => void qc.invalidateQueries({ queryKey: key }),
  })

  if (q.isPending) {
    return (
      <Frame>
        <Loader2 className="mx-auto size-10 animate-spin text-muted-foreground" />
      </Frame>
    )
  }
  if (!page) {
    const unknown = q.error instanceof ApiError && q.error.status === 404
    return (
      <Frame>
        <Status icon={unknown ? QrCode : TriangleAlert} tone="late" text={t(unknown ? 'callPage.unknown' : 'callPage.failedRequest')} />
      </Frame>
    )
  }

  const c = page.call
  const status = c?.status
  return (
    <Frame>
      <div className="space-y-1 text-center">
        <p className="text-lg text-muted-foreground">{page.restaurant}</p>
        <h1 className="text-5xl font-bold tracking-tight">{t('callPage.table', { number: page.table.number })}</h1>
        <p className="text-muted-foreground">{pick(page.table.name, i18n.language, page.default_locale)}</p>
      </div>

      {status === 'waiting' && <Status icon={Hourglass} tone="wait" text={t('callPage.waiting')} />}
      {status === 'sent' && <Status icon={Navigation} tone="brand" pulse text={c?.robot ? t('callPage.sent', { robot: c.robot }) : t('callPage.sentNoName')} />}
      {status === 'arrived' && <Status icon={Bot} tone="ready" text={t('callPage.arrived')} />}
      {status === 'done' && <Status icon={Check} tone="ready" text={t('callPage.done')} />}
      {status === 'cancelled' && <Status icon={Check} tone="muted" text={t('callPage.cancelled')} />}
      {status === 'failed' && <Status icon={TriangleAlert} tone="late" text={t('callPage.failed')} />}
      {problem && <p className="rounded-xl bg-status-late/10 p-4 text-center text-status-late">{problem}</p>}

      {open(status) ? (
        status !== 'arrived' && (
          <Button variant="outline" className="h-14 w-full rounded-2xl text-lg" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {t('callPage.cancel')}
          </Button>
        )
      ) : (
        <div className="space-y-3">
          <Button className="h-16 w-full rounded-2xl text-xl font-semibold" disabled={call.isPending} onClick={() => call.mutate()}>
            {call.isPending ? <Loader2 className="size-6 animate-spin" /> : <Bot className="size-6" />}
            {t('callPage.call')}
          </Button>
          <p className="text-center text-sm text-muted-foreground">{t('callPage.hint')}</p>
        </div>
      )}

      {page.locales.length > 1 && (
        <div role="radiogroup" className="mx-auto flex rounded-full bg-muted p-1">
          {page.locales.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={l === i18n.language}
              lang={l}
              onClick={() => void i18n.changeLanguage(l)}
              className={cn('rounded-full px-4 py-1.5 text-sm font-medium', l === i18n.language ? 'bg-card shadow-sm ring-1 ring-border' : 'text-muted-foreground')}
            >
              {localeNames[l] ?? l}
            </button>
          ))}
        </div>
      )}
    </Frame>
  )
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8">{children}</div>
    </main>
  )
}

const tones = {
  wait: 'bg-status-waiting/15 text-foreground',
  brand: 'bg-brand-soft text-brand-soft-foreground',
  ready: 'bg-status-ready/15 text-foreground',
  late: 'bg-status-late/10 text-status-late',
  muted: 'bg-muted text-muted-foreground',
}

function Status({ icon: Icon, tone, text, pulse }: { icon: typeof Bot; tone: keyof typeof tones; text: string; pulse?: boolean }) {
  return (
    <div role="status" className={cn('flex flex-col items-center gap-4 rounded-3xl p-6 text-center', tones[tone])}>
      <span className="relative grid size-16 place-items-center">
        {pulse && <span className="absolute inset-0 animate-ping rounded-full bg-brand/20 [animation-duration:2s]" />}
        <Icon className="size-10" strokeWidth={1.75} />
      </span>
      <p className="text-xl leading-snug font-medium">{text}</p>
    </div>
  )
}
