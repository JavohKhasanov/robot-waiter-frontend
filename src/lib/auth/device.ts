import { ApiError, request } from '@/lib/api/client'
import { useDevice } from '@/stores/device'

type PairResponse = { device: { id: string; name: string }; key: string }

/** Pairs this screen using a manager's or admin's credentials. */
export async function pairDevice(name: string, login: string, password: string) {
  const res = await request<PairResponse>('/api/v1/devices/pair', { method: 'POST', body: { name, login, password } })
  useDevice.getState().setDeviceKey(res.key)
}

/** request() as this paired screen. A refused key sends staff back to pairing. */
export async function deviceRequest<T>(path: string, opts: Parameters<typeof request>[1] = {}): Promise<T> {
  const key = useDevice.getState().deviceKey
  try {
    return await request<T>(path, { ...opts, headers: { ...opts.headers, ...(key ? { 'X-Device-Key': key } : {}) } })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && err.code === 'device_unauthorized') {
      useDevice.getState().unpair(true)
    }
    throw err
  }
}
