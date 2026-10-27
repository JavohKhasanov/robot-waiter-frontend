import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Unplug } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { type Screen, adminApi, adminKeys } from '@/lib/api/admin'
import { fullDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { PageHeader } from './admin-shell'
import { useAgo, useErrorText } from './form'

/** Paired robot screens; a lost or replaced one is unpaired here (TZ 10). */
export function ScreensPage() {
  const { t } = useTranslation()
  const ago = useAgo()
  const q = useQuery({ queryKey: adminKeys.screens, queryFn: ({ signal }) => adminApi.screens(signal) })
  const [revoke, setRevoke] = useState<Screen | null>(null)

  return (
    <>
      <PageHeader title={t('admin.screens.title')} description={t('admin.screens.description')} />
      {!q.data ? (
        <Skeleton className="h-48 rounded-lg" />
      ) : q.data.length === 0 ? (
        <p className="rounded-lg bg-card p-8 text-center text-muted-foreground ring-1 ring-border">{t('admin.screens.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t('admin.screens.name')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.screens.robot')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.screens.lastSeen')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.screens.paired')}</th>
                <th className="w-32 px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {q.data.map((d) => (
                <tr key={d.id} className={cn(d.revoked_at && 'opacity-55')}>
                  <td className="px-4 py-2.5">
                    <span className="font-medium">{d.name}</span>
                    <span className="ml-2 font-mono text-xs text-muted-foreground">{d.key_prefix}…</span>
                  </td>
                  <td className="px-4 py-2.5">{d.robot_name || <span className="text-muted-foreground">—</span>}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{ago(d.last_seen_at)}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{fullDay(d.created_at)}</td>
                  <td className="px-4 py-2 text-right">
                    {d.revoked_at ? (
                      <Badge variant="outline">{t('admin.screens.unpaired')}</Badge>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => setRevoke(d)}>
                        <Unplug /> {t('admin.screens.revoke')}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {revoke && <RevokeDialog screen={revoke} onClose={() => setRevoke(null)} />}
    </>
  )
}

function RevokeDialog({ screen, onClose }: { screen: Screen; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const run = useMutation({
    mutationFn: () => adminApi.revokeScreen(screen.id),
    onSuccess: () => {
      toast.success(t('admin.screens.revoked', { name: screen.name }))
      void qc.invalidateQueries({ queryKey: adminKeys.screens })
      onClose()
    },
    onError: (e) => toast.error(errText(e)),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.screens.revokeTitle', { name: screen.name })}</DialogTitle>
          <DialogDescription>{t('admin.screens.revokeBody')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('admin.common.cancel')}
          </Button>
          <Button variant="destructive" disabled={run.isPending} onClick={() => run.mutate()}>
            {run.isPending && <Loader2 className="animate-spin" />}
            {t('admin.screens.revoke')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
