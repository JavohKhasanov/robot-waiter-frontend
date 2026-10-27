// Shared setup for the end-to-end checks: the API as each role sees it.
import assert from 'node:assert/strict'

export const WEB = process.env.WEB ?? 'http://127.0.0.1:5173'
export const API = process.env.API ?? `${WEB}/api/v1`
export const PASSWORD = process.env.DEMO_PASSWORD
assert.ok(PASSWORD, 'set DEMO_PASSWORD (the backend .env has it)')

export async function api(path, { method = 'GET', body, token, key } = {}) {
  const r = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(key ? { 'X-Device-Key': key } : {}),
      ...(method === 'POST' && path === '/guest/orders' ? { 'Idempotency-Key': crypto.randomUUID() } : {}),
    },
    body: body && JSON.stringify(body),
  })
  const text = await r.text()
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${text}`)
  return text ? JSON.parse(text) : undefined
}

export async function token(login) {
  return (await api('/auth/login', { method: 'POST', body: { login, password: PASSWORD } })).access_token
}

/** Signs in on a staff screen (kitchen or admin) that shows the login form. */
export async function signIn(page, url, login) {
  // Pages of one browser share cookies: drop the last person's session.
  await page.send('Network.clearBrowserCookies')
  await page.goto(url)
  await page.waitFor(`!!document.querySelector('input[autocomplete=username]')`)
  await page.type('input[autocomplete=username]', login)
  await page.type('input[autocomplete=current-password]', PASSWORD)
  await page.click('Kirish')
}
