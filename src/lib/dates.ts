// Dates are formatted here rather than by Intl alone: browsers and Android
// WebViews ship without Uzbek date data and fall back to "M10 27".

const uzMonths = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek']
const uzWeekdays = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'] // Sunday first, like getDay()

/** "Se, 27 okt" for a business date "2026-10-27". */
export function dayLabel(date: string, locale: string): string {
  const d = new Date(`${date}T12:00:00`)
  if (locale === 'uz') return `${uzWeekdays[d.getDay()]}, ${d.getDate()} ${uzMonths[d.getMonth()]}`
  return d.toLocaleDateString(locale === 'en' ? 'en-GB' : locale, { weekday: 'short', day: 'numeric', month: 'short' })
}

/** "27.10" for chart axes, the same in every language. */
export function shortDay(date: string): string {
  const [, m, d] = date.split('-')
  return `${Number(d)}.${m}`
}

/** "27.10.2026" for a timestamp, in local time. */
export function fullDay(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}
