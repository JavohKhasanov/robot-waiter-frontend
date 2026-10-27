import { useEffect, useRef, useState } from 'react'

export type RealtimeMessage = {
  type: string
  channel?: string
  event_id?: number
  ts: string
  data?: unknown
  /** the event's own payload, where the new state alone is not enough */
  detail?: unknown
}

export type ConnectionState = 'connecting' | 'open' | 'closed'

type Handlers = {
  onMessage: (m: RealtimeMessage) => void
  /** Connected (first time or again). State may have moved meanwhile: reload. */
  onSync: () => void
  onState: (s: ConnectionState) => void
}

/**
 * Credentials for the socket, fetched on every (re)connect: browsers cannot
 * set headers on a WebSocket, and a token taken at first connect expires.
 */
export type SocketAuth = () => Promise<Record<string, string>>

/** Opens a socket and keeps it open with jittered backoff. Returns a closer. */
export function connect(channels: string[], h: Handlers, auth?: SocketAuth): () => void {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  const base = `${proto}://${location.host}/api/v1/ws`
  let ws: WebSocket | null = null
  let connecting = false
  let attempt = 0
  let timer: number | undefined
  let stopped = false

  const retryLater = () => {
    const delay = Math.min(10_000, 500 * 2 ** attempt) * (0.7 + Math.random() * 0.6)
    attempt++
    timer = window.setTimeout(open, delay)
  }

  const open = async () => {
    window.clearTimeout(timer)
    if (stopped || connecting || (ws && ws.readyState <= WebSocket.OPEN)) return
    h.onState('connecting')
    connecting = true
    let params: Record<string, string>
    try {
      params = (await auth?.()) ?? {}
    } catch {
      connecting = false
      if (!stopped) retryLater()
      return
    }
    connecting = false
    if (stopped) return
    const query = new URLSearchParams({ channels: channels.join(','), ...params })
    const sock = new WebSocket(`${base}?${query}`)
    ws = sock
    sock.onopen = () => {
      attempt = 0
      h.onState('open')
      h.onSync()
    }
    sock.onmessage = (e) => {
      try {
        h.onMessage(JSON.parse(e.data as string) as RealtimeMessage)
      } catch (err) {
        console.error('realtime: bad message', err)
      }
    }
    sock.onclose = () => {
      if (ws === sock) ws = null
      h.onState('closed')
      if (!stopped) retryLater()
    }
    sock.onerror = () => sock.close()
  }

  // Do not wait out the backoff when the network or the screen comes back.
  const retryNow = () => {
    if (document.visibilityState === 'visible' && !ws) void open()
  }
  window.addEventListener('online', retryNow)
  document.addEventListener('visibilitychange', retryNow)
  void open()

  return () => {
    stopped = true
    window.clearTimeout(timer)
    window.removeEventListener('online', retryNow)
    document.removeEventListener('visibilitychange', retryNow)
    ws?.close()
  }
}

/**
 * Subscribes to channels for the component's lifetime. Callbacks may change
 * between renders without reconnecting.
 */
export function useRealtime(
  channels: string[],
  onMessage: (m: RealtimeMessage) => void,
  onSync: () => void,
  auth?: SocketAuth,
): ConnectionState {
  const [state, setState] = useState<ConnectionState>('connecting')
  const handlers = useRef({ onMessage, onSync, auth })
  handlers.current = { onMessage, onSync, auth }
  const key = channels.join(',')

  useEffect(() => {
    if (!key) return
    return connect(
      key.split(','),
      {
        onMessage: (m) => (m.type === 'resync' ? handlers.current.onSync() : handlers.current.onMessage(m)),
        onSync: () => handlers.current.onSync(),
        onState: setState,
      },
      () => handlers.current.auth?.() ?? Promise.resolve({}),
    )
  }, [key])

  return state
}
