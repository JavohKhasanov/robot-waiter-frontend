// A small Chrome DevTools Protocol driver: headless Chrome, one tab per
// page, no dependencies. Enough to click through the app like a person.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CANDIDATES = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean)

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function launch(port = 9400 + Math.floor(Math.random() * 400)) {
  const chrome = CANDIDATES.find((p) => existsSync(p))
  if (!chrome) throw new Error('Chrome not found; set CHROME to its path')
  const profile = mkdtempSync(join(tmpdir(), 'rw-e2e-'))
  const proc = spawn(chrome, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--mute-audio', 'about:blank',
  ], { stdio: 'ignore' })
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) break
    } catch {}
    await sleep(200)
  }
  return {
    async page(width = 1920, height = 1080) {
      const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
      const p = await connect(t.webSocketDebuggerUrl)
      await p.send('Page.enable')
      await p.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
      return p
    },
    close: () => proc.kill(),
  }
}

async function connect(url) {
  const ws = new WebSocket(url)
  await new Promise((res, rej) => {
    ws.onopen = res
    ws.onerror = rej
  })
  let id = 0
  const pending = new Map()
  const errors = []
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id)
      pending.delete(m.id)
      m.error ? rej(new Error(m.error.message)) : res(m.result)
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
    }
  }
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = ++id
      pending.set(i, { res, rej })
      ws.send(JSON.stringify({ id: i, method, params }))
    })
  const page = {
    send,
    /** Console errors and uncaught exceptions seen so far. */
    errors,
    async goto(url) {
      await send('Page.navigate', { url })
      await sleep(1200)
    },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
      return r.result.value
    },
    /** Saves a screenshot under e2e/.out, e.g. after a failure. */
    async shot(name) {
      const dir = join(import.meta.dirname, '.out')
      mkdirSync(dir, { recursive: true })
      const r = await send('Page.captureScreenshot', { format: 'png' })
      const file = join(dir, `${name}.png`)
      writeFileSync(file, Buffer.from(r.data, 'base64'))
      return file
    },
    /** Clicks the first enabled element whose text includes text. */
    async click(text, selector = 'button') {
      const ok = await page.eval(`(() => {
        const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.textContent.includes(${JSON.stringify(text)}) && !e.disabled)
        if (!el) return false
        el.click()
        return true
      })()`)
      if (!ok) throw new Error(`no enabled ${selector} with text "${text}"`)
      await sleep(400)
    },
    /** Sets a React-controlled input's value. */
    async type(selector, value) {
      await page.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)})
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, ${JSON.stringify(value)})
        el.dispatchEvent(new Event('input', { bubbles: true }))
      })()`)
    },
    async waitFor(expr, ms = 15000) {
      const end = Date.now() + ms
      while (Date.now() < end) {
        if (await page.eval(expr).catch(() => false)) return
        await sleep(250)
      }
      throw new Error(`timed out waiting for ${expr}`)
    },
    /** Waits until the page shows text. */
    waitText: (text, ms) => page.waitFor(`document.body.innerText.includes(${JSON.stringify(text)})`, ms),
  }
  await send('Runtime.enable')
  return page
}
