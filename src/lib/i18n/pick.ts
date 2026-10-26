import type { Text } from '@/lib/api/types'

/** Text for locale, then the restaurant default, then anything non-empty. */
export function pick(text: Text | undefined, locale: string, fallback: string): string {
  if (!text) return ''
  return text[locale] || text[fallback] || Object.values(text).find(Boolean) || ''
}
