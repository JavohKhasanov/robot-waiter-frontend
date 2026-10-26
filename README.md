# robot-waiter-frontend

Screens for the restaurant robot-waiter system, one React app with one
design system:

- `/guest` — the robot screen guests order on (landscape, 10"–15.6")
- `/kitchen` — kitchen board (next)
- `/admin` — admin panel (later)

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

## Notes

- The cart and the order's idempotency key are kept in localStorage, so a
  reload never loses the cart and a retried send never creates a second
  order.
- Prices are integers in minor units; `src/lib/money.ts` formats them
  without relying on the browser's locale data.
