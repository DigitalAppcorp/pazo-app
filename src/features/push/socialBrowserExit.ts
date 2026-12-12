import { isInAppBrowser } from './pushSupport'
import { rememberSocialExit } from './pushJourney'
import { readSocialExitArrival, socialExitUrl, SOCIAL_EXIT_WAIT_MS, type SocialExitTarget } from './socialExitCore'

export type { SocialExitTarget } from './socialExitCore'

// Step 2, layer 1: the first «Comenzar» or «Ya tengo una cuenta» tap inside Instagram or
// Facebook asks the phone to open PAZO in Chrome or Safari. No new button and no error: if
// the phone stays here, the same tap simply continues in place, and later taps do not retry.

const ATTEMPT_KEY = 'pazo_social_exit_attempt_v1'

// Its own switch: on unless VITE_PAZO_SOCIAL_EXIT_ENABLED=false, so the jump can be turned off alone.
const exitEnabled = () => (import.meta.env.VITE_PAZO_SOCIAL_EXIT_ENABLED !== 'false')

/** Inside Instagram, Facebook or a similar app's browser. */
export const insideSocialBrowser = () => typeof window !== 'undefined' && isInAppBrowser(window.navigator.userAgent)

/** The switch is on and this is a social app's browser: the jump and the waiting-screen change apply. */
export const socialExitActive = () => exitEnabled() && insideSocialBrowser()

export function leaveSocialBrowser(target: SocialExitTarget, continueHere: () => void) {
  if (!socialExitActive()) return continueHere()
  const url = socialExitUrl(window.location.href, window.navigator.userAgent, target)
  let attempted = false
  try {
    attempted = window.sessionStorage.getItem(ATTEMPT_KEY) === '1'
    window.sessionStorage.setItem(ATTEMPT_KEY, '1')
  } catch { /* Without storage each first tap may try again; the wait stays short. */ }
  if (attempted || !url) return continueHere()

  let left = false
  const onHide = () => { if (document.visibilityState === 'hidden') left = true }
  const onPageHide = () => { left = true }
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onPageHide)
  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onPageHide)
    // The other browser opened: this copy stays on the welcome screen for a later return.
    if (left) return
    rememberSocialExit('stayed')
    continueHere()
  }, SOCIAL_EXIT_WAIT_MS)
  try {
    window.location.href = url
  } catch { /* The timer continues in place. */ }
}

let arrival: SocialExitTarget | null | undefined

/** In Chrome or Safari after the jump: where to continue. Removes the marker from the address once. */
export function takeSocialExitArrival(): SocialExitTarget | null {
  if (arrival !== undefined) return arrival
  arrival = null
  if (typeof window === 'undefined') return arrival
  const found = readSocialExitArrival(window.location.href)
  if (!found) return arrival
  arrival = found.target
  try { window.history.replaceState(window.history.state, '', found.cleanHref) } catch { /* Keep going. */ }
  rememberSocialExit('opened')
  return arrival
}
