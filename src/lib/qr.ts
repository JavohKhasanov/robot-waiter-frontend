import QRCode from 'qrcode'

/** The page a table's QR code opens: it calls a robot to that table. */
export const callUrl = (token: string) => `${window.location.origin}/c/${token}`

export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * Opens the browser's print dialog with one card per table: its number, the
 * code and the line to scan it, in every language a guest may read.
 */
export async function printTableCodes(restaurant: string, tables: { number: number; token: string }[]) {
  const cards = await Promise.all(
    tables.map(
      async (t) => `<section class="card">
  <p class="rest">${esc(restaurant)}</p>
  <p class="num">${t.number}</p>
  <div class="qr">${await qrSvg(callUrl(t.token))}</div>
  <p class="scan">Robotni chaqirish uchun skanerlang</p>
  <p class="scan">Отсканируйте, чтобы вызвать робота</p>
  <p class="scan">Scan to call the robot</p>
</section>`,
    ),
  )
  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(restaurant)} QR</title><style>
  @page { size: A4; margin: 12mm }
  body { margin: 0; font-family: system-ui, sans-serif; color: #111 }
  main { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm }
  .card { border: 1px solid #bbb; border-radius: 6mm; padding: 8mm; text-align: center; break-inside: avoid }
  .rest { margin: 0; font-size: 12pt; color: #555 }
  .num { margin: 2mm 0; font-size: 40pt; font-weight: 700 }
  .qr svg { width: 55mm; height: 55mm }
  .scan { margin: 1mm 0; font-size: 11pt }
</style></head><body><main>${cards.join('')}</main></body></html>`)
  w.document.close()
  w.focus()
  w.print()
}
