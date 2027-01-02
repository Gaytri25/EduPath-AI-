import { useEffect, useState } from 'react'
import Dashboard from './Dashboard.jsx'
import LearningPlan from './LearningPlan.jsx'
import Onboarding from './Onboarding.jsx'
import SkillGapAnalysis from './SkillGapAnalysis.jsx'
import WelcomePage from './WelcomePage.jsx'

const STORAGE_KEY = 'edupath-onboarding-v1'
const SCREEN_STORAGE_KEY = 'edupath-screen-v1'
const COMPLETED_PROFILES_KEY = 'edupath-completed-profiles-v1'
const TASK_PROGRESS_KEY = 'edupath-task-progress-v1'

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

function readTaskProgress() {
  try {
    const saved = localStorage.getItem(TASK_PROGRESS_KEY)
    if (!saved) return {}

    const parsed = JSON.parse(saved)
    if (
      parsed?.version !== 1 ||
      !parsed.profiles ||
      typeof parsed.profiles !== 'object'
    ) {
      return {}
    }

    return Object.fromEntries(
      Object.entries(parsed.profiles).map(([profileId, taskIds]) => [
        profileId,
        Array.isArray(taskIds)
          ? taskIds.filter((taskId) => typeof taskId === 'string')
          : [],
      ]),
    )
  } catch {
    return {}
  }
}

function readInitialState() {
  const draftState = readDraft()
  const profileState = readCompletedProfiles()
  const taskProgress = readTaskProgress()
  let screen = draftState.hasDraft ? 'onboarding' : 'welcome'
  let activeProfileId = null
  let screenError = ''

  try {
    const saved = localStorage.getItem(SCREEN_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      const allowedScreens = [
        'welcome',
        'onboarding',
        'dashboard',
        'skill-gap',
        'learning-plan',
        'complete',
      ]
      if (parsed?.version === 1 && allowedScreens.includes(parsed.screen)) {
        const requiresProfile = [
          'dashboard',
          'skill-gap',
          'learning-plan',
          'complete',
        ].includes(parsed.screen)
        const profileExists = profileState.profiles.some(
          (profile) => profile.id === parsed.profileId,
        )
        if (
          parsed.screen !== 'onboarding' ||
          draftState.hasDraft
        ) {
          if (!requiresProfile || profileExists) {
            screen =
              parsed.screen === 'complete' ? 'dashboard' : parsed.screen
            activeProfileId = requiresProfile ? parsed.profileId : null
          } else {
            screenError =
              'Your last screen could not be restored, so the welcome page is ready.'
          }
        } else {
          screenError =
            'Your unfinished onboarding draft could not be restored, so the welcome page is ready.'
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
    taskProgress,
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
  const [taskProgress, setTaskProgress] = useState(initial.taskProgress)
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
          ...(activeProfileId &&
          ['dashboard', 'skill-gap', 'learning-plan', 'complete'].includes(
            screen,
          )
            ? { profileId: activeProfileId }
            : {}),
        }),
      )
    } catch {
      setStorageNotice(
        'Your current screen could not be saved in this browser.',
      )
    }
  }, [screen, activeProfileId])

  useEffect(() => {
    if (!activeProfileId) return

    try {
      localStorage.setItem(
        TASK_PROGRESS_KEY,
        JSON.stringify({ version: 1, profiles: taskProgress }),
      )
    } catch {
      setStorageNotice(
        'Your task progress could not be saved in this browser.',
      )
    }
  }, [activeProfileId, taskProgress])

  function completeProfile() {
    const profile = {
      id: globalThis.crypto?.randomUUID?.() ?? `profile-${Date.now()}`,
      completedAt: new Date().toISOString(),
      answers: { ...draft.answers, skills: [...draft.answers.skills] },
      skillRatings: {},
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
    setScreen('dashboard')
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

  function updateSkillRating(skillId, rating) {
    const nextProfiles = completedProfiles.map((profile) =>
      profile.id === activeProfileId
        ? {
            ...profile,
            skillRatings: {
              ...(profile.skillRatings ?? {}),
              [skillId]: rating,
            },
          }
        : profile,
    )

    setCompletedProfiles(nextProfiles)
    try {
      localStorage.setItem(
        COMPLETED_PROFILES_KEY,
        JSON.stringify({ version: 1, profiles: nextProfiles }),
      )
      setStorageNotice('')
    } catch {
      setStorageNotice(
        'Your skill ratings could not be saved in this browser.',
      )
    }
  }

  function toggleTask(taskId) {
    if (!activeProfileId) return

    setTaskProgress((current) => {
      const completed = new Set(current[activeProfileId] ?? [])
      if (completed.has(taskId)) completed.delete(taskId)
      else completed.add(taskId)

      return {
        ...current,
        [activeProfileId]: [...completed],
      }
    })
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
      {activeProfile && screen === 'dashboard' && (
        <Dashboard
          profile={activeProfile}
          completedTaskIds={taskProgress[activeProfile.id] ?? []}
          onNavigate={setScreen}
          onStartOver={startOver}
        />
      )}
      {activeProfile && screen === 'skill-gap' && (
        <SkillGapAnalysis
          profile={activeProfile}
          onNavigate={setScreen}
          onRatingChange={updateSkillRating}
        />
      )}
      {activeProfile && screen === 'learning-plan' && (
        <LearningPlan
          profile={activeProfile}
          completedTaskIds={taskProgress[activeProfile.id] ?? []}
          onNavigate={setScreen}
          onToggleTask={toggleTask}
        />
      )}
    </>
  )
}

export default App
