# robot-waiter-frontend

Screens for the restaurant robot-waiter system, one React app with one
design system:

- `/guest` — the robot screen: menu, cart, live order status (landscape, 10"–15.6", light by default)
- `/kitchen` — kitchen board: three live columns and the robots, readable from 2–3 m on a TV, scaled down on laptops and tablets (dark by default)
- `/admin` — admin panel: orders, reports, menu and photos, tables, robots, staff, screens, journals, settings (managers see orders, reports, menu availability, screens and journals)
- `/` — demo launcher

Stack: React 19, TypeScript, Vite, Tailwind v4, shadcn/ui, TanStack Router
and Query, zustand, i18next, motion.

## Run

The backend must be running on `:8080` (see robot-waiter-backend).

```sh
npm install
npm run dev          # http://localhost:5173, also reachable on the LAN
```

Open `/guest?table=7` to bind a screen to table 7. Without it the screen
asks staff to pick a table. Holding the restaurant name for 2 seconds opens
device settings (table, theme). `?theme=dark|light|system` sets the theme.

## Design system

- `src/styles/brand.css` — the only file to change for a client's brand
  (accent colour, font). The placeholder accent is lapis blue; it must not
  be amber, red or green, which mean waiting, late and ready on the
  kitchen board.
- `src/styles/theme.css` — semantic tokens for light and dark.
- Surfaces share components and colours; each sets its own root size
  (`useSurface`) so every rem-based size follows viewing distance.
- Font: Onest, self-hosted. It covers Cyrillic and the Uzbek ʻ (U+02BB).
  Nothing loads from a CDN at runtime: the hall must work without internet.

## Sign-in and pairing

- **Kitchen** asks staff to sign in. The access token lives only in memory
  (`src/lib/auth/staff.ts`); the refresh token is an httpOnly cookie, so a
  reload signs in again silently. Concurrent refreshes share one request,
  because the server rotates the cookie on every use.
- **Robot screen** must be paired once: a manager or administrator types
  their credentials on the screen and it receives a device key
  (`src/lib/auth/device.ts`). No staff session stays on the screen. If the
  server rejects the key, the screen returns to pairing.
- Sockets get credentials as query parameters on every (re)connect, since
  browsers cannot set headers on a WebSocket and tokens expire.

## Realtime

`src/lib/realtime/socket.ts` keeps one WebSocket per screen with jittered
backoff and reconnects as soon as the network or the screen comes back.
Every message carries an order's full state with a version; screens
replace their copy only with a newer version. On every (re)connect the
screen reloads over REST, and queries also poll slowly, so nothing depends
on a message arriving.

The kitchen asks for one tap at the start of a shift: browsers allow sound,
full screen and wake lock only after a user gesture. The new-order chime is
synthesised with Web Audio.

## Notes

- The cart and the order's idempotency key are kept in localStorage, so a
  reload never loses the cart and a retried send never creates a second
  order.
- Prices are integers in minor units; `src/lib/money.ts` formats them
  without relying on the browser's locale data.
- A forgotten cart is cleared after `idle_seconds` (restaurant setting)
  plus a 20 s on-screen countdown, and the language returns to the default.
- For a one-URL demo run `make demo` in robot-waiter-backend.
- The robot screen runs inside an Android WebView (robot-waiter-mobile) whose
  Chrome may be older than a desktop's. The floor is Chrome 111 (Tailwind 4);
  do not use newer web APIs without a fallback (`AbortSignal.any` needs 116,
  hence `either()` in `src/lib/api/client.ts`).

## End-to-end checks

`npm run e2e` drives headless Chrome through the running dev stack (backend
on :8080, `npm run dev`, and a ready robot: the in-memory Demo robot or
`make sim` + `make sim-robot` in the backend). It needs `DEMO_PASSWORD`:

```sh
set -a && . ../robot-waiter-backend/.env && set +a && npm run e2e
```

- `delivery` — two tables ordered on the robot screen, loaded and sent from
  the kitchen, a wrong tray caught at the first table, both handed over,
  the robot back home; no console errors on either screen.
- `admin` — every admin page opens; a manager switches a dish off and on;
  managers see only their pages.

Screenshots of a failure land in `e2e/.out/`. `CHROME` overrides the browser
path; `WEB` the app address.
