import { useEffect, useState } from 'react'
import Onboarding from './Onboarding.jsx'
import WelcomePage from './WelcomePage.jsx'

const STORAGE_KEY = 'edupath-onboarding-v1'
const SCREEN_STORAGE_KEY = 'edupath-screen-v1'
const COMPLETED_PROFILES_KEY = 'edupath-completed-profiles-v1'

const emptyAnswers = {
  goal: '',
  experience: '',
  skills: [],
  otherSkill: '',
  hours: '',
  preference: '',
}

function readDraft() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      return {
        draft: {
          answers: { ...emptyAnswers, skills: [] },
          step: 0,
          returnToSummary: false,
        },
        hasDraft: false,
        error: '',
      }
    }

    const parsed = JSON.parse(saved)
    if (
      parsed?.version !== 1 ||
      !parsed.answers ||
      typeof parsed.answers !== 'object' ||
      !Number.isInteger(parsed.step) ||
      parsed.step < 0 ||
      parsed.step > 5
    ) {
      return {
        draft: {
          answers: { ...emptyAnswers, skills: [] },
          step: 0,
          returnToSummary: false,
        },
        hasDraft: false,
        error: 'Your saved draft could not be read, so a fresh profile is ready.',
      }
    }

    return {
      draft: {
        step: parsed.step,
        returnToSummary: parsed.returnToSummary === true,
        answers: {
          ...emptyAnswers,
          ...parsed.answers,
          skills: Array.isArray(parsed.answers.skills)
            ? parsed.answers.skills
            : [],
        },
      },
      hasDraft: true,
      error: '',
    }
  } catch {
    return {
      draft: {
        answers: { ...emptyAnswers, skills: [] },
        step: 0,
        returnToSummary: false,
      },
      hasDraft: false,
      error: 'Your saved draft could not be read, so a fresh profile is ready.',
    }
  }
}

function readCompletedProfiles() {
  try {
    const saved = localStorage.getItem(COMPLETED_PROFILES_KEY)
    if (!saved) return { profiles: [], error: '' }

    const parsed = JSON.parse(saved)
    if (parsed?.version !== 1 || !Array.isArray(parsed.profiles)) {
      return {
        profiles: [],
        error: 'Saved learner profiles could not be read in this browser.',
      }
    }

    return {
      profiles: parsed.profiles.filter(
        (profile) =>
          typeof profile?.id === 'string' &&
          profile.answers &&
          typeof profile.answers === 'object',
      ),
      error: '',
    }
  } catch {
    return {
      profiles: [],
      error: 'Saved learner profiles could not be read in this browser.',
    }
  }
}

function readInitialState() {
  const draftState = readDraft()
  const profileState = readCompletedProfiles()
  let screen = draftState.hasDraft ? 'onboarding' : 'welcome'
  let activeProfileId = null
  let screenError = ''

  try {
    const saved = localStorage.getItem(SCREEN_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      const allowedScreens = ['welcome', 'onboarding', 'complete']
      if (parsed?.version === 1 && allowedScreens.includes(parsed.screen)) {
        if (
          parsed.screen !== 'complete' ||
          profileState.profiles.some(
            (profile) => profile.id === parsed.profileId,
          )
        ) {
          screen = parsed.screen
          activeProfileId =
            parsed.screen === 'complete' ? parsed.profileId : null
        } else {
          screenError =
            'Your last screen could not be restored, so the welcome page is ready.'
        }
      } else {
        screenError =
          'Your last screen could not be restored, so the welcome page is ready.'
      }
    }
  } catch {
    screenError =
      'Your last screen could not be restored, so the saved draft or welcome page is ready.'
  }

  return {
    draft: draftState.draft,
    screen,
    profiles: profileState.profiles,
    activeProfileId,
    error: draftState.error || profileState.error || screenError,
  }
}

function App() {
  const [initial] = useState(readInitialState)
  const [draft, setDraft] = useState(initial.draft)
  const [completedProfiles, setCompletedProfiles] = useState(initial.profiles)
  const [activeProfileId, setActiveProfileId] = useState(
    initial.activeProfileId,
  )
  const [storageNotice, setStorageNotice] = useState(initial.error)
  const [screen, setScreen] = useState(initial.screen)

  useEffect(() => {
    if (screen !== 'onboarding') return

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, ...draft }),
      )
      setStorageNotice('')
    } catch {
      setStorageNotice(
        'We could not save this draft in your browser. Keep this tab open to avoid losing your answers.',
      )
    }
  }, [draft, screen])

  useEffect(() => {
    try {
      localStorage.setItem(
        SCREEN_STORAGE_KEY,
        JSON.stringify({
          version: 1,
          screen,
          ...(screen === 'complete' ? { profileId: activeProfileId } : {}),
        }),
      )
    } catch {
      setStorageNotice(
        'Your current screen could not be saved in this browser.',
      )
    }
  }, [screen, activeProfileId])

  function completeProfile() {
    const profile = {
      id: globalThis.crypto?.randomUUID?.() ?? `profile-${Date.now()}`,
      completedAt: new Date().toISOString(),
      answers: { ...draft.answers, skills: [...draft.answers.skills] },
    }
    const nextProfiles = [...completedProfiles, profile]

    try {
      localStorage.setItem(
        COMPLETED_PROFILES_KEY,
        JSON.stringify({ version: 1, profiles: nextProfiles }),
      )
      setCompletedProfiles(nextProfiles)
      setActiveProfileId(profile.id)
      localStorage.removeItem(STORAGE_KEY)
      setStorageNotice('')
    } catch {
      setStorageNotice(
        'Your profile is complete for this session, but this browser could not save it permanently.',
      )
      setActiveProfileId(profile.id)
      setCompletedProfiles(nextProfiles)
    }
    setScreen('complete')
  }

  function startOver() {
    setDraft({
      answers: { ...emptyAnswers, skills: [] },
      step: 0,
      returnToSummary: false,
    })
    setActiveProfileId(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      setStorageNotice(
        'The previous unfinished draft could not be cleared from this browser.',
      )
    }
    setScreen('welcome')
  }

  const activeProfile = completedProfiles.find(
    (profile) => profile.id === activeProfileId,
  )

  return (
    <>
      {storageNotice && (
        <p
          className="fixed inset-x-4 top-4 z-50 mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-sm"
          role="status"
        >
          {storageNotice}
        </p>
      )}
      {screen === 'welcome' && (
        <WelcomePage onStart={() => setScreen('onboarding')} />
      )}
      {screen === 'onboarding' && (
        <Onboarding
          answers={draft.answers}
          step={draft.step}
          returnToSummary={draft.returnToSummary}
          onAnswersChange={(answers) =>
            setDraft((current) => ({ ...current, answers }))
          }
          onStepChange={(step) =>
            setDraft((current) => ({ ...current, step }))
          }
          onReturnToSummaryChange={(returnToSummary) =>
            setDraft((current) => ({ ...current, returnToSummary }))
          }
          onComplete={completeProfile}
          onExit={() => setScreen('welcome')}
        />
      )}
      {screen === 'complete' && (
        <main className="flex min-h-screen items-center justify-center px-6 py-16">
          <section className="w-full max-w-xl rounded-3xl border border-line bg-white p-8 text-center shadow-[0_20px_70px_-45px_rgba(32,32,52,0.28)] sm:p-12">
            <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <span aria-hidden="true" className="text-2xl">✓</span>
            </div>
            <p className="mb-3 text-sm font-semibold tracking-[0.18em] text-brand uppercase">
              Profile complete
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              A thoughtful first step.
            </h1>
            <p className="mx-auto mt-4 max-w-md leading-7 text-muted">
              Your learning preferences are ready. No AI analysis or learning
              plan has been generated yet.
            </p>
            {activeProfile && (
              <dl className="mt-7 space-y-3 rounded-2xl border border-line bg-[#f8f8f6] p-5 text-left">
                {[
                  ['Learning goal', activeProfile.answers.goal],
                  ['Experience', activeProfile.answers.experience],
                  [
                    'Skills',
                    [
                      ...activeProfile.answers.skills.filter(
                        (skill) => skill !== 'Other',
                      ),
                      ...(activeProfile.answers.skills.includes('Other') &&
                      activeProfile.answers.otherSkill
                        ? [activeProfile.answers.otherSkill]
                        : []),
                    ].join(', ') || 'Not provided',
                  ],
                  ['Weekly time', activeProfile.answers.hours],
                  ['Learning preference', activeProfile.answers.preference],
                ].map(([label, value]) => (
                  <div
                    className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4"
                    key={label}
                  >
                    <dt className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {label}
                    </dt>
                    <dd className="text-sm font-medium text-ink">
                      {value || 'Not provided'}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <button
              className="mt-8 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none"
              onClick={startOver}
              type="button"
            >
              Return to welcome
            </button>
          </section>
        </main>
      )}
    </>
  )
}

export default App
