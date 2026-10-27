import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Loader2, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { type StaffUser, adminApi, adminKeys } from '@/lib/api/admin'
import { type StaffRole, useStaff } from '@/lib/auth/staff'
import { cn } from '@/lib/utils'
import { AdminOnly, PageHeader } from './admin-shell'
import { Field, fieldErrors, useAgo, useErrorText } from './form'

const ROLES: StaffRole[] = ['cook', 'manager', 'admin']

/** Staff accounts and their roles (TZ 5.3.4). */
export function StaffPage() {
  return (
    <AdminOnly>
      <StaffList />
    </AdminOnly>
  )
}

function StaffList() {
  const { t } = useTranslation()
  const me = useStaff((s) => s.user?.id)
  const ago = useAgo()
  const q = useQuery({ queryKey: adminKeys.users, queryFn: ({ signal }) => adminApi.users(signal) })
  const [edit, setEdit] = useState<StaffUser | 'new' | null>(null)
  const [password, setPassword] = useState<StaffUser | null>(null)

  return (
    <>
      <PageHeader
        title={t('admin.staff.title')}
        description={t('admin.staff.description')}
        actions={
          <Button onClick={() => setEdit('new')}>
            <Plus /> {t('admin.staff.add')}
          </Button>
        }
      />
      {!q.data ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : (
        <div className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t('admin.staff.name')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.staff.login')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.staff.role')}</th>
                <th className="px-4 py-2.5 font-medium">{t('admin.staff.lastLogin')}</th>
                <th className="w-24 px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {q.data.map((u) => (
                <tr key={u.id} className={cn(!u.active && 'opacity-55')}>
                  <td className="px-4 py-2.5 font-medium">
                    {u.name}
                    {u.id === me && <span className="ml-2 text-xs text-muted-foreground">({t('admin.staff.you')})</span>}
                    {!u.active && (
                      <Badge variant="outline" className="ml-2">
                        {t('admin.staff.blocked')}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[0.95em]">{u.login}</td>
                  <td className="px-4 py-2.5">{t(`admin.roles.${u.role}`)}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{ago(u.last_login_at)}</td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon" aria-label={t('admin.staff.setPassword')} onClick={() => setPassword(u)}>
                      <KeyRound />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={t('admin.common.edit')} onClick={() => setEdit(u)}>
                      <Pencil />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <UserDialog user={edit === 'new' ? null : edit} self={edit !== 'new' && edit.id === me} onClose={() => setEdit(null)} />}
      {password && <PasswordDialog user={password} onClose={() => setPassword(null)} />}
    </>
  )
}

function UserDialog({ user, self, onClose }: { user: StaffUser | null; self: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const [name, setName] = useState(user?.name ?? '')
  const [login, setLogin] = useState(user?.login ?? '')
  const [role, setRole] = useState<StaffRole>(user?.role ?? 'cook')
  const [pw, setPw] = useState('')
  const [active, setActive] = useState(user?.active ?? true)
  const save = useMutation({
    mutationFn: () =>
      user ? adminApi.updateUser(user.id, { name, role, active }) : adminApi.createUser({ name, login, role, password: pw }),
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      void qc.invalidateQueries({ queryKey: adminKeys.users })
      onClose()
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(save.error)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t(user ? 'admin.staff.edit' : 'admin.staff.add')}</DialogTitle>
        </DialogHeader>
        <form
          id="user-form"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <Field label={t('admin.staff.name')} error={errors.name}>
            {(id, invalid) => <Input id={id} required aria-invalid={invalid} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          {!user && (
            <>
              <Field label={t('admin.staff.login')} hint={t('admin.staff.loginHint')} error={errors.login}>
                {(id, invalid) => (
                  <Input id={id} required autoComplete="off" aria-invalid={invalid} value={login} onChange={(e) => setLogin(e.target.value.toLowerCase())} />
                )}
              </Field>
              <Field label={t('admin.staff.password')} hint={t('admin.staff.passwordHint')} error={errors.password}>
                {(id, invalid) => (
                  <Input id={id} type="password" required minLength={8} autoComplete="new-password" aria-invalid={invalid} value={pw} onChange={(e) => setPw(e.target.value)} />
                )}
              </Field>
            </>
          )}
          <Field label={t('admin.staff.role')} hint={self ? t('admin.staff.selfHint') : t(`admin.staff.roleHints.${role}`)} error={errors.role}>
            {(id) => (
              <NativeSelect id={id} disabled={self} value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`admin.roles.${r}`)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          {user && !self && (
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>
                <span className="font-medium">{t('admin.staff.canSignIn')}</span>
                <span className="block text-muted-foreground">{t('admin.staff.blockHint')}</span>
              </span>
              <Switch checked={active} onCheckedChange={setActive} />
            </label>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('admin.common.cancel')}
          </Button>
          <Button type="submit" form="user-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t('admin.common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PasswordDialog({ user, onClose }: { user: StaffUser; onClose: () => void }) {
  const { t } = useTranslation()
  const errText = useErrorText()
  const [pw, setPw] = useState('')
  const save = useMutation({
    mutationFn: () => adminApi.setPassword(user.id, pw),
    onSuccess: () => {
      toast.success(t('admin.staff.passwordSet', { name: user.name }))
      onClose()
    },
    onError: (e) => toast.error(errText(e)),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.staff.setPasswordFor', { name: user.name })}</DialogTitle>
        </DialogHeader>
        <form
          id="password-form"
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <Field label={t('admin.staff.newPassword')} hint={t('admin.staff.passwordResetHint')} error={fieldErrors(save.error).password}>
            {(id, invalid) => (
              <Input id={id} type="password" required minLength={8} autoComplete="new-password" aria-invalid={invalid} value={pw} onChange={(e) => setPw(e.target.value)} />
            )}
          </Field>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('admin.common.cancel')}
          </Button>
          <Button type="submit" form="password-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t('admin.common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
