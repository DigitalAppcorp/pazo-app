// Steps 2 (layer 4) and 4 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md:
// say exactly where to tap, for the phone in hand, instead of a general instruction.

type Lang = 'es' | 'en'

/** Inside Instagram/Facebook: the way out is the app's own ··· menu. */
export function socialBrowserHelp(lang: Lang) {
  return lang === 'es'
    ? { title: 'Abre PAZO en tu navegador', text: 'Aquí no llegan avisos. Toca ··· arriba a la derecha y elige «Abrir en el navegador».' }
    : { title: 'Open PAZO in your browser', text: 'Alerts cannot reach you here. Tap ··· at the top right and choose “Open in browser”.' }
}

/** Alerts were blocked on this phone: only its settings can unblock them. */
export function blockedAlertsHelp(lang: Lang, device: { ios: boolean; installed: boolean }) {
  const es = lang === 'es'
  const title = es ? 'Avisos bloqueados en este teléfono' : 'Alerts are blocked on this phone'
  if (device.ios) {
    return { title, text: es
      ? 'Abre Ajustes → Notificaciones → PAZO y activa «Permitir notificaciones».'
      : 'Open Settings → Notifications → PAZO and turn on “Allow Notifications”.' }
  }
  if (device.installed) {
    return { title, text: es
      ? 'Mantén presionado el ícono de PAZO → Información de la app → Notificaciones, y actívalas.'
      : 'Press and hold the PAZO icon → App info → Notifications, and turn them on.' }
  }
  return { title, text: es
    ? 'Toca el ícono junto a la dirección de la página → Permisos → Notificaciones, y elige Permitir.'
    : 'Tap the icon next to the page address → Permissions → Notifications, and choose Allow.' }
}
