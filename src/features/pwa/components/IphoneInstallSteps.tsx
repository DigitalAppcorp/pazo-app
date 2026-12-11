// Step 3 of docs/reatraccion/HOJA_DE_RUTA_ALCANCE_AVISOS_20261208.md: on iPhone, alerts only
// arrive in PAZO opened from the Home Screen icon. Three drawn steps, each with its own text,
// so the drawing helps but is never the only explanation. Surfaces only, no outlines.

const ShareGlyph = () => (
  <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" focusable="false">
    <path d="M14 17h-3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V19a2 2 0 0 0-2-2h-3" fill="none" stroke="#1F7AE0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M20 24V6m-6 6 6-6 6 6" fill="none" stroke="#1F7AE0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const AddGlyph = () => (
  <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" focusable="false">
    <rect x="7" y="7" width="26" height="26" rx="7" fill="#204E4A" />
    <path d="M20 13v14m-7-7h14" stroke="#FFFEFB" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
)

const IconGlyph = () => (
  <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" focusable="false">
    <rect x="6" y="6" width="28" height="28" rx="8" fill="#DDE53D" />
    <ellipse cx="20" cy="24" rx="6" ry="4.8" fill="#204E4A" />
    <ellipse cx="13.5" cy="17.5" rx="2" ry="2.7" fill="#204E4A" transform="rotate(-25 13.5 17.5)" />
    <ellipse cx="18" cy="14.5" rx="2" ry="2.7" fill="#204E4A" />
    <ellipse cx="23" cy="15" rx="2" ry="2.7" fill="#204E4A" />
    <ellipse cx="27" cy="19" rx="2" ry="2.7" fill="#204E4A" transform="rotate(25 27 19)" />
  </svg>
)

export function IphoneInstallSteps({ lang, className = '' }: { lang: 'es' | 'en'; className?: string }) {
  const es = lang === 'es'
  const steps = [
    { glyph: <ShareGlyph />, text: es ? 'En Safari, toca Compartir' : 'In Safari, tap Share' },
    { glyph: <AddGlyph />, text: es ? 'Elige «Añadir a pantalla de inicio»' : 'Choose “Add to Home Screen”' },
    { glyph: <IconGlyph />, text: es ? 'Abre PAZO desde ese ícono' : 'Open PAZO from that icon' },
  ]
  return (
    <ol aria-label={es ? 'Instalar PAZO en iPhone' : 'Install PAZO on iPhone'}
      className={'m-0 grid list-none grid-cols-3 gap-2 p-0 ' + className}>
      {steps.map((step, index) => (
        <li key={index} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-1.5 py-2.5 text-center">
          <span className="relative">
            {step.glyph}
            <span aria-hidden="true" className="absolute -left-2 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#204E4A] text-[11px] font-black text-white">{index + 1}</span>
          </span>
          <span className="text-[11.5px] font-bold leading-snug text-[#204E4A]">{step.text}</span>
        </li>
      ))}
    </ol>
  )
}
