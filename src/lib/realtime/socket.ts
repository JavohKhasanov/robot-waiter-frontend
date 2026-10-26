import { useEffect, useRef, useState } from 'react'

export type RealtimeMessage = {
  type: string
  channel?: string
  event_id?: number
  ts: string
  data?: unknown
}

export type ConnectionState = 'connecting' | 'open' | 'closed'

type Handlers = {
  onMessage: (m: RealtimeMessage) => void
  /** Connected (first time or again). State may have moved meanwhile: reload. */
  onSync: () => void
  onState: (s: ConnectionState) => void
}

/** Opens a socket and keeps it open with jittered backoff. Returns a closer. */
export function connect(channels: string[], h: Handlers): () => void {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  const url = `${proto}://${location.host}/api/v1/ws?channels=${encodeURIComponent(channels.join(','))}`
  let ws: WebSocket | null = null
  let attempt = 0
  let timer: number | undefined
  let stopped = false

  const open = () => {
    window.clearTimeout(timer)
    if (stopped || (ws && ws.readyState <= WebSocket.OPEN)) return
    h.onState('connecting')
    const sock = new WebSocket(url)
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
      if (stopped) return
      const delay = Math.min(10_000, 500 * 2 ** attempt) * (0.7 + Math.random() * 0.6)
      attempt++
      timer = window.setTimeout(open, delay)
    }
    sock.onerror = () => sock.close()
  }

  // Do not wait out the backoff when the network or the screen comes back.
  const retryNow = () => {
    if (document.visibilityState === 'visible' && !ws) open()
  }
  window.addEventListener('online', retryNow)
  document.addEventListener('visibilitychange', retryNow)
  open()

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
): ConnectionState {
  const [state, setState] = useState<ConnectionState>('connecting')
  const handlers = useRef({ onMessage, onSync })
  handlers.current = { onMessage, onSync }
  const key = channels.join(',')

  useEffect(() => {
    if (!key) return
    return connect(key.split(','), {
      onMessage: (m) => (m.type === 'resync' ? handlers.current.onSync() : handlers.current.onMessage(m)),
      onSync: () => handlers.current.onSync(),
      onState: setState,
    })
  }, [key])

  return state
}
