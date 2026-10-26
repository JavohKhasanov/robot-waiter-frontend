import type { Currency } from './api/types'

// Short local names; Intl's defaults are either ISO codes or long names.
const currencyLabels: Record<string, Record<string, string>> = {
  UZS: { uz: 'soʻm', ru: 'сум', en: 'UZS' },
}

// Digit grouping is done here rather than by Intl: browsers and Android
// WebViews ship reduced locale data, and without it "uz" silently falls back
// to "65,000". A price list must look the same on every device.
const numberStyle: Record<string, { group: string; decimal: string }> = {
  uz: { group: ' ', decimal: ',' },
  ru: { group: ' ', decimal: ',' },
  en: { group: ',', decimal: '.' },
}

export type MoneyParts = { amount: string; currency: string }

/** Formats an amount in minor units, e.g. 6500000 UZS -> "65 000" + "soʻm". */
export function moneyParts(minor: number, currency: Currency, locale: string): MoneyParts {
  return { amount: formatAmount(minor, currency.exponent, locale), currency: currencyLabel(currency.code, locale) }
}

export function formatMoney(minor: number, currency: Currency, locale: string): string {
  const p = moneyParts(minor, currency, locale)
  return `${p.amount} ${p.currency}`
}

function formatAmount(minor: number, exponent: number, locale: string): string {
  const style = numberStyle[locale] ?? numberStyle.en!
  const negative = minor < 0
  const abs = Math.abs(Math.trunc(minor))
  const scale = 10 ** exponent
  const whole = Math.floor(abs / scale)
  const fraction = abs % scale

  let s = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, style.group)
  if (fraction > 0) s += style.decimal + String(fraction).padStart(exponent, '0')
  return negative ? `−${s}` : s
}

function currencyLabel(code: string, locale: string): string {
  const own = currencyLabels[code]?.[locale]
  if (own) return own
  try {
    const part = new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
      .formatToParts(0)
      .find((p) => p.type === 'currency')
    return part?.value ?? code
  } catch {
    return code
  }
}
