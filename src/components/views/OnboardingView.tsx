import { PazoMotifIcon } from '../icons/PazoMotifIcons'
import { useState, useEffect, useRef } from 'react'
import type { Species, Pet } from '../../types/pazo'
import { IconCat, IconDog, IconRabbit, IconBird, IconPaw } from '../icons/PazoIcons'
import { useAuth } from '../../context/AuthContext'
import { createPetProfile } from '../../services/petService'
import { requestSignupPushPermission } from '../../features/push/pushService'
import { socialExitActive, leaveSocialBrowser } from '../../features/push/socialBrowserExit'
import { PostalCodeField } from '../../features/vigilante/PrivateDetailsFields'
import { isValidPostalCode } from '../../features/vigilante/privateDetails'
import { saveHouseholdPostalCode } from '../../features/vigilante/privateDetailsService'
import { stageMarketingFirstPetCreated } from '../../features/marketing/marketingRuntime'
import {observePrereg} from '../../features/marketing/preregRuntime'
import {observeSignupFailure} from '../../features/marketing/experienceDetails'
import { isValidPazoPassword } from '../../features/auth/recoveryFlow'
import { isGoogleAuthEnabled } from '../../features/auth/googleAuth'
import { GoogleSignInButton } from '../../features/auth/GoogleSignInButton'
import { PasswordVisibilityButton } from '../../features/auth/PasswordVisibilityButton'
import { pazoBuildVersion } from '../../features/release/buildVersion'
import { LegalPreviewDialog } from '../../features/legal/LegalPreviewDialog'
import { GratitudeWallPreview } from '../../features/supporter/components/GratitudeWallPreview'
import { WelcomeAnimatedCompanion } from '../../features/onboarding/components/WelcomeAnimatedCompanion'
import { PazoInstallControl } from '../../features/pwa/components/PazoInstallControl'
import { OnboardingProgress } from '../../features/onboarding/OnboardingProgress'
import { ResendConfirmationButton } from '../../features/auth/ResendConfirmationButton'
import { fetchNotifications, markNotificationRead } from '../../services/rescueService'
import type { LegalKind } from '../../features/legal/legalCopy'

interface OnboardingViewProps {
  initialStep?: 'A01' | 'A02' | 'A03' | 'A04'
  openFirstPetRequest?: number
  onComplete: (createdPet: Pet) => void
  onSkipToLogin: () => void
  onQuickDemo: () => void
  lang: 'es' | 'en'
  onToggleLang: () => void
  isCompletionCurrent?: () => boolean
}

export const OnboardingView = ({
  initialStep = 'A01',
  openFirstPetRequest = 0,
  onComplete,
  onSkipToLogin,
  onQuickDemo,
  lang,
  onToggleLang,
  isCompletionCurrent,
}: OnboardingViewProps) => {
  const [step, setStep] = useState<'A01' | 'A02' | 'A03' | 'A04'>(initialStep)
  useEffect(()=>{if(step==='A02')observePrereg('signup_start')},[step])
  const [legalKind, setLegalKind] = useState<LegalKind | null>(null)
  // Discoverable before account creation; this preview has no entitlement or consent.
  const [showGratitudeWall, setShowGratitudeWall] = useState(false)
  const gratitudeWelcomeLinkRef = useRef<HTMLButtonElement>(null)

  // Sincroniza el paso si cambia desde App.tsx (Vital para el redireccionamiento)
  useEffect(() => {
    if (initialStep) {
      setStep(initialStep)
    }
  }, [initialStep])
  useEffect(() => {
    if (openFirstPetRequest) setStep('A03')
  }, [openFirstPetRequest])

  // Datos del flujo de onboarding
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const passwordsDiffer = passwordConfirm !== '' && passwordConfirm !== password
  const [isOver18, setIsOver18] = useState(false)
  const [googleNeedsAge, setGoogleNeedsAge] = useState(false)
  const ageCheckbox = useRef<HTMLInputElement>(null)

  const { signUp, user } = useAuth()
  const [returnTip, setReturnTip] = useState<{ owner: string; id: string } | null>(null)
  useEffect(() => {
    if (step !== 'A03' || !user?.id || !user.email_confirmed_at || import.meta.env.VITE_PAZO_RETURN_TIPS_ENABLED !== 'true') return
    const owner = user.id
    let active = true
    void fetchNotifications(0, 1, 'return_no_pet').then(([notice]) => {
      if (active) setReturnTip(notice && !notice.read ? { owner, id: notice.id } : null)
    }).catch(() => undefined)
    return () => { active = false }
  }, [step, user?.id, user?.email_confirmed_at])
  const currentReturnTip = returnTip?.owner === user?.id ? returnTip : null
  const [isSigningUp, setIsSigningUp] = useState(false)
  const [awaitingEmailConfirmation, setAwaitingEmailConfirmation] = useState(false)
  const [inSocialBrowser] = useState(socialExitActive)

  const [petName, setPetName] = useState('')
  const [petSpecies, setPetSpecies] = useState<Species>('gato')
  const [petAge, setPetAge] = useState('')
  const [petPhoto, setPetPhoto] = useState('')
  const [petPhotoFile, setPetPhotoFile] = useState<File | null>(null)
  const [isSubmittingPet, setIsSubmittingPet] = useState(false)

  const handleGalleryPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      alert(lang === 'es' ? 'La imagen debe ser menor a 5MB.' : 'Image must be less than 5MB.')
      e.target.value = ''
      return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert(lang === 'es' ? 'Usa una imagen JPG, PNG o WEBP.' : 'Use a JPG, PNG, or WEBP image.')
      e.target.value = ''
      return
    }

    setPetPhotoFile(file)
    setPetPhoto(URL.createObjectURL(file))
  }

  const [zone, setZone] = useState('Los Ángeles')
  const [postalCode, setPostalCode] = useState('')
  const [postalCodeInvalid, setPostalCodeInvalid] = useState(false)
  const [interests, setInterests] = useState<string[]>([
    'Comunidades de gatos',
    'Lugares aptos para mascotas',
  ])

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    )
  }

  const handleSignUp = async () => {
    if (isSigningUp || awaitingEmailConfirmation) return
    if (!email || !password) {
      observeSignupFailure('missing_fields')
      alert(lang === 'es' ? 'Por favor ingresa un correo y contraseña.' : 'Please enter an email and password.')
      return
    }
    if (!isOver18) {
      observeSignupFailure('age_required')
      alert(lang === 'es' ? 'Debes confirmar que eres mayor de edad.' : 'You must confirm that you are 18 or older.')
      return
    }

    if (password !== passwordConfirm) {
      observeSignupFailure('password_mismatch')
      alert(lang === 'es' ? 'Las contraseñas no coinciden.' : 'Passwords do not match.')
      return
    }

    if (!isValidPazoPassword(password)) {
      observeSignupFailure('weak_password')
      alert(
        lang === 'es'
          ? 'Usa al menos 8 caracteres, una mayúscula, una minúscula y un número.'
          : 'Use at least 8 characters, one uppercase letter, one lowercase letter, and one number.'
      )
      return
    }

    setIsSigningUp(true)
    void requestSignupPushPermission()
    try {
      const outcome = await signUp(email.trim(), password)
      observePrereg(outcome==='failed'?'signup_error':'signup_requested')
      if (outcome === 'authenticated') {
        setPassword('')
        setPasswordConfirm('')
        setStep('A03')
      } else if (outcome === 'verify_email') {
        setPassword('')
        setPasswordConfirm('')
        setAwaitingEmailConfirmation(true)
      }
    } catch {
      observePrereg('signup_error')
      observeSignupFailure('network')
      alert(lang === 'es'
        ? 'No hay conexión. Inténtalo nuevamente.'
        : 'Connection error. Please try again.')
    } finally {
      setIsSigningUp(false)
    }
  }

  const handleFinishOnboarding = async () => {
    if (isSubmittingPet) return
    const isCurrent=isCompletionCurrent??(()=>true)
    if (!isCurrent()) return

    const normalizedName = petName.trim()
    if (!normalizedName) {
      alert(lang === 'es' ? 'Escribe el nombre de tu mascota.' : 'Enter your pet\'s name.')
      return
    }
    if (postalCode !== '' && !isValidPostalCode(postalCode)) {
      setPostalCodeInvalid(true)
      return
    }

    setIsSubmittingPet(true)

    try {
      const createdPet = await createPetProfile({
        name: normalizedName,
        species: petSpecies,
        age: petAge,
        photoUrl: petPhotoFile ? petPhoto : undefined,
        photoFile: petPhotoFile,
        zone,
        interests,
      },isCurrent)

      if (!isCurrent()) return
      // Optional and private: a failure here must never block entering PAZO.
      if (postalCode) {
        await saveHouseholdPostalCode(postalCode).catch((error) => console.error('Error saving postal code:', error))
        if (!isCurrent()) return
      }
      stageMarketingFirstPetCreated()
      onComplete(createdPet)
    } catch (error) {
      if (!isCurrent()) return
      if (error instanceof Error&&error.name==='AbortError') {
        alert(lang==='es'?'Tu sesión cambió. Vuelve a intentarlo.':'Your session changed. Please try again.')
        return
      }
      const message = error instanceof Error ? error.message : 'Unknown error'
      alert(
        lang === 'es'
          ? `Hubo un problema al guardar tu mascota: ${message}`
          : `There was a problem saving your pet: ${message}`
      )
    } finally {
      if (isCurrent()) setIsSubmittingPet(false)
    }
  }

  return (
    <div className={`flex h-full min-h-0 flex-col justify-between bg-[#FAF8F5] relative overflow-hidden ${step === 'A01' ? 'px-4 pb-2 pt-2 sm:px-5 sm:pb-3 sm:pt-3' : 'p-6 sm:p-7'}`}>
      {/* Fondo orgánico sutil */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#E1E53F]/35 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 -left-28 w-60 h-60 bg-[#204E4A]/5 rounded-full blur-2xl pointer-events-none"></div>

      {step === 'A01' && (
        /* ================= A01 / BIENVENIDA · PO APPROVED ================= */
        <div className="relative z-10 flex h-full min-h-0 flex-col gap-2">
          <header className="flex shrink-0 items-center justify-between pb-0 pt-0">
            <div className="flex items-center gap-2">
              <span className="text-[29px] font-black tracking-tighter text-[#204E4A]">pazo.</span>
              <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#E1E53F]"/>
            </div>
            <button type="button" onClick={onToggleLang}
              aria-label={lang === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
              className="min-h-11 rounded-full bg-white px-4 py-2.5 text-[14px] font-extrabold tracking-wide text-[#204E4A] shadow-[0_4px_13px_rgba(32,78,74,0.06)] hover:bg-[#EEF2E4] focus-visible:bg-[#E1E53F]/55">
              {lang === 'es' ? 'ES ▾' : 'EN ▾'}
            </button>
          </header>

          {/* A01 fits the actual visual viewport; no nested scrolling/card truncation. */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <section aria-labelledby="pazo-welcome-title"
              className="relative isolate flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[32px] bg-[linear-gradient(145deg,#A2BB78_0%,#9BB670_58%,#A5BC72_100%)] text-white shadow-[0_10px_28px_rgba(32,78,74,0.055)]">
              <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
                viewBox="0 0 380 510" preserveAspectRatio="none">
                <path className="pazo-welcome-line" d="M231-22Q212 53 291 85T397 58M290-13Q264 77 340 110T399 144"
                  stroke="#E9EDC6" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
                <path className="pazo-welcome-line pazo-welcome-line--slow"
                  d="M-25 308Q69 264 73 350T-35 449M-14 457Q98 389 126 499"
                  stroke="#EEF0CB" strokeWidth="2.6" fill="none" strokeLinecap="round"/>
              </svg>
              <span aria-hidden="true" className="pazo-welcome-heart absolute right-[10%] top-[40%] z-10 text-[#EAF0C0]">
                <svg width="25" height="30" viewBox="0 0 28 33" fill="currentColor">
                  <path d="M14 29Q-4 14 5 6 12 0 14 11 22 0 28 9 31 18 14 29Z"/>
                </svg>
              </span>
              <span aria-hidden="true" className="pazo-welcome-heart pazo-welcome-heart--delay absolute left-[9%] top-[52%] z-10 text-[#F5E6B8]">
                <svg width="19" height="21" viewBox="0 0 28 33" fill="currentColor">
                  <path d="M14 29Q-4 14 5 6 12 0 14 11 22 0 28 9 31 18 14 29Z"/>
                </svg>
              </span>

              <div className="relative z-10 shrink-0 px-5 pt-[clamp(12px,3vh,22px)]">
                <h1 id="pazo-welcome-title"
                  className="max-w-[290px] text-[clamp(24px,7.4vw,32px)] font-black leading-[1.06] tracking-tight">
                  {lang === 'es'
                    ? <>Hecho con amor<br/>para las mascotas</>
                    : <>Made with love<br/>for pets</>}
                </h1>
                <p className="mt-2 max-w-[285px] text-[clamp(12px,3.5vw,14px)] font-medium leading-[1.4] text-[#FFFAEB]">
                  {lang === 'es'
                    ? 'Únete y descubre la mejor app social para mascotas'
                    : 'Join and discover the best social app for pets'}
                </p>
              </div>

              {/* Correct reference scale: artwork spans the hero while title stays live DOM. */}
              <div aria-hidden="true"
                className="pointer-events-none absolute inset-x-[-3%] bottom-[20px] z-[1] flex h-[55%] max-h-[320px] items-end justify-center">
                <WelcomeAnimatedCompanion/>
              </div>
              <div className="pointer-events-none min-h-0 flex-1" aria-hidden="true"/>
              <div aria-hidden="true" className="relative z-10 flex shrink-0 items-center justify-center gap-2.5 pb-2 pt-1">
                <span className="h-2 w-2 rounded-full bg-white"/>
                <span className="h-2 w-2 rounded-full bg-white/45"/>
                <span className="h-2 w-2 rounded-full bg-white/45"/>
              </div>
            </section>
          </div>

          {/* Approved public gratitude-wall entry, separate from registration. */}
          <button ref={gratitudeWelcomeLinkRef} type="button"
            onClick={() => setShowGratitudeWall(true)}
            className="flex min-h-9 w-full shrink-0 items-center justify-center gap-2 rounded-full px-2 py-1 text-center text-[12px] font-bold text-[#52756F] hover:bg-[#F0F2E8] focus-visible:bg-[#E1E53F]/35">
            <IconPaw size={17} className="shrink-0 text-[#759C8D]"/>
            <span>{lang === 'es' ? 'Conoce a los Amigos de PAZO' : 'Meet the PAZO Friends'}</span>
            <span aria-hidden="true" className="text-[18px] leading-none">›</span>
          </button>

          <div className="shrink-0 space-y-1.5 pb-0">
            <button type="button" onClick={() => {observePrereg('signup_cta');leaveSocialBrowser('signup', () => setStep('A02'))}}
              className="flex min-h-11 w-full items-center justify-center rounded-full bg-[#E1E53F] px-4 py-2.5 text-[17px] font-extrabold text-[#204E4A] shadow-[0_7px_20px_rgba(225,229,63,0.28)] transition-colors hover:bg-[#EDF150] focus-visible:bg-[#EDF150]">
              {lang === 'es' ? 'Comenzar' : 'Get started'}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => leaveSocialBrowser('login', onSkipToLogin)}
                className="min-h-11 min-w-0 flex-1 rounded-full bg-white px-3 py-2.5 text-[clamp(12px,3.4vw,15px)] font-extrabold text-[#204E4A] shadow-[0_4px_14px_rgba(32,78,74,0.055)] hover:bg-[#F0F2E8] focus-visible:bg-[#E1E53F]/40">
                {lang === 'es' ? 'Ya tengo una cuenta' : 'I already have an account'}
              </button>
              <button type="button" onClick={onQuickDemo}
                className="min-h-11 shrink-0 rounded-full bg-[#ECEDE8] px-4 py-2.5 text-[14px] font-bold text-[#204E4A] hover:bg-[#E1E9D5] focus-visible:bg-[#E1E53F]/40">
                Demo
              </button>
            </div>
            <PazoInstallControl lang={lang} placement="welcome" />
            <p aria-label={lang === 'es' ? 'Versión de PAZO' : 'PAZO version'}
              className="pt-0.5 text-center text-[10px] font-medium tracking-[0.04em] text-[#5C7470]/60">
              {lang === 'es' ? 'Versión' : 'Version'} {pazoBuildVersion}
            </p>
          </div>
        </div>
      )}

      {step === 'A02' && (
        /* ================= A02 / REGISTRO ================= */
        <div className="flex flex-col h-full justify-between relative z-10 animate-slide-up">
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep('A01')}
              className="text-xs font-bold text-[#204E4A] bg-white px-3 py-1.5 rounded-full cursor-pointer soft-button"
            >
              {lang === 'es' ? "← Volver" : "← Back"}
            </button>
            <span className="text-[13px] font-bold text-[#5C7470]">{lang === 'es' ? "Paso 1 de 3" : "Step 1 of 3"}</span>
          </div>
          <OnboardingProgress stage={awaitingEmailConfirmation ? 1 : 0} lang={lang} />

          <div className="my-auto space-y-4">
            <div className="space-y-1">
              <h2 className="text-3xl font-black text-[#204E4A]">{lang === 'es' ? "Comencemos." : "Let’s get started."}</h2>
              <p className="text-xs text-[#5C7470]">
                {lang === 'es' ? "Una persona responsable, todas sus mascotas." : "One responsible person, all their pets."}
              </p>
            </div>

            {awaitingEmailConfirmation ? (
              <div role="status" className="p-4 pazo-glass-card border border-[#204E4A]/15 rounded-2xl text-[#204E4A] space-y-3">
                <h3 className="font-extrabold text-base">
                  {lang === 'es' ? 'Revisa tu correo' : 'Check your email'}
                </h3>
                <p className="text-xs text-[#5C7470] leading-relaxed">
                  {inSocialBrowser
                    // Inside Instagram/Facebook the email link is the way out: it opens the normal browser signed in.
                    ? (lang === 'es'
                      ? 'Si tu dirección puede registrarse, recibirás un enlace de confirmación. Abre el enlace del correo: PAZO se abrirá con tu cuenta lista para agregar a tu mascota.'
                      : 'If your address can be registered, you will receive a confirmation link. Open the link in the email: PAZO will open with your account ready to add your pet.')
                    : (lang === 'es'
                      ? 'Si tu dirección puede registrarse, recibirás un enlace de confirmación. Confirma tu correo y después inicia sesión para agregar tu mascota.'
                      : 'If your address can be registered, you will receive a confirmation link. Confirm your email, then sign in to add your pet.')}
                </p>
                <p className="rounded-2xl bg-[#E1E53F]/35 px-3 py-2.5 text-[13px] leading-snug text-[#204E4A]">
                  <strong className="font-extrabold">{lang === 'es' ? '¿No lo ves? ' : "Can't find it? "}</strong>
                  {lang === 'es'
                    ? 'Revisa tu carpeta de spam o correo no deseado. Si usas Gmail, mira también en Promociones. Puede tardar unos minutos.'
                    : 'Check your spam or junk folder. On Gmail, also look in Promotions. It can take a few minutes.'}
                </p>
                <ResendConfirmationButton email={email} lang={lang} />
                {/* Signing in here would keep the person inside Instagram/Facebook, where alerts cannot arrive. */}
                {!inSocialBrowser && (
                <button type="button" onClick={onSkipToLogin}
                  className="w-full bg-[#204E4A] text-white rounded-full py-3 text-xs font-extrabold cursor-pointer">
                  {lang === 'es' ? 'Ya confirmé: iniciar sesión' : 'Confirmed: sign in'}
                </button>
                )}
                <button type="button" onClick={() => setAwaitingEmailConfirmation(false)}
                  className="w-full text-xs font-bold text-[#5C7470] underline cursor-pointer">
                  {lang === 'es' ? 'Usar otro correo' : 'Use another email'}
                </button>
              </div>
            ) : (
            <div className="space-y-3 pt-1 text-xs">
              <div>
                <label htmlFor="pazo-signup-email" className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Correo electrónico" : "Email"}</label>
                <input
                  id="pazo-signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={lang === 'es' ? "tu@correo.com" : "you@example.com"}
                  className="w-full bg-white rounded-2xl px-3.5 py-3 text-xs text-[#204E4A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="pazo-signup-password" className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Contraseña" : "Password"}</label>
                <div className="relative">
                  <input
                    id="pazo-signup-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full bg-white rounded-2xl py-3 pl-3.5 pr-12 text-xs text-[#204E4A] focus:outline-none"
                  />
                  <PasswordVisibilityButton lang={lang} visible={showPassword} onToggle={() => setShowPassword(!showPassword)}/>
                </div>
                <span className="block text-[13px] text-[#5C7470] mt-1">
                  {lang === 'es'
                    ? 'Mínimo 8 caracteres, con mayúscula, minúscula y número.'
                    : 'At least 8 characters with uppercase, lowercase, and a number.'}
                </span>
              </div>

              <div>
                <label htmlFor="pazo-signup-password-confirm" className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Confirmar contraseña" : "Confirm password"}</label>
                <input
                  id="pazo-signup-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  aria-invalid={passwordsDiffer}
                  className="w-full bg-white rounded-2xl px-3.5 py-3 text-xs text-[#204E4A] focus:outline-none"
                />
                {passwordsDiffer && (
                  <p role="alert" className="mt-1 text-[13px] font-bold text-[#204E4A]">
                    {lang === 'es' ? 'Las contraseñas no coinciden.' : 'Passwords do not match.'}
                  </p>
                )}
              </div>

              <label className={`-mx-3 flex min-h-11 items-center gap-2 rounded-2xl px-3 cursor-pointer ${googleNeedsAge ? 'bg-[#E1E53F] font-semibold text-[#204E4A]' : 'text-[#5C7470]'}`}>
                <input
                  ref={ageCheckbox}
                  type="checkbox"
                  checked={isOver18}
                  onChange={(e) => {
                    setIsOver18(e.target.checked)
                    setGoogleNeedsAge(false)
                  }}
                  className="rounded text-[#204E4A]"
                />
                <span className="text-[14px]">
                  {lang === 'es'
                    ? 'Confirmo que tengo 18 años o más.'
                    : 'I confirm that I am 18 or older.'}
                </span>
              </label>
              {googleNeedsAge && (
                <p role="alert" className="text-[14px] font-bold leading-snug text-[#204E4A]">
                  {lang === 'es'
                    ? 'Para continuar con Google, marca que tienes 18 años o más.'
                    : 'To continue with Google, confirm that you are 18 or older.'}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-[14px]">
                <button type="button" onClick={() => setLegalKind('privacy')}
                  className="font-semibold text-[#204E4A] underline underline-offset-2 focus-visible:bg-[#E1E53F]">
                  {lang === 'es' ? 'Política de privacidad' : 'Privacy policy'}
                </button>
                <button type="button" onClick={() => setLegalKind('terms')}
                  className="font-semibold text-[#204E4A] underline underline-offset-2 focus-visible:bg-[#E1E53F]">
                  {lang === 'es' ? 'Términos de uso' : 'Terms of use'}
                </button>
              </div>

              <button
                onClick={handleSignUp}
                disabled={isSigningUp}
                className="w-full disabled:opacity-60 bg-[#204E4A] hover:bg-[#183d3a] text-white font-extrabold py-3.5 rounded-full text-xs shadow-md transition-all cursor-pointer mt-2"
              >
                {isSigningUp
                  ? (lang === 'es' ? 'Creando cuenta...' : 'Creating account...')
                  : (lang === 'es' ? 'Crear cuenta' : 'Create account')}
              </button>

              {isGoogleAuthEnabled(import.meta.env) && (
                <div className="pt-1 space-y-2">
                  <p className="text-center text-[12px] font-extrabold text-[#204E4A]">
                    <span className="inline-block rounded-full bg-[#E1E53F]/50 px-2.5 py-1">{lang === 'es' ? 'Con Google puedes entrar sin esperar un correo de confirmación.' : 'With Google, you can sign in without waiting for a confirmation email.'}</span>
                  </p>
                  <GoogleSignInButton lang={lang} confirmAdult={() => {
                    setGoogleNeedsAge(!isOver18)
                    if (!isOver18) {
                      observeSignupFailure('google_age')
                      ageCheckbox.current?.focus({ preventScroll: true })
                      ageCheckbox.current?.scrollIntoView({ block: 'center' })
                    }
                    return isOver18
                  }}/>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                {!isGoogleAuthEnabled(import.meta.env) && (
                <button
                  type="button"
                  disabled
                  className="flex-1 py-2 rounded-xl bg-white/70 font-semibold text-[14px] text-[#5C7470] cursor-not-allowed opacity-70"
                >
                  Google · {lang === 'es' ? 'próximamente' : 'coming soon'}
                </button>
                )}
                <button
                  type="button"
                  disabled
                  className="flex-1 py-2 rounded-xl bg-white/70 font-semibold text-[14px] text-[#5C7470] cursor-not-allowed opacity-70"
                >
                  Apple · {lang === 'es' ? 'próximamente' : 'coming soon'}
                </button>
              </div>
            </div>
            )}
          </div>

          <div className="text-center pb-2">
            <button
              onClick={onSkipToLogin}
              className="text-xs font-semibold text-[#5C7470] hover:text-[#204E4A] cursor-pointer"
            >
              {lang === 'es' ? "¿Ya tienes cuenta? Iniciar sesión" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      )}

      {step === 'A03' && (
        /* ================= A03 / CREAR MASCOTA ================= */
        <div className="flex flex-col h-full justify-between relative z-10 animate-slide-up">
          <div className="flex items-center justify-between pt-2">
            {user ? (
              <span role="status" className="text-xs font-bold text-[#204E4A] bg-white px-3 py-1.5 rounded-full">
                {lang === 'es' ? 'Sesión recuperada' : 'Session restored'}
              </span>
            ) : (
              <button
                onClick={() => setStep('A02')}
                className="text-xs font-bold text-[#204E4A] bg-white px-3 py-1.5 rounded-full cursor-pointer soft-button"
              >
                {lang === 'es' ? "← Volver" : "← Back"}
              </button>
            )}
            <span className="text-[13px] font-bold text-[#5C7470]">{lang === 'es' ? "Paso 2 de 3" : "Step 2 of 3"}</span>
          </div>
          <OnboardingProgress stage={2} lang={lang} />

          <div className="my-auto min-h-0 space-y-4 overflow-y-auto py-2">
            <div className="space-y-1">
              <h2 className="text-3xl font-black text-[#204E4A]">{lang === 'es' ? "¿Quién te acompaña?" : "Who is by your side?"}</h2>
              <p className="text-xs text-[#5C7470]">
                {lang === 'es' ? "Añade cualquier especie. La app se adapta con cariño." : "Add your pet. Choose their species below."}
              </p>
              {currentReturnTip && <p className="mt-3 rounded-xl bg-[#EAF2E5] p-3 text-xs font-medium leading-relaxed text-[#315B55]">
                {lang === 'es' ? 'Gracias por volver a PAZO. Crea el perfil de tu mascota y ten su foto y su agenda en un solo lugar.'
                  : 'Thanks for coming back to PAZO. Create your pet’s profile to keep their photo and care schedule in one place.'}
              </p>}
            </div>

            {/* Avatar selector conectado a la galería */}
            <div className="flex items-center gap-3 p-3 pazo-glass-card rounded-2xl soft-card">
              {petPhoto ? (
                <img src={petPhoto} alt={lang === 'es' ? "Foto elegida para tu mascota" : "Selected pet photo"} className="w-14 h-14 rounded-2xl object-cover shrink-0" />
              ) : (
                <div aria-hidden="true" className="w-14 h-14 rounded-2xl bg-[#FAF8F5] flex items-center justify-center shrink-0 text-[#204E4A]">
                  <IconPaw size={24} />
                </div>
              )}
              <div className="flex-1">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#204E4A] bg-[#FAF8F5] px-3.5 py-2 rounded-full cursor-pointer soft-button hover:bg-[#204E4A]/5 transition-colors">
                  <span className="inline-flex items-center gap-1.5"><PazoMotifIcon kind="camera" size={17} />{lang === 'es' ? 'Cambiar fotografía' : 'Change photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleGalleryPhotoChange}
                    className="hidden"
                  />
                </label>
                <span className="block text-[13px] text-[#5C7470] mt-1">{lang === 'es' ? "Sube una foto desde tu galería" : "Upload a photo from your gallery"}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Nombre" : "Name"}</label>
                <input
                  type="text"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder={lang === 'es' ? "Ej: Luna, Bruno, Nube..." : "E.g. Luna, Bruno, Cloud..."}
                  className="w-full bg-white rounded-2xl px-3.5 py-2.5 text-xs text-[#204E4A]"
                />
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Especie" : "Species"}</label>
                <div role="group" aria-label={lang === 'es' ? 'Seleccionar especie' : 'Select species'} className="grid grid-cols-4 gap-2">
                  {(['gato', 'perro', 'conejo', 'ave'] as Species[]).map((sp) => {
                    const isSelected = petSpecies === sp
                    const name = sp === 'gato'
                      ? (lang === 'es' ? 'Gato' : 'Cat')
                      : sp === 'perro'
                        ? (lang === 'es' ? 'Perro' : 'Dog')
                        : sp === 'conejo'
                          ? (lang === 'es' ? 'Conejo' : 'Rabbit')
                          : (lang === 'es' ? 'Ave' : 'Bird')
                    return (
                      <button
                        key={sp}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={name}
                        onClick={() => setPetSpecies(sp)}
                        className={`flex h-[74px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[18px] px-1.5 py-2 text-center transition-colors duration-200 ${isSelected
                          ? 'bg-[#204E4A] text-[#E1E53F] shadow-[0_5px_15px_rgba(32,78,74,0.15)]'
                          : 'bg-white/80 text-[#5C7470] shadow-[0_3px_12px_rgba(32,78,74,0.05)] backdrop-blur-md hover:bg-white'}`}
                      >
                        <span aria-hidden="true" className="flex h-[24px] items-center justify-center">
                          {sp === 'gato' ? <IconCat size={23} /> : sp === 'perro' ? <IconDog size={23} /> : sp === 'conejo' ? <IconRabbit size={23} /> : <IconBird size={23} />}
                        </span>
                        <span className="block w-full truncate text-[12px] font-extrabold leading-tight">{name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Edad aproximada" : "Approximate age"}</label>
                <input
                  type="text"
                  value={petAge}
                  onChange={(e) => setPetAge(e.target.value)}
                  placeholder={lang === 'es' ? "Ej: 3 años o fecha estimada" : "E.g. 3 years or estimated date"}
                  className="w-full bg-white rounded-2xl px-3.5 py-2.5 text-xs text-[#204E4A]"
                />
              </div>

              <p className="text-[13px] text-[#5C7470]">{lang === 'es' ? "Raza y datos médicos se pueden añadir después." : "Breed and medical details can be added later."}</p>
              <aside aria-label={lang === 'es' ? 'Aviso de privacidad' : 'Privacy notice'} className="px-1 text-[12px] leading-relaxed text-[#71847F]">
                <span>
                  {lang === 'es'
                    ? 'El nombre, especie y foto de tu mascota pueden ser públicos. Evita incluir datos personales. '
                    : "Your pet's name, species and photo may be public. Avoid including personal information. "}
                </span>
                <button type="button" onClick={() => setLegalKind('privacy')} className="inline text-[12px] font-semibold text-[#204E4A] underline underline-offset-2">
                  {lang === 'es' ? 'Ver privacidad' : 'Privacy details'}
                </button>
              </aside>
            </div>
          </div>

          <div className="pb-2">
            <button
              onClick={() => {
                if (currentReturnTip) {
                  void markNotificationRead(currentReturnTip.id).catch(() => undefined)
                  setReturnTip(null)
                }
                setStep('A04')
              }}
              className="w-full bg-[#E1E53F] hover:bg-[#d8dc35] text-[#204E4A] font-extrabold py-3.5 rounded-full text-xs shadow-md cursor-pointer transition-all"
            >
              {lang === 'es' ? "Continuar" : "Continue"}
            </button>
          </div>
        </div>
      )}

      {step === 'A04' && (
        /* ================= A04 / ZONA E INTERESES ================= */
        <div className="flex flex-col h-full justify-between relative z-10 animate-slide-up">
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setStep('A03')}
              className="text-xs font-bold text-[#204E4A] bg-white px-3 py-1.5 rounded-full cursor-pointer soft-button"
            >
              {lang === 'es' ? "← Volver" : "← Back"}
            </button>
            <span className="text-[13px] font-bold text-[#5C7470]">{lang === 'es' ? "Paso 3 de 3" : "Step 3 of 3"}</span>
          </div>
          <OnboardingProgress stage={3} lang={lang} />

          <div className="my-auto space-y-4">
            <div className="space-y-1">
              <h2 className="text-3xl font-black text-[#204E4A]">{lang === 'es' ? "Cerca de ustedes." : "Close to you."}</h2>
              <p className="text-xs text-[#5C7470]">
                {lang === 'es' ? "Elige tu zona e intereses para empezar a explorar." : "Choose your area and interests to start exploring."}
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[14px] font-bold text-[#204E4A] mb-1">{lang === 'es' ? "Zona aproximada" : "Approximate area"}</label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder={lang === 'es' ? "Los Ángeles" : "Los Angeles"}
                  className="w-full bg-white rounded-2xl px-3.5 py-2.5 text-xs text-[#204E4A]"
                />
                <span className="text-[13px] text-[#5C7470] mt-0.5 block">{lang === 'es' ? "También puedes buscar sin GPS." : "You can also search without GPS."}</span>
              </div>

              <PostalCodeField
                value={postalCode}
                onChange={(value) => { setPostalCode(value); setPostalCodeInvalid(false) }}
                lang={lang}
                invalid={postalCodeInvalid}
                labelClassName="block text-[14px] font-bold text-[#204E4A] mb-1"
                inputClassName="w-full bg-white rounded-2xl px-3.5 py-2.5 text-xs text-[#204E4A]"
              />

              <div>
                <label className="block text-[14px] font-bold text-[#204E4A] mb-1.5">{lang === 'es' ? "¿Qué les interesa?" : "What interests you?"}</label>
                <div className="space-y-2">
                  {[
                    'Comunidades de gatos',
                    'Lugares aptos para mascotas',
                    'Actividades y encuentros',
                    'Nutrición y alimentación natural',
                  ].map((topic) => {
                    const selected = interests.includes(topic)
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleInterest(topic)}
                        className={`w-full p-3 rounded-2xl text-xs font-bold flex justify-between items-center transition-all cursor-pointer soft-button ${selected ? 'bg-[#204E4A] text-[#E1E53F]' : 'bg-white text-[#5C7470]'} `}
                      >
                        <span>{lang === 'es' ? topic : ({
                          'Comunidades de gatos': 'Cat communities',
                          'Lugares aptos para mascotas': 'Pet-friendly places',
                          'Actividades y encuentros': 'Activities and meetups',
                          'Nutrición y alimentación natural': 'Nutrition and natural food',
                        } as Record<string, string>)[topic]}</span>
                        <span>{selected ? '✓' : '+'}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="pb-2 space-y-2">
            <button
              onClick={handleFinishOnboarding}
              disabled={isSubmittingPet}
              className="w-full bg-[#E1E53F] hover:bg-[#d8dc35] disabled:opacity-60 text-[#204E4A] font-extrabold py-4 rounded-full text-sm shadow-[0_8px_25px_rgba(225,229,63,0.38)] cursor-pointer transition-all"
            >
              {isSubmittingPet
                ? (lang === 'es' ? 'Guardando mascota...' : 'Saving pet...')
                : (lang === 'es' ? 'Crear perfil y entrar' : 'Create profile and enter')}
            </button>
            <p className="text-[13px] text-center text-[#5C7470]">
              {lang === 'es' ? "Podrás cambiar estos ajustes en cualquier momento desde tu perfil." : "You can change these settings anytime from your profile."}
            </p>
          </div>
        </div>
      )}
      {step === 'A01' && showGratitudeWall && (
        <GratitudeWallPreview
          lang={lang}
          onClose={() => {
            setShowGratitudeWall(false)
            gratitudeWelcomeLinkRef.current?.focus()
          }}
        />
      )}
      {legalKind && <LegalPreviewDialog kind={legalKind} lang={lang} onClose={() => setLegalKind(null)} />}
    </div>
  )
}
