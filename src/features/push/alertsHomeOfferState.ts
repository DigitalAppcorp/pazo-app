import { useEffect, useState } from 'react'
import { alertsOfferableHere, readPushStatus } from './pushService'

// State for the one-time alerts card (AlertsHomeOffer): its switch and the per-phone answer.

const ANSWERED_KEY = 'pazo_alerts_home_offer_v1'

export const alertsHomeOfferEnabled = () => (import.meta.env.VITE_PAZO_ALERTS_HOME_OFFER_ENABLED !== 'false')

function answeredHere() {
  try { return window.localStorage.getItem(ANSWERED_KEY) === '1' } catch { return true }
}

export function rememberAlertsOfferAnswer() {
  try { window.localStorage.setItem(ANSWERED_KEY, '1') } catch { /* Shown again next time. */ }
}

/** Whether the card may appear for this signed-in account on this phone; checked once per account. */
export function useAlertsHomeOffer(ownerId: string | null) {
  const [readyFor, setReadyFor] = useState<string | null>(null)
  useEffect(() => {
    if (!ownerId || !alertsHomeOfferEnabled() || answeredHere() || !alertsOfferableHere()) return
    let alive = true
    void readPushStatus().then((status) => { if (alive && status.enabled && !status.active) setReadyFor(ownerId) })
    return () => { alive = false }
  }, [ownerId])
  return ownerId !== null && readyFor === ownerId
}

