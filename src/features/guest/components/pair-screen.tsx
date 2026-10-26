import { TabletSmartphone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field, LoginForm, inputClass } from '@/features/auth/login-form'
import { pairDevice } from '@/lib/auth/device'
import { useDevice } from '@/stores/device'

/** First-run step on a robot screen: staff connect it to the restaurant. */
export function PairScreen() {
  const { t } = useTranslation()
  const revoked = useDevice((s) => s.deviceRevoked)
  const [name, setName] = useState(() => t('auth.pair.defaultName'))

  return (
    <div className="grid min-h-dvh place-items-center overflow-y-auto bg-background p-10">
      <LoginForm
        icon={<TabletSmartphone className="size-10" strokeWidth={1.5} />}
        title={t('auth.pair.title')}
        hint={t('auth.pair.hint')}
        submitLabel={t('auth.pair.submit')}
        submittingLabel={t('auth.pair.submitting')}
        notice={revoked ? t('auth.pair.revoked') : undefined}
        onSubmit={(login, password) => pairDevice(name.trim() || t('auth.pair.defaultName'), login, password)}
      >
        <Field label={t('auth.pair.name')}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputClass} />
        </Field>
      </LoginForm>
    </div>
  )
}
