import type { PushEnvironment } from './pushSupport'

// Pure rules for step 1 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md.
// The database accepts exactly these closed categories (push_journey_private.valid_step).

export type JourneyEnvironment = 'in_app_browser' | 'ios_needs_install' | 'unsupported' | 'denied' | 'available'
export type JourneyDevice = Exclude<JourneyEnvironment, 'available'>
  | 'prompt' | 'subscribed' | 'granted_not_subscribed' | 'turned_off'
export type JourneyPermission = 'granted' | 'denied' | 'dismissed'
export type JourneyOfferContext = 'care' | 'lost_alert' | 'bell' | 'home'
export type JourneyOfferOutcome = 'shown' | 'tapped' | 'active' | 'dismissed' | 'failed'
export type JourneyCareOutcome = 'shown' | 'started' | 'dismissed'
export type JourneySocialExit = 'opened' | 'stayed'

export type JourneyStep =
  | { step: 'device'; context: ''; outcome: JourneyDevice; petId?: undefined }
  | { step: 'signup_permission'; context: ''; outcome: JourneyPermission; petId?: undefined }
  | { step: 'offer'; context: JourneyOfferContext; outcome: JourneyOfferOutcome; petId?: string }
  | { step: 'care_suggestion'; context: 'first_pet'; outcome: JourneyCareOutcome; petId: string }
  | { step: 'social_exit'; context: ''; outcome: JourneySocialExit; petId?: undefined }

export function journeyEnvironment(environment: PushEnvironment): JourneyEnvironment {
  switch (environment) {
    case 'in-app-browser': return 'in_app_browser'
    case 'ios-needs-install': return 'ios_needs_install'
    case 'unsupported': return 'unsupported'
    case 'denied': return 'denied'
    default: return 'available'
  }
}

/** The state of alerts on this device, once the account is signed in and synced. */
export function journeyDevice(input: {
  environment: PushEnvironment
  permission: NotificationPermission | null
  subscribed: boolean
  turnedOffHere: boolean
}): JourneyDevice {
  const category = journeyEnvironment(input.environment)
  if (category !== 'available') return category
  if (input.turnedOffHere) return 'turned_off'
  if (input.permission === 'granted') return input.subscribed ? 'subscribed' : 'granted_not_subscribed'
  return 'prompt'
}

export function journeyPermission(permission: NotificationPermission | string): JourneyPermission {
  return permission === 'granted' ? 'granted' : permission === 'denied' ? 'denied' : 'dismissed'
}

export const SIGNUP_PERMISSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

/** Reads a stored signup answer; anything malformed, old or from the future is ignored. */
export function parseSignupPermission(raw: string | null, now: number): JourneyPermission | undefined {
  return parseStoredOutcome(raw, now, ['granted', 'denied', 'dismissed'] as const)
}

/** Reads the stored result of the jump out of Instagram/Facebook, kept until the account signs in. */
export function parseSocialExit(raw: string | null, now: number): JourneySocialExit | undefined {
  return parseStoredOutcome(raw, now, ['opened', 'stayed'] as const)
}

function parseStoredOutcome<T extends string>(raw: string | null, now: number, allowed: readonly T[]): T | undefined {
  if (!raw) return undefined
  try {
    const value = JSON.parse(raw) as { outcome?: unknown; at?: unknown }
    if (typeof value.at !== 'number' || now - value.at > SIGNUP_PERMISSION_TTL_MS || value.at > now) return undefined
    return allowed.find((item) => item === value.outcome)
  } catch {
    return undefined
  }
}
