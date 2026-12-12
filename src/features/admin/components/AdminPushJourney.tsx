import { useEffect, useState } from 'react'
import { supabase } from '../../../services/supabaseClient'
import { readPushJourneySummary, type PushJourneySummary } from '../adminPushJourney'

type State = { status: 'loading' | 'off' | 'error' } | { status: 'ready'; summary: PushJourneySummary }

type Label = readonly [es: string, en: string]
const DEVICE: Record<string, Label> = {
  subscribed: ['Avisos activos', 'Alerts on'],
  prompt: ['Pueden activarlos', 'Can turn them on'],
  granted_not_subscribed: ['Permiso sin suscripción', 'Allowed, not subscribed'],
  turned_off: ['Apagados en el teléfono', 'Turned off on the phone'],
  in_app_browser: ['Dentro de Instagram o Facebook', 'Inside Instagram or Facebook'],
  ios_needs_install: ['iPhone sin PAZO instalado', 'iPhone without PAZO installed'],
  denied: ['Bloqueados en el teléfono', 'Blocked on the phone'],
  unsupported: ['Navegador sin avisos', 'Browser without alerts'],
}
const SIGNUP: Record<string, Label> = {
  in_app_browser: DEVICE.in_app_browser, ios_needs_install: DEVICE.ios_needs_install, unsupported: DEVICE.unsupported,
  denied: DEVICE.denied, available: ['Navegador compatible', 'Compatible browser'],
}
const OFFER_CONTEXT: Record<string, Label> = { care: ['Agenda', 'Care'], lost_alert: ['Mascota perdida', 'Lost pet'], bell: ['Campana', 'Bell'], home: ['Tarjeta única', 'One-time card'] }
const OFFER_STEPS: readonly (readonly [string, Label])[] = [
  ['shown', ['vista', 'seen']], ['tapped', ['tocada', 'tapped']], ['active', ['activada', 'turned on']],
  ['dismissed', ['sin permiso', 'not allowed']], ['failed', ['falló', 'failed']],
]
const CARE_STEPS: readonly (readonly [string, Label])[] = [
  ['shown', ['vista', 'seen']], ['started', ['empezada', 'started']], ['dismissed', ['«Ahora no»', '“Not now”']],
]

function Rows({ entries, lang }: { entries: [Label, number][]; lang: 'es' | 'en' }) {
  const max = Math.max(1, ...entries.map(([, value]) => value))
  return <ul className="m-0 mt-2 list-none space-y-1.5 p-0">
    {entries.map(([label, value]) => <li key={label[0]} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-[13px]">
      <span className="font-semibold">{lang === 'es' ? label[0] : label[1]}</span>
      <span className="font-black tabular-nums">{value.toLocaleString(lang)}</span>
      <span aria-hidden="true" className="col-span-2 h-1.5 rounded-full bg-[#EDF3E8]">
        <span className="block h-1.5 rounded-full bg-[#204E4A]" style={{ width: `${Math.round(value / max * 100)}%` }} />
      </span>
    </li>)}
  </ul>
}

export function AdminPushJourney({ lang }: { lang: 'es' | 'en' }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const es = lang === 'es'
  useEffect(() => {
    let active = true
    void readPushJourneySummary(supabase).then((summary) => {
      if (active) setState(summary === 'off' ? { status: 'off' } : { status: 'ready', summary })
    }).catch(() => { if (active) setState({ status: 'error' }) })
    return () => { active = false }
  }, [])

  const count = (summary: PushJourneySummary, step: string, context: string, outcome: string) =>
    summary.steps.find(s => s.step === step && s.context === context && s.outcome === outcome)?.accounts ?? 0

  return <section aria-labelledby="admin-push-journey" className="rounded-[24px] bg-white px-5 py-4 text-[#204E4A]">
    <h2 id="admin-push-journey" className="text-base font-black">{es ? '¿Dónde se pierden los avisos?' : 'Where do alerts get lost?'}</h2>
    {state.status === 'ready' ? <div className="mt-3 grid gap-4 md:grid-cols-2">
      <div>
        <h3 className="text-[13px] font-extrabold text-[#536E64]">{es ? 'Teléfonos hoy' : 'Phones now'}</h3>
        <Rows lang={lang} entries={Object.entries(DEVICE).map(([key, label]) => [label, state.summary.device_now[key] ?? 0] as [Label, number])
          .filter(([, value]) => value > 0)} />
      </div>
      <div>
        <h3 className="text-[13px] font-extrabold text-[#536E64]">{es ? 'Al registrarse con correo' : 'At email signup'}</h3>
        <Rows lang={lang} entries={[
          ...Object.entries(SIGNUP).map(([key, label]) => [label, count(state.summary, 'signup', '', key)] as [Label, number]).filter(([, value]) => value > 0),
          [['Salieron de Instagram o Facebook', 'Left Instagram or Facebook'], state.summary.left_social_browser],
        ]} />
      </div>
      <div>
        <h3 className="text-[13px] font-extrabold text-[#536E64]">{es ? 'Salto automático desde Instagram o Facebook' : 'Automatic jump from Instagram or Facebook'}</h3>
        <Rows lang={lang} entries={[
          [['Se abrió Chrome o Safari', 'Chrome or Safari opened'], count(state.summary, 'social_exit', '', 'opened')],
          [['Se quedó dentro de la app', 'Stayed inside the app'], count(state.summary, 'social_exit', '', 'stayed')],
        ]} />
      </div>
      {Object.entries(OFFER_CONTEXT).map(([context, label]) => <div key={context}>
        <h3 className="text-[13px] font-extrabold text-[#536E64]">{es ? `Oferta de avisos · ${label[0]}` : `Alerts offer · ${label[1]}`}</h3>
        <Rows lang={lang} entries={OFFER_STEPS.map(([outcome, step]) => [step, count(state.summary, 'offer', context, outcome)] as [Label, number])} />
      </div>)}
      <div>
        <h3 className="text-[13px] font-extrabold text-[#536E64]">{es ? 'Sugerencia del primer cuidado' : 'First care suggestion'}</h3>
        <Rows lang={lang} entries={CARE_STEPS.map(([outcome, step]) => [step, count(state.summary, 'care_suggestion', 'first_pet', outcome)] as [Label, number])} />
      </div>
      <p className="m-0 text-xs text-[#5C7470] md:col-span-2">{es
        ? `${state.summary.accounts.toLocaleString(lang)} cuentas con datos. Cifras de cuentas, sin pruebas ni Administración.`
        : `${state.summary.accounts.toLocaleString(lang)} accounts with data. Account counts, excluding test and admin accounts.`}</p>
    </div> : <p role="status" className="mt-2 text-sm text-[#5C7470]">
      {state.status === 'loading' ? (es ? 'Cargando…' : 'Loading…')
        : state.status === 'off' ? (es ? 'Sin datos aún' : 'No data yet')
          : (es ? 'No pudimos cargar los datos.' : 'We could not load the data.')}
    </p>}
  </section>
}
