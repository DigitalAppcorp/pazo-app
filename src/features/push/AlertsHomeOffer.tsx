import { useEffect, useRef, useState } from 'react'
import { PazoStateIllustration } from '../illustrations/PazoStateIllustration'
import { enablePush } from './pushService'
import { rememberAlertsOfferAnswer as rememberAnswer } from './alertsHomeOfferState'
import { recordPushJourney } from './pushJourney'

// Steps 3 and 4 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md: the first time
// alerts can really arrive on this phone (PAZO opened from the iPhone icon, or in Chrome/Safari
// after leaving Instagram/Facebook), offer them once, with one tap. Remembered per phone, so a
// «Ahora no» on another phone or browser does not hide it here.

export function AlertsHomeOffer({ petId, petName, lang, onClose }: {
  petId: string
  petName: string
  lang: 'es' | 'en'
  onClose: () => void
}) {
  const es = lang === 'es'
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const primary = useRef<HTMLButtonElement>(null)
  useEffect(() => { primary.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { recordPushJourney({ step: 'offer', context: 'home', outcome: 'shown', petId }) }, [petId])

  const close = () => {
    onClose()
    document.querySelector<HTMLButtonElement>('nav[data-pazo-floating-nav] button[aria-current="page"]')?.focus({ preventScroll: true })
  }
  const dismiss = () => {
    rememberAnswer()
    recordPushJourney({ step: 'offer', context: 'home', outcome: 'dismissed', petId })
    close()
  }
  const activate = async () => {
    if (busy) return
    setBusy(true)
    setFailed(false)
    // Inside the tap: iPhone only shows the permission prompt in response to one.
    const pending = enablePush(lang)
    recordPushJourney({ step: 'offer', context: 'home', outcome: 'tapped', petId })
    const result = await pending
    recordPushJourney({ step: 'offer', context: 'home', outcome: result, petId })
    setBusy(false)
    if (result === 'failed') { setFailed(true); return }
    rememberAnswer()
    close()
  }

  return <section aria-label={es ? 'Avisos' : 'Alerts'} data-pazo-app-notice="alerts-offer"
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); dismiss() } }}
    className="absolute inset-x-3 bottom-[calc(112px+env(safe-area-inset-bottom))] z-[35] max-h-[calc(100%-190px)] overflow-y-auto overscroll-contain rounded-[24px] bg-[#FFFEFB] p-4 text-[#204E4A] shadow-[0_12px_48px_-12px_rgba(32,78,74,0.30)] sm:inset-x-5 sm:p-5">
    <button type="button" onClick={dismiss} aria-label={es ? 'Cerrar aviso' : 'Dismiss notice'}
      className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full text-[#5C7470] hover:bg-[#204E4A]/5 focus-visible:bg-[#E1E53F] focus-visible:outline-none">
      <span aria-hidden="true">×</span>
    </button>
    <div className="flex items-start gap-3 pr-5">
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.13em] text-[#5C7470]">{es ? 'Avisos' : 'Alerts'}</p>
        <h2 className="break-words text-[20px] font-black leading-[1.2] tracking-tight">{es ? `Entérate a tiempo de lo de ${petName}` : `Hear about ${petName} in time`}</h2>
      </div>
      <PazoStateIllustration kind="welcome" />
    </div>
    <p className="mt-3 text-[13px] leading-[1.6] text-[#5C7470]">
      {es ? 'Te avisamos cuando toca un cuidado y, si alguna vez se pierde, cuando alguien la vea cerca.' : 'We let you know when care is due and, if they ever get lost, when someone sees them nearby.'}
    </p>
    {failed && <p role="status" className="mt-2 text-[12px] font-semibold text-[#5C7470]">{es ? 'No se pudo activar. Inténtalo de nuevo.' : 'Could not turn on. Try again.'}</p>}
    <div className="mt-4 grid grid-cols-2 gap-2">
      <button type="button" ref={primary} onClick={() => void activate()} disabled={busy}
        className="min-h-12 rounded-2xl bg-[#204E4A] px-3 py-3 text-[13px] font-extrabold leading-snug text-white hover:bg-[#183D3A] focus-visible:bg-[#E1E53F] focus-visible:text-[#204E4A] focus-visible:underline focus-visible:outline-none disabled:opacity-60">
        {busy ? (es ? 'Activando…' : 'Turning on…') : (es ? 'Activar avisos' : 'Turn on alerts')}
      </button>
      <button type="button" onClick={dismiss}
        className="min-h-12 rounded-2xl bg-[#F3F6EE] px-2 py-3 text-[12px] font-extrabold leading-snug text-[#204E4A] hover:bg-[#E7EEDC] focus-visible:bg-[#E1E53F] focus-visible:underline focus-visible:outline-none">
        {es ? 'Ahora no' : 'Not now'}
      </button>
    </div>
  </section>
}
