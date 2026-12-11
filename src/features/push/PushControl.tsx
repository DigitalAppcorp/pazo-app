import { useEffect, useState, type ReactNode } from 'react'
import { IphoneInstallSteps } from '../pwa/components/IphoneInstallSteps'
import {
  disablePush,
  enablePush,
  fetchPushPreferences,
  readPushEnvironment,
  readPushStatus,
  savePushPreferences,
  saveReturnTipPreference,
  type PushPreferences,
} from './pushService'
import { isIos, type PushEnvironment } from './pushSupport'
import { isPazoStandalone } from '../pwa/installPromptBridge'
import { blockedAlertsHelp, socialBrowserHelp } from './pushHelpCopy'
import { recordPushJourney, type JourneyOfferContext } from './pushJourney'

interface PushControlProps {
  lang: 'es' | 'en'
  /** panel: lives in the bell and manages everything. offer: only asks, then disappears. */
  variant: 'panel' | 'offer'
  /** offer only: why this screen needs alerts, said plainly, for someone who said "not now". */
  reason?: string
  /** Where the offer appears, for the alerts measurement. */
  journey?: JourneyOfferContext
  /** The pet the screen is about, when there is one. */
  petId?: string
}

const Bell = () => (
  <svg viewBox="0 0 32 32" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M16 4c-5.3 0-9.1 3.8-9.1 9.4v3.9c0 2.2-1 4.4-3 6.2-.9.8-.3 2.5 1.1 2.5h22c1.3 0 2-1.7 1.1-2.5-2-1.8-3-4-3-6.2v-3.9C25.1 7.8 21.3 4 16 4Zm0 25.5c3.1 0 4.8-1.3 5.5-2.5h-11c.8 1.2 2.5 2.5 5.5 2.5Z" />
  </svg>
)

const Notice = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="rounded-[23px] bg-[#F3F6EA] px-3.5 py-3.5">
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#204E4A]"><Bell /></span>
      <span className="min-w-0">
        <span className="block text-[14px] font-extrabold leading-snug text-[#204E4A]">{title}</span>
        <span className="mt-1 block text-[13px] leading-relaxed text-[#5C7470]">{text}</span>
      </span>
    </div>
    {children}
  </div>
)

export const PushControl = ({ lang, variant, reason, journey, petId }: PushControlProps) => {
  const es = lang === 'es'
  const [environment, setEnvironment] = useState<PushEnvironment>(() => readPushEnvironment())
  const [active, setActive] = useState<boolean | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [preferences, setPreferences] = useState<PushPreferences | null>(null)
  const [savingTips, setSavingTips] = useState(false)

  useEffect(() => {
    let alive = true
    void readPushStatus().then((status) => {
      if (!alive) return
      setActive(status.active)
      setEnabled(status.enabled)
    })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (variant !== 'panel' || (!active && import.meta.env.VITE_PAZO_RETURN_TIPS_ENABLED !== 'true')) return
    let alive = true
    void fetchPushPreferences().then((value) => { if (alive) setPreferences(value) }).catch(() => undefined)
    return () => { alive = false }
  }, [active, variant])

  const offerVisible = active === false && enabled && environment === 'available'
  useEffect(() => {
    if (offerVisible && journey) recordPushJourney({ step: 'offer', context: journey, outcome: 'shown', petId })
  }, [offerVisible, journey, petId])

  const tipsLabel = es ? 'Consejos de PAZO' : 'PAZO tips'
  const toggleTips = () => {
    if (!preferences?.returnAvailable || savingTips) return
    const previous = preferences.returnTips !== false
    setSavingTips(true)
    setPreferences(current => current ? { ...current, returnTips: !previous } : null)
    void saveReturnTipPreference(!previous).catch(() => {
      setPreferences(current => current ? { ...current, returnTips: previous } : null)
    }).finally(() => setSavingTips(false))
  }
  const tipsControl = variant === 'panel' && preferences?.returnAvailable ? <button type="button" role="switch"
    aria-checked={preferences.returnTips !== false} onClick={toggleTips} disabled={savingTips}
    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl bg-[#F3F6EA] px-3 text-left text-sm font-bold text-[#204E4A] focus-visible:bg-[#E1E53F]">
    {tipsLabel}<span className="text-xs">{preferences.returnTips !== false ? (es ? 'Sí' : 'On') : (es ? 'No' : 'Off')}</span>
  </button> : null

  if (environment === 'unsupported' || active === null) return tipsControl

  if (environment === 'in-app-browser') {
    return <><Notice {...socialBrowserHelp(lang)} />{tipsControl}</>
  }
  if (environment === 'ios-needs-install') {
    // Step 3: on iPhone, installing comes first; the drawn steps sit with the alerts offer.
    return <><Notice
      title={es ? 'Recibe avisos en tu iPhone' : 'Get alerts on your iPhone'}
      text={es ? 'En iPhone, los avisos llegan cuando abres PAZO desde su ícono. Así se instala:' : 'On iPhone, alerts arrive when you open PAZO from its icon. Here is how to install it:'}>
      <IphoneInstallSteps lang={lang} className="mt-3" />
    </Notice>{tipsControl}</>
  }
  if (environment === 'denied') {
    // Step 4: where the alerts would help, say exactly how to unblock them on this phone.
    return <><Notice {...blockedAlertsHelp(lang, {
      ios: isIos(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
      installed: isPazoStandalone(),
    })} />{tipsControl}</>
  }
  if (!enabled) return tipsControl

  const activate = async () => {
    setBusy(true)
    setFailed(false)
    // Runs inside the tap: iOS only shows the permission prompt in response to one.
    const pending = enablePush(lang)
    if (journey) recordPushJourney({ step: 'offer', context: journey, outcome: 'tapped', petId })
    const result = await pending
    if (journey) recordPushJourney({ step: 'offer', context: journey, outcome: result, petId })
    setBusy(false)
    setEnvironment(readPushEnvironment())
    if (result === 'active') setActive(true)
    else if (result === 'failed') setFailed(true)
  }

  if (!active) {
    return (
      <div className={reason ? 'space-y-2.5 rounded-[23px] bg-[#F3F6EA] p-3.5' : undefined}>
        {reason && <p className="text-[13px] font-bold leading-snug text-[#204E4A]">{reason}</p>}
        <button
          type="button"
          onClick={() => void activate()}
          disabled={busy}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#204E4A] px-4 text-[14px] font-extrabold text-white transition-colors hover:bg-[#183B38] focus-visible:bg-[#183B38] disabled:opacity-60"
        >
          <Bell />
          {busy ? (es ? 'Activando…' : 'Turning on…') : reason ? (es ? 'Activar notificaciones' : 'Turn on notifications') : (es ? 'Activar avisos' : 'Turn on alerts')}
        </button>
        {failed && <p role="status" className="mt-2 text-center text-[12px] font-semibold text-[#5C7470]">{es ? 'No se pudo activar. Inténtalo de nuevo.' : 'Could not turn on. Try again.'}</p>}
        {tipsControl}
      </div>
    )
  }

  if (variant === 'offer') return null

  type ToggleKey = 'sightings' | 'community' | 'care' | 'followers' | 'healthAlerts' | 'returnTips' | 'adminNewPets' | 'adminNewAccounts' | 'adminVigilante'
  const toggle = (key: ToggleKey) => {
    if (key === 'returnTips') { toggleTips(); return }
    if (!preferences) return
    const previous = preferences
    const next = { ...preferences, [key]: !preferences[key] }
    setPreferences(next)
    void savePushPreferences(next).catch(() => setPreferences(previous))
  }
  const options: { key: ToggleKey; label: string }[] = [
    { key: 'sightings', label: es ? 'Avistamientos' : 'Sightings' },
    { key: 'community', label: es ? 'Comunidad' : 'Community' },
    { key: 'care', label: es ? 'Cuidados' : 'Care' },
    { key: 'followers', label: es ? 'Seguidores' : 'Followers' },
    { key: 'healthAlerts', label: es ? 'Alertas de salud' : 'Health alerts' },
    ...(preferences?.returnAvailable ? [{ key: 'returnTips' as const, label: tipsLabel }] : []),
    ...(preferences?.isAdmin ? [
      { key: 'adminNewPets' as const, label: es ? 'Mascotas nuevas' : 'New pets' },
      { key: 'adminNewAccounts' as const, label: es ? 'Cuentas nuevas' : 'New accounts' },
      { key: 'adminVigilante' as const, label: es ? 'Alertas del Vigilante' : 'Vigilante alerts' },
    ] : []),
  ]

  return (
    <details className="group rounded-[23px] bg-[#F3F6EA] px-3.5 py-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-[13px] font-extrabold text-[#204E4A]">
        <Bell />
        {es ? 'Avisos activos' : 'Alerts on'}
        <span aria-hidden="true" className="ml-auto text-[18px] leading-none transition-transform group-open:rotate-45">＋</span>
      </summary>
      <div className="space-y-1 pb-2">
        {preferences && options.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="switch"
            aria-checked={preferences[key]}
            onClick={() => toggle(key)}
            disabled={key === 'returnTips' && savingTips}
            className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-[14px] font-bold text-[#204E4A]"
          >
            {label}
            <span aria-hidden="true" className={'flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ' + (preferences[key] ? 'justify-end bg-[#204E4A]' : 'justify-start bg-[#CBD8CF]')}>
              <span className="h-5 w-5 rounded-full bg-white" />
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => void disablePush().then(() => setActive(false))}
          className="min-h-11 w-full rounded-full text-[13px] font-bold text-[#5C7470] hover:bg-white focus-visible:bg-white"
        >
          {es ? 'Desactivar en este teléfono' : 'Turn off on this phone'}
        </button>
      </div>
    </details>
  )
}
