import { supabase } from '../../services/supabaseClient'
import { browserAnalyticsAllowed } from '../marketing/analyticsPreference'
import type { PushEnvironment } from './pushSupport'
import { journeyEnvironment, journeyPermission, parseSignupPermission, parseSocialExit, type JourneyPermission, type JourneySocialExit, type JourneyStep } from './pushJourneyCore'

export { journeyDevice } from './pushJourneyCore'
export type { JourneyOfferContext } from './pushJourneyCore'

// Step 1 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md: where alerts get lost.
// Closed categories only, per account (and pet where relevant). Nothing is sent when the
// collection flag is off, when the person withdrew measurement or when the browser sends GPC.

const SIGNUP_PERMISSION_KEY = 'pazo_push_signup_permission_v1'
const SOCIAL_EXIT_KEY = 'pazo_push_social_exit_v1'

export const pushJourneyEnabled = () => (import.meta.env.VITE_PAZO_PUSH_JOURNEY_ENABLED !== 'false')
const allowed = () => pushJourneyEnabled() && browserAnalyticsAllowed()

/** Closed category for the email signup. The server stores it and removes it from Auth metadata. */
export function pushJourneySignupData(environment: PushEnvironment) {
  if (!allowed()) return undefined
  return { pazo_push_signup: journeyEnvironment(environment) }
}

// One send per step result per page load; the server keeps the count across visits.
const sent = new Set<string>()

export function recordPushJourney(entry: JourneyStep) {
  if (!allowed()) return
  const key = [entry.step, entry.context, entry.outcome, entry.petId ?? ''].join('|')
  if (sent.has(key)) return
  sent.add(key)
  void Promise.resolve(supabase.rpc('pazo_push_journey_record', {
    p_step: entry.step,
    p_context: entry.context,
    p_outcome: entry.outcome,
    p_pet_id: entry.petId ?? null,
  })).then(({ data, error }) => {
    // Not stored (for example, the account is not confirmed yet): allow a later retry.
    if (error || data !== true) sent.delete(key)
  }).catch(() => sent.delete(key))
}

/** Clears the per-page memory, for example when the account changes. */
export function resetPushJourney() {
  sent.clear()
}

/** The answer to the signup permission prompt is kept on this device until the account is signed in. */
export function rememberSignupPermission(permission: NotificationPermission | string) {
  if (!allowed()) return
  try {
    window.localStorage.setItem(SIGNUP_PERMISSION_KEY, JSON.stringify({ outcome: journeyPermission(permission), at: Date.now() }))
  } catch { /* Without storage the answer is simply not measured. */ }
}

export function takeSignupPermission(now = Date.now()): JourneyPermission | undefined {
  try {
    const raw = window.localStorage.getItem(SIGNUP_PERMISSION_KEY)
    window.localStorage.removeItem(SIGNUP_PERMISSION_KEY)
    return parseSignupPermission(raw, now)
  } catch {
    return undefined
  }
}

/** The result of the jump out of Instagram/Facebook waits on this device until the account signs in. */
export function rememberSocialExit(outcome: JourneySocialExit) {
  if (!allowed()) return
  try {
    window.localStorage.setItem(SOCIAL_EXIT_KEY, JSON.stringify({ outcome, at: Date.now() }))
  } catch { /* Without storage the jump is simply not measured. */ }
}

export function takeSocialExit(now = Date.now()): JourneySocialExit | undefined {
  try {
    const raw = window.localStorage.getItem(SOCIAL_EXIT_KEY)
    window.localStorage.removeItem(SOCIAL_EXIT_KEY)
    return parseSocialExit(raw, now)
  } catch {
    return undefined
  }
}
