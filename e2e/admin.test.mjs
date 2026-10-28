// The admin panel as an administrator and as a manager: every page opens
// without errors, a dish switched off shows to guests, managers see only
// their part.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { launch, sleep } from './cdp.mjs'
import { WEB, api, signIn, token } from './lib.mjs'

let browser
before(async () => {
  browser = await launch()
})
after(() => browser?.close())

test('administrator: every page opens', { timeout: 120_000 }, async () => {
  const p = await browser.page(1440, 900)
  await signIn(p, `${WEB}/admin/`, 'admin')
  for (const [path, marker] of [
    ['orders', 'Kun boʻyicha barcha buyurtmalar'],
    ['reports', 'Biznes kunlari boʻyicha'],
    ['menu', 'Kategoriyalar'],
    ['tables', 'Robot nuqtasi'],
    ['robots', 'Xaritani oʻqish'],
    ['staff', 'Oxirgi kirish'],
    ['screens', 'Robot ekranlari'],
    ['logs', 'Harakatlar'],
    ['settings', 'Kun boshlanishi'],
  ]) {
    await p.goto(`${WEB}/admin/${path}`)
    try {
      await p.waitText(marker, 15_000)
    } catch (err) {
      await p.shot(`admin-${path}`)
      throw new Error(`/admin/${path}: ${err.message}`)
    }
  }
  assert.deepEqual(p.errors, [])
})

test('a dish switched off in the panel is off for guests', { timeout: 60_000 }, async () => {
  const manager = await token('menejer')
  const { dishes } = await api('/admin/menu', { token: manager })
  const dish = dishes.find((d) => d.active && d.available)
  assert.ok(dish, 'needs an available dish')
  const p = await browser.page(1440, 900)
  await signIn(p, `${WEB}/admin/menu`, 'menejer')
  await p.waitText('Kategoriyalar')
  await sleep(500)
  const flip = `(() => {
    const row = [...document.querySelectorAll('tbody tr')].find(r => r.querySelector('td:nth-child(2) .font-medium')?.textContent === ${JSON.stringify(dish.name.uz)})
    row.querySelector('[role=switch]').click()
  })()`
  try {
    await p.eval(flip)
    await sleep(1000)
    let now = (await api('/admin/menu', { token: manager })).dishes.find((d) => d.id === dish.id)
    assert.equal(now.available, false, 'the switch should turn the dish off')
    await p.eval(flip)
    await sleep(1000)
    now = (await api('/admin/menu', { token: manager })).dishes.find((d) => d.id === dish.id)
    assert.equal(now.available, true, 'and back on')
  } finally {
    await api(`/admin/dishes/${dish.id}/availability`, { method: 'PATCH', token: manager, body: { available: true } })
  }
})

test('manager: orders, reports, menu, screens and journals only', { timeout: 60_000 }, async () => {
  const p = await browser.page(1440, 900)
  await signIn(p, `${WEB}/admin/`, 'menejer')
  await p.waitText('Kun boʻyicha barcha buyurtmalar')
  const nav = await p.eval(`[...document.querySelectorAll('aside nav a')].map(a => a.textContent.trim())`)
  assert.deepEqual(nav, ['Buyurtmalar', 'Hisobotlar', 'Menyu', 'Ekranlar', 'Jurnallar', 'Oshxona ekrani'])
  await p.goto(`${WEB}/admin/staff`)
  await p.waitText('faqat administrator uchun')
})
