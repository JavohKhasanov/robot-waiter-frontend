import type { TFunction } from 'i18next'
import { ApiError } from '@/lib/api/client'

/** A sign-in or pairing failure in words staff can act on. */
export function authErrorMessage(err: unknown, t: TFunction): string {
  if (!(err instanceof ApiError) || err.isTransport) return t('auth.offline')
  switch (err.code) {
    case 'invalid_credentials':
    case 'validation_failed':
      return t('auth.invalid')
    case 'too_many_attempts':
      return t('auth.locked', { minutes: 15 })
    case 'role_cannot_pair':
      return t('auth.pair.forbidden')
    default:
      return err.message
  }
}
