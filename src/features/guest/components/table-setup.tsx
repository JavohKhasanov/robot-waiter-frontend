import { useTranslation } from 'react-i18next'
import type { Table, Text } from '@/lib/api/types'
import { pick } from '@/lib/i18n/pick'
import { cn } from '@/lib/utils'
import { useDevice } from '@/stores/device'

type Props = {
  tables: Table[]
  locale: string
  fallbackLocale: string
}

/** First-run step: staff tell the screen which table it serves. */
export function TableSetup({ tables, locale, fallbackLocale }: Props) {
  const { t } = useTranslation()
  const current = useDevice((s) => s.tableId)
  const setTable = useDevice((s) => s.setTable)
  const text = (x: Text) => pick(x, locale, fallbackLocale)

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col justify-center gap-8 px-10 py-12">
      <div className="space-y-2">
        <h1 className="text-[2.4rem] leading-tight font-semibold tracking-[-0.02em]">{t('guest.setup.title')}</h1>
        <p className="text-lg text-muted-foreground">{t('guest.setup.hint')}</p>
      </div>
      {tables.length === 0 ? (
        <p className="rounded-2xl bg-muted p-6 text-lg">{t('guest.setup.empty')}</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-4">
          {tables.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTable(tb.id)}
              className={cn(
                'flex h-36 flex-col items-start justify-between rounded-2xl bg-card p-5 text-left ring-1 ring-border transition-transform active:scale-[0.97]',
                tb.id === current && 'ring-2 ring-brand',
              )}
            >
              <span className="tabular text-[2.6rem] leading-none font-semibold tracking-[-0.02em]">{tb.number}</span>
              <span className="text-base text-muted-foreground">{text(tb.name)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
