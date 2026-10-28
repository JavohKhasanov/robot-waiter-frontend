const DEFAULT_TIMEOUT_MS = 10_000

/** Error envelope from the server, or a transport failure (status 0). */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string>

  constructor(status: number, code: string, message: string, fields?: Record<string, string>, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }

  /** The request never got a response: offline, refused or timed out. */
  get isTransport() {
    return this.status === 0
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  timeoutMs?: number
}

/** JSON request to the same-origin API. Every call has a timeout. */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, body, signal, headers, ...rest } = opts
  const timeout = AbortSignal.timeout(timeoutMs)

  // A FormData body (a file upload) goes as multipart; the browser sets
  // its Content-Type with the boundary.
  const form = body instanceof FormData
  let res: Response
  try {
    res = await fetch(path, {
      ...rest,
      signal: signal ? either(signal, timeout) : timeout,
      headers: {
        Accept: 'application/json',
        ...(body === undefined || form ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    })
  } catch (err) {
    if (signal?.aborted) throw err // cancelled by the caller, not a failure
    const timedOut = timeout.aborted
    throw new ApiError(0, timedOut ? 'timeout' : 'network', timedOut ? 'Request timed out' : 'Network error', undefined, {
      cause: err,
    })
  }

  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null
    const e = payload?.error
    throw new ApiError(res.status, e?.code ?? 'http_error', e?.message ?? res.statusText, e?.fields)
  }
  // 204, or 202 for work the server started: no body.
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/**
 * A signal that aborts when either does. AbortSignal.any needs Chrome 116;
 * the robot's WebView may be as old as 111, the floor Tailwind sets.
 */
function either(a: AbortSignal, b: AbortSignal): AbortSignal {
  if (a.aborted) return a
  if (b.aborted) return b
  const c = new AbortController()
  for (const s of [a, b]) s.addEventListener('abort', () => c.abort(s.reason), { once: true })
  return c.signal
}
