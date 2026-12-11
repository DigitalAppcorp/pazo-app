// Administration view of step 1 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md.

export interface PushJourneySummary {
  accounts: number
  steps: { step: string; context: string; outcome: string; accounts: number }[]
  device_now: Record<string, number>
  left_social_browser: number
}

const count = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0
const text = (value: unknown) => typeof value === 'string' && value.length <= 40

/** Validates the RPC answer; anything unexpected is an error, never a guessed number. */
export function parsePushJourneySummary(data: unknown): PushJourneySummary | 'off' {
  if (!data || typeof data !== 'object') throw Error('PAZO_PUSH_JOURNEY_EMPTY')
  const value = data as Record<string, unknown>
  if (value.enabled === false) return 'off'
  const steps = value.steps, device = value.device_now
  if (value.enabled !== true || !count(value.accounts) || !count(value.left_social_browser) || !Array.isArray(steps)
    || !device || typeof device !== 'object' || Array.isArray(device)) throw Error('PAZO_PUSH_JOURNEY_SHAPE')
  for (const row of steps as Record<string, unknown>[]) {
    if (!row || !text(row.step) || !text(row.context) || !text(row.outcome) || !count(row.accounts)) throw Error('PAZO_PUSH_JOURNEY_SHAPE')
  }
  for (const [key, total] of Object.entries(device)) if (!text(key) || !count(total)) throw Error('PAZO_PUSH_JOURNEY_SHAPE')
  return {
    accounts: value.accounts as number,
    steps: steps as PushJourneySummary['steps'],
    device_now: device as Record<string, number>,
    left_social_browser: value.left_social_browser as number,
  }
}

export async function readPushJourneySummary(client: { rpc: (name: string) => PromiseLike<{ data: unknown; error: unknown }> }) {
  const { data, error } = await client.rpc('pazo_admin_push_journey_summary')
  if (error) throw error
  return parsePushJourneySummary(data)
}

const DEVICE_LABELS: Record<string, readonly [string, string]> = {
  subscribed: ['activos en el teléfono', 'on for the phone'],
  prompt: ['puede activarlos', 'can turn them on'],
  granted_not_subscribed: ['permiso sin suscripción', 'allowed, not subscribed'],
  turned_off: ['apagados en el teléfono', 'turned off on the phone'],
  in_app_browser: ['usa PAZO dentro de Instagram o Facebook', 'uses PAZO inside Instagram or Facebook'],
  ios_needs_install: ['iPhone sin PAZO instalado', 'iPhone without PAZO installed'],
  denied: ['bloqueados en el teléfono', 'blocked on the phone'],
  unsupported: ['navegador sin avisos', 'browser without alerts'],
}
const SIGNUP_LABELS: Record<string, readonly [string, string]> = {
  in_app_browser: ['se registró en Instagram o Facebook', 'signed up inside Instagram or Facebook'],
  ios_needs_install: ['se registró en iPhone sin instalar', 'signed up on iPhone without installing'],
  unsupported: ['se registró en un navegador sin avisos', 'signed up in a browser without alerts'],
  denied: ['se registró con avisos bloqueados', 'signed up with alerts blocked'],
  available: ['se registró en un navegador compatible', 'signed up in a compatible browser'],
}

/** One line per account in Administration → Users: where it stands now and where it signed up. */
export function pushStateLabel(state: { signup: string | null; device: string | null }, lang: 'es' | 'en') {
  const pick = (labels: Record<string, readonly [string, string]>, key: string | null) =>
    key && labels[key] ? labels[key][lang === 'es' ? 0 : 1] : null
  const parts = [pick(DEVICE_LABELS, state.device), pick(SIGNUP_LABELS, state.signup)].filter(Boolean)
  return parts.length ? parts.join(' · ') : (lang === 'es' ? 'sin datos aún' : 'no data yet')
}
