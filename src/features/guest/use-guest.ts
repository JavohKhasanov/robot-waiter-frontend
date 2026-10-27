import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { guestApi } from '@/lib/api/guest'
import type { Dish, GuestMenu, Text } from '@/lib/api/types'
import { pick } from '@/lib/i18n/pick'
import { formatMoney, moneyParts } from '@/lib/money'
import { useCart } from './cart-store'

export const guestKeys = {
  menu: ['guest', 'menu'] as const,
  tables: ['guest', 'tables'] as const,
}

export function useMenuQuery(enabled = true) {
  return useQuery({
    enabled,
    queryKey: guestKeys.menu,
    queryFn: ({ signal }) => guestApi.menu(signal),
    // A dish switched off in the admin panel greys out here within half a
    // minute, no reload (TZ 17-14).
    staleTime: 15_000,
    refetchInterval: 30_000,
  })
}

export function useTablesQuery(enabled = true) {
  return useQuery({
    enabled,
    queryKey: guestKeys.tables,
    queryFn: ({ signal }) => guestApi.tables(signal),
    staleTime: 5 * 60_000,
  })
}

/**
 * Locale-aware helpers for the guest screen. The guest's language lives in
 * the cart session; until they pick one, the restaurant default applies.
 */
export function useGuestLocale(menu: GuestMenu | undefined) {
  const { i18n } = useTranslation()
  const chosen = useCart((s) => s.locale)
  const fallback = menu?.restaurant.default_locale ?? 'uz'
  const locale = chosen && (menu?.restaurant.locales.includes(chosen) ?? true) ? chosen : fallback

  useEffect(() => {
    if (i18n.language !== locale) void i18n.changeLanguage(locale)
    document.documentElement.lang = locale
  }, [i18n, locale])

  return useMemo(() => {
    const currency = menu?.restaurant.currency ?? { code: 'UZS', exponent: 2 }
    return {
      locale,
      text: (t: Text | undefined) => pick(t, locale, fallback),
      money: (minor: number) => formatMoney(minor, currency, locale),
      moneyParts: (minor: number) => moneyParts(minor, currency, locale),
    }
  }, [locale, fallback, menu?.restaurant.currency])
}

export type GuestLocale = ReturnType<typeof useGuestLocale>

export function indexDishes(menu: GuestMenu | undefined) {
  const map = new Map<string, Dish>()
  for (const d of menu?.dishes ?? []) map.set(d.id, d)
  return map
}
