// The whole delivery as people do it: guests order on the robot screen, the
// cook loads two tables onto the robot and sends it, the robot screen guards
// the trays at each table, the robot comes back. Needs the dev stack and a
// ready robot (the in-memory Demo robot, or the simulator: `make sim`).
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { launch, sleep } from './cdp.mjs'
import { WEB, api, signIn, token } from './lib.mjs'

let browser, cook, admin, key, robot, trip
const failShots = []

before(async () => {
  ;[cook, admin] = await Promise.all([token('oshpaz'), token('admin')])
  const { robots } = await api('/kitchen/robots', { token: cook })
  robot = robots.find((r) => (process.env.ROBOT ? r.name === process.env.ROBOT : r.online && r.ready && r.faults.length === 0))
  assert.ok(robot, 'no robot online and ready; start one (make sim && make sim-robot) or set ROBOT')
  ;({ key } = await api('/devices/pair', { method: 'POST', body: { login: 'menejer', password: process.env.DEMO_PASSWORD, name: 'e2e robot screen' } }))
  await api('/guest/device/robot', { method: 'PUT', key, body: { robot_id: robot.id } })
  browser = await launch()
})

after(async () => {
  if (trip) await api(`/kitchen/trips/${trip}/cancel`, { method: 'POST', token: cook, body: { reason: 'e2e cleanup' } }).catch(() => {})
  await api('/guest/device/robot', { method: 'PUT', key, body: { robot_id: null } }).catch(() => {})
  const screens = await api('/admin/devices', { token: admin }).catch(() => ({ devices: [] }))
  for (const d of screens.devices.filter((d) => d.name === 'e2e robot screen' && !d.revoked_at)) {
    await api(`/admin/devices/${d.id}`, { method: 'DELETE', token: admin }).catch(() => {})
  }
  browser?.close()
  if (failShots.length) console.log('screenshots:', failShots.join(', '))
})

test('two tables in one trip, a wrong tray caught, the robot comes back', { timeout: 300_000 }, async () => {
  // Two tables standing at points of this robot's map.
  const { tables, points } = await api('/admin/tables', { token: admin })
  const mine = new Set(points.filter((p) => p.robot_id === robot.id && p.kind === 'delivery').map((p) => p.id))
  const [t1, t2] = tables.filter((t) => t.active && mine.has(t.point_id)).map((t) => t.number)
  assert.ok(t1 && t2, `robot ${robot.name} needs two tables on its map points`)

  const guestTables = (await api('/guest/tables', { key })).tables
  const dish = (await api('/guest/menu', { key })).dishes.find((d) => d.available)
  for (const n of [t1, t2]) {
    const o = await api('/guest/orders', {
      method: 'POST', key,
      body: { table_id: guestTables.find((t) => t.number === n).id, locale: 'uz', items: [{ dish_id: dish.id, quantity: 1 }] },
    })
    await api(`/kitchen/orders/${o.id}/start`, { method: 'POST', token: cook })
    await api(`/kitchen/orders/${o.id}/ready`, { method: 'POST', token: cook })
  }

  const k = await browser.page(1920, 1080)
  const g = await browser.page(1920, 1080)
  try {
    await signIn(k, `${WEB}/kitchen/`, 'oshpaz')
    await k.waitText('Smenani boshlash')
    await k.click('Smenani boshlash')
    await k.waitText('Robotga yuklash')
    await k.eval(`(() => {
      const card = [...document.querySelectorAll('article')].find(a => a.querySelector('h3')?.textContent === ${JSON.stringify(robot.name)})
      ;[...card.querySelectorAll('button')].find(b => b.textContent.includes('Robotga yuklash')).click()
    })()`)
    await k.waitText('buyurtmalarni tanlang')
    // The newest ready order of each table.
    await k.eval(`(() => {
      for (const n of [${t1}, ${t2}]) {
        const tiles = [...document.querySelectorAll('[role=dialog] button[aria-pressed=false]')].filter(b => new RegExp('Stol ' + n + '(?!\\\\d)').test(b.textContent))
        tiles.at(-1)?.click()
      }
    })()`)
    await sleep(300)
    await k.click('Yuklashni boshlash', '[role=dialog] button')
    await k.waitText('Har bir tokchani')
    trip = (await api('/kitchen/trips', { token: cook })).trips.find((t) => t.robot_id === robot.id && t.status === 'loading')?.id
    assert.ok(trip, 'the trip was not created')

    await g.goto(`${WEB}/`)
    await g.eval(`localStorage.setItem('rw.device.v2', JSON.stringify({ state: { deviceKey: ${JSON.stringify(key)}, deviceRevoked: false, tableId: null, theme: null, kitchenLocale: 'uz', adminLocale: 'uz', recentOrders: [] }, version: 0 }))`)
    await g.goto(`${WEB}/guest/`)
    await g.waitText('Yuklanmoqda')

    await k.eval(`(() => {
      const card = [...document.querySelectorAll('article')].find(a => a.textContent.includes('Har bir tokchani'))
      card.querySelectorAll('li button[aria-pressed=false]').forEach(b => b.click())
    })()`)
    await sleep(300)
    await k.click('Tasdiqlash va yuborish')

    // First table: a guest taps another table's tray, then takes their own.
    await g.waitText('Buyurtmangiz keldi', 120_000)
    await g.click('Boshqa stol uchun')
    await g.waitText('Bu sizning buyurtmangiz emas')
    await k.waitText('tokchani olmoqchi boʻldi', 10_000)
    await g.click('Tushunarli')
    await g.click('Oldim')

    await sleep(3500) // "enjoy your meal" stays up a moment
    await g.waitText('Buyurtmangiz keldi', 120_000)
    await g.click('Oldim')
    await g.waitText('Qaytyapman', 60_000)
    await k.waitText('Oxirgi reys tugadi', 180_000)

    const done = (await api('/kitchen/trips', { token: cook })).trips.find((t) => t.id === trip)
    assert.equal(done.status, 'completed')
    assert.deepEqual(done.stops.map((s) => s.status), ['done', 'done'])
    trip = null
    assert.deepEqual(k.errors, [], 'kitchen console errors')
    assert.deepEqual(g.errors, [], 'robot screen console errors')
  } catch (err) {
    failShots.push(await k.shot('delivery-kitchen'), await g.shot('delivery-robot'))
    throw err
  }
})
