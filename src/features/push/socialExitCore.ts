// Step 2 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md: leave the
// Instagram/Facebook browser on the taps the person already makes, with no new buttons.
// Pure rules only, so they can be tested without a browser.

export type SocialExitTarget = 'signup' | 'login'

/** Marks the copy of PAZO opened in Chrome or Safari, so it continues where the tap was. */
export const SOCIAL_EXIT_PARAM = 'pazo_go'

/**
 * The address that asks the phone to open this same page outside the social app.
 * Android: an intent for Chrome. iPhone: Safari's own scheme. Anything else: no jump.
 * The page keeps its campaign code (utm_*) because the whole address travels.
 */
export function socialExitUrl(href: string, userAgent: string, target: SocialExitTarget): string | null {
  let url: URL
  try { url = new URL(href) } catch { return null }
  if (url.protocol !== 'https:') return null
  url.searchParams.set(SOCIAL_EXIT_PARAM, target)
  url.hash = ''
  const rest = `${url.host}${url.pathname}${url.search}`
  if (/Android/i.test(userAgent)) return `intent://${rest}#Intent;scheme=https;package=com.android.chrome;end`
  if (/iPhone|iPad|iPod/.test(userAgent)) return `x-safari-https://${rest}`
  return null
}

/** Reads the marker on arrival and gives back the address without it. */
export function readSocialExitArrival(href: string): { target: SocialExitTarget; cleanHref: string } | null {
  let url: URL
  try { url = new URL(href) } catch { return null }
  const value = url.searchParams.get(SOCIAL_EXIT_PARAM)
  if (value !== 'signup' && value !== 'login') return null
  url.searchParams.delete(SOCIAL_EXIT_PARAM)
  return { target: value, cleanHref: url.toString() }
}

/** How long the page waits for the phone to switch apps before continuing in place. */
export const SOCIAL_EXIT_WAIT_MS = 1400
