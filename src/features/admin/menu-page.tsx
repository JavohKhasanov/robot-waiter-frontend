import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ImageOff, Loader2, Pencil, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { type AdminCategory, type AdminDish, type AdminMenu, adminApi, adminKeys } from '@/lib/api/admin'
import type { Text } from '@/lib/api/types'
import { useStaff } from '@/lib/auth/staff'
import { pick } from '@/lib/i18n/pick'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { PageHeader } from './admin-shell'
import { Field, LocaleFields, fieldErrors, toMajor, toMinor, useErrorText } from './form'

/** Menu (TZ 5.3.1): administrators edit it, managers switch dishes on and off. */
export function MenuPage() {
  const { t, i18n } = useTranslation()
  const isAdmin = useStaff((s) => s.user?.role === 'admin')
  const q = useQuery({ queryKey: adminKeys.menu, queryFn: ({ signal }) => adminApi.menu(signal) })
  const [category, setCategory] = useState<string | 'all'>('all')
  const [editCat, setEditCat] = useState<AdminCategory | 'new' | null>(null)
  const [editDish, setEditDish] = useState<AdminDish | 'new' | null>(null)

  const menu = q.data
  const dishes = useMemo(
    () => (menu?.dishes ?? []).filter((d) => category === 'all' || d.category_id === category),
    [menu, category],
  )

  return (
    <>
      <PageHeader
        title={t('admin.menu.title')}
        description={isAdmin ? undefined : t('admin.menu.managerHint')}
        actions={
          isAdmin && (
            <>
              <Button variant="outline" onClick={() => setEditCat('new')}>
                <Plus /> {t('admin.menu.addCategory')}
              </Button>
              <Button disabled={!menu?.categories.length} onClick={() => setEditDish('new')}>
                <Plus /> {t('admin.menu.addDish')}
              </Button>
            </>
          )
        }
      />
      {!menu ? (
        <Skeleton className="h-96 rounded-lg" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
          <Categories
            menu={menu}
            selected={category}
            onSelect={setCategory}
            onEdit={isAdmin ? setEditCat : undefined}
            locale={i18n.language}
          />
          <Dishes menu={menu} dishes={dishes} locale={i18n.language} onEdit={isAdmin ? setEditDish : undefined} />
        </div>
      )}
      {menu && editCat && <CategoryDialog menu={menu} category={editCat === 'new' ? null : editCat} onClose={() => setEditCat(null)} />}
      {menu && editDish && (
        <DishDialog
          menu={menu}
          dish={editDish === 'new' ? null : editDish}
          defaultCategory={category === 'all' ? menu.categories[0]?.id : category}
          onClose={() => setEditDish(null)}
        />
      )}
    </>
  )
}

function Categories({
  menu,
  selected,
  onSelect,
  onEdit,
  locale,
}: {
  menu: AdminMenu
  selected: string
  onSelect: (id: string | 'all') => void
  onEdit?: (c: AdminCategory) => void
  locale: string
}) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const move = useMutation({
    mutationFn: (ids: string[]) => adminApi.reorder('categories', ids),
    onSettled: () => qc.invalidateQueries({ queryKey: adminKeys.menu }),
    onError: (e) => toast.error(errText(e)),
  })
  const swap = (i: number, j: number) => {
    const ids = menu.categories.map((c) => c.id)
    ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
    move.mutate(ids)
  }
  const count = (id: string) => menu.dishes.filter((d) => d.category_id === id && d.active).length

  return (
    <section className="h-fit rounded-lg bg-card p-2 ring-1 ring-border">
      <h2 className="px-2 pt-1 pb-2 text-sm font-semibold text-muted-foreground">{t('admin.menu.categories')}</h2>
      <ul className="space-y-0.5">
        <li>
          <button
            type="button"
            onClick={() => onSelect('all')}
            className={cn('w-full rounded-md px-2 py-1.5 text-left text-sm', selected === 'all' ? 'bg-muted font-medium' : 'hover:bg-muted/60')}
          >
            {t('admin.menu.allCategories')}
          </button>
        </li>
        {menu.categories.map((c, i) => (
          <li key={c.id} className="group flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              className={cn(
                'flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm',
                selected === c.id ? 'bg-muted font-medium' : 'hover:bg-muted/60',
                !c.active && 'text-muted-foreground line-through',
              )}
            >
              <span className="truncate">{pick(c.name, locale, menu.default_locale)}</span>
              <span className="tabular text-xs text-muted-foreground">{count(c.id)}</span>
            </button>
            {onEdit && (
              <span className="flex opacity-60 group-hover:opacity-100">
                <Button variant="ghost" size="icon" className="size-7" disabled={i === 0 || move.isPending} aria-label={t('admin.common.moveUp')} onClick={() => swap(i, i - 1)}>
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  disabled={i === menu.categories.length - 1 || move.isPending}
                  aria-label={t('admin.common.moveDown')}
                  onClick={() => swap(i, i + 1)}
                >
                  <ArrowDown />
                </Button>
                <Button variant="ghost" size="icon" className="size-7" aria-label={t('admin.common.edit')} onClick={() => onEdit(c)}>
                  <Pencil />
                </Button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {menu.categories.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">{t('admin.menu.noCategories')}</p>}
    </section>
  )
}

function Dishes({ menu, dishes, locale, onEdit }: { menu: AdminMenu; dishes: AdminDish[]; locale: string; onEdit?: (d: AdminDish) => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const currency = { code: menu.currency, exponent: menu.currency_exponent }
  const available = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => adminApi.setAvailable(id, on),
    onSuccess: (d) =>
      qc.setQueryData<AdminMenu>(adminKeys.menu, (m) => m && { ...m, dishes: m.dishes.map((x) => (x.id === d.id ? d : x)) }),
    onError: (e) => toast.error(errText(e)),
  })
  const catName = (id: string) => pick(menu.categories.find((c) => c.id === id)?.name ?? {}, locale, menu.default_locale)

  if (dishes.length === 0) {
    return <p className="rounded-lg bg-card p-8 text-center text-muted-foreground ring-1 ring-border">{t('admin.menu.noDishes')}</p>
  }
  return (
    <div className="overflow-x-auto rounded-lg bg-card ring-1 ring-border">
      <table className="w-full text-sm">
        <thead className="border-b text-left text-xs text-muted-foreground">
          <tr>
            <th className="w-16 px-3 py-2.5 font-medium" />
            <th className="px-3 py-2.5 font-medium">{t('admin.menu.fields.name')}</th>
            <th className="px-3 py-2.5 text-right font-medium">{t('admin.menu.fields.price')}</th>
            <th className="px-3 py-2.5 font-medium">{t('admin.menu.fields.available')}</th>
            {onEdit && <th className="w-12 px-3 py-2.5" />}
          </tr>
        </thead>
        <tbody className="divide-y">
          {dishes.map((d) => (
            <tr key={d.id} className={cn(!d.active && 'opacity-55')}>
              <td className="px-3 py-2">
                {d.image ? (
                  <img src={d.image.thumb_url} alt="" className="aspect-[4/3] w-14 rounded object-cover" loading="lazy" />
                ) : (
                  <span className="grid aspect-[4/3] w-14 place-items-center rounded bg-muted text-muted-foreground">
                    <ImageOff className="size-4" />
                  </span>
                )}
              </td>
              <td className="px-3 py-2">
                <div className="font-medium">{pick(d.name, locale, menu.default_locale)}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span>{catName(d.category_id)}</span>
                  {d.prep_minutes != null && <span>· {t('admin.menu.minutes', { count: d.prep_minutes })}</span>}
                  {d.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {t(`admin.menu.tags.${tag}` as 'admin.menu.tags.new', { defaultValue: tag })}
                    </Badge>
                  ))}
                  {!d.active && <Badge variant="outline">{t('admin.menu.hidden')}</Badge>}
                </div>
              </td>
              <td className="tabular px-3 py-2 text-right whitespace-nowrap">{formatMoney(d.price, currency, locale)}</td>
              <td className="px-3 py-2">
                <Switch
                  checked={d.available}
                  disabled={available.isPending}
                  aria-label={t('admin.menu.fields.available')}
                  onCheckedChange={(on) => available.mutate({ id: d.id, on })}
                />
              </td>
              {onEdit && (
                <td className="px-3 py-2">
                  <Button variant="ghost" size="icon" aria-label={t('admin.common.edit')} onClick={() => onEdit(d)}>
                    <Pencil />
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CategoryDialog({ menu, category, onClose }: { menu: AdminMenu; category: AdminCategory | null; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const [name, setName] = useState<Text>(category?.name ?? {})
  const [active, setActive] = useState(category?.active ?? true)
  const save = useMutation({
    mutationFn: () => adminApi.saveCategory(category?.id ?? null, { name, active }),
    onSuccess: () => {
      toast.success(t('admin.common.saved'))
      void qc.invalidateQueries({ queryKey: adminKeys.menu })
      onClose()
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(save.error)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t(category ? 'admin.menu.editCategory' : 'admin.menu.addCategory')}</DialogTitle>
        </DialogHeader>
        <form
          id="category-form"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <LocaleFields
            label={t('admin.menu.fields.name')}
            value={name}
            onChange={setName}
            locales={menu.locales}
            defaultLocale={menu.default_locale}
            error={errors.name}
            required
          />
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              <span className="font-medium">{t('admin.menu.fields.active')}</span>
              <span className="block text-muted-foreground">{t('admin.menu.categoryActiveHint')}</span>
            </span>
            <Switch checked={active} onCheckedChange={setActive} />
          </label>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('admin.common.cancel')}
          </Button>
          <Button type="submit" form="category-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t('admin.common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DishDialog({
  menu,
  dish,
  defaultCategory,
  onClose,
}: {
  menu: AdminMenu
  dish: AdminDish | null
  defaultCategory?: string
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const errText = useErrorText()
  const exp = menu.currency_exponent
  const [form, setForm] = useState({
    category_id: dish?.category_id ?? defaultCategory ?? '',
    name: dish?.name ?? ({} as Text),
    description: dish?.description ?? ({} as Text),
    price: dish ? toMajor(dish.price, exp) : '',
    prep: dish?.prep_minutes != null ? String(dish.prep_minutes) : '',
    tags: dish?.tags ?? [],
    available: dish?.available ?? true,
    active: dish?.active ?? true,
  })
  const [current, setCurrent] = useState(dish)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))

  const price = toMinor(form.price, exp)
  const save = useMutation({
    mutationFn: () =>
      adminApi.saveDish(current?.id ?? null, {
        category_id: form.category_id,
        name: form.name,
        description: form.description,
        price: price ?? -1,
        prep_minutes: form.prep === '' ? null : Number(form.prep),
        tags: form.tags,
        available: form.available,
        active: form.active,
      }),
    onSuccess: (d) => {
      void qc.invalidateQueries({ queryKey: adminKeys.menu })
      if (current) {
        toast.success(t('admin.common.saved'))
        onClose()
      } else {
        // Stay open so a photo can be added to the dish just created.
        setCurrent(d)
        toast.success(t('admin.menu.createdAddPhoto'))
      }
    },
    onError: (e) => toast.error(errText(e)),
  })
  const upload = useMutation({
    mutationFn: (file: File) => adminApi.uploadImage(current!.id, file),
    onSuccess: (d) => {
      setCurrent(d)
      void qc.invalidateQueries({ queryKey: adminKeys.menu })
    },
    onError: (e) => toast.error(errText(e)),
  })
  const errors = fieldErrors(save.error)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t(current ? 'admin.menu.editDish' : 'admin.menu.addDish')}</DialogTitle>
        </DialogHeader>
        <form
          id="dish-form"
          className="grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          <div className="space-y-4">
            <Field label={t('admin.menu.fields.category')} error={errors.category_id}>
              {(id, invalid) => (
                <NativeSelect id={id} aria-invalid={invalid} value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                  {menu.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pick(c.name, i18n.language, menu.default_locale)}
                    </option>
                  ))}
                </NativeSelect>
              )}
            </Field>
            <LocaleFields
              label={t('admin.menu.fields.name')}
              value={form.name}
              onChange={(v) => set('name', v)}
              locales={menu.locales}
              defaultLocale={menu.default_locale}
              error={errors.name}
              required
            />
            <LocaleFields
              label={t('admin.menu.fields.description')}
              value={form.description}
              onChange={(v) => set('description', v)}
              locales={menu.locales}
              defaultLocale={menu.default_locale}
              error={errors.description}
              multiline
            />
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label={`${t('admin.menu.fields.price')}, ${menu.currency}`} error={errors.price ?? (form.price !== '' && price === null ? t('admin.common.notANumber') : undefined)}>
                {(id, invalid) => (
                  <Input id={id} inputMode="decimal" aria-invalid={invalid} value={form.price} onChange={(e) => set('price', e.target.value)} required />
                )}
              </Field>
              <Field label={t('admin.menu.fields.prepMinutes')} error={errors.prep_minutes}>
                {(id, invalid) => (
                  <Input id={id} type="number" min={0} max={240} aria-invalid={invalid} value={form.prep} onChange={(e) => set('prep', e.target.value)} />
                )}
              </Field>
            </div>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{t('admin.menu.fields.tags')}</legend>
              <div className="flex flex-wrap gap-1.5">
                {menu.tags.map((tag) => {
                  const on = form.tags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set('tags', on ? form.tags.filter((x) => x !== tag) : [...form.tags, tag])}
                      className={cn(
                        'rounded-full px-3 py-1 text-sm ring-1',
                        on ? 'bg-brand-soft text-brand-soft-foreground ring-brand/30' : 'ring-border hover:bg-muted',
                      )}
                    >
                      {t(`admin.menu.tags.${tag}` as 'admin.menu.tags.new', { defaultValue: tag })}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>
                <span className="font-medium">{t('admin.menu.fields.available')}</span>
                <span className="block text-muted-foreground">{t('admin.menu.availableHint')}</span>
              </span>
              <Switch checked={form.available} onCheckedChange={(v) => set('available', v)} />
            </label>
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>
                <span className="font-medium">{t('admin.menu.fields.active')}</span>
                <span className="block text-muted-foreground">{t('admin.menu.activeHint')}</span>
              </span>
              <Switch checked={form.active} onCheckedChange={(v) => set('active', v)} />
            </label>
            <div className="space-y-1.5">
              <p className="text-sm font-medium">{t('admin.menu.fields.photo')}</p>
              {current ? (
                <div className="flex items-center gap-3">
                  {current.image ? (
                    <img src={current.image.thumb_url} alt="" className="aspect-[4/3] w-28 rounded-md object-cover ring-1 ring-border" />
                  ) : (
                    <span className="grid aspect-[4/3] w-28 place-items-center rounded-md bg-muted text-muted-foreground">
                      <ImageOff className="size-5" />
                    </span>
                  )}
                  <label className={cn('cursor-pointer', upload.isPending && 'pointer-events-none opacity-60')}>
                    <span className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted">
                      {upload.isPending && <Loader2 className="size-4 animate-spin" />}
                      {t(current.image ? 'admin.menu.changePhoto' : 'admin.menu.uploadPhoto')}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) upload.mutate(f)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t('admin.menu.photoAfterSave')}</p>
              )}
              <p className="text-xs text-muted-foreground">{t('admin.menu.photoHint')}</p>
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t(current && !dish ? 'admin.common.done' : 'admin.common.cancel')}
          </Button>
          <Button type="submit" form="dish-form" disabled={save.isPending || price === null}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {t('admin.common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
