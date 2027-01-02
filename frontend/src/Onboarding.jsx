import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  RotateCcw,
} from 'lucide-react'

const steps = [
  { title: 'Your direction', description: 'What would you like to explore?' },
  { title: 'Your experience', description: 'Where are you starting from?' },
  { title: 'Your skills', description: 'What do you already know?' },
  { title: 'Your schedule', description: 'How much time can you set aside?' },
  { title: 'Your style', description: 'How do you enjoy learning?' },
]

const goals = [
  'AI/ML Engineer',
  'Web Developer',
  'Data Scientist',
  'UI/UX Designer',
  'Cybersecurity',
  'Other',
  'Not sure yet',
]
const experiences = ['Beginner', 'Intermediate', 'Advanced']
const skillOptions = [
  'Programming basics',
  'Python',
  'JavaScript',
  'HTML & CSS',
  'Data analysis',
  'Design tools',
  'Git & GitHub',
  'Math & statistics',
  'Other',
]
const availability = ['2–4 hours', '5–7 hours', '8–12 hours', '12+ hours']
const preferences = [
  'Projects',
  'Videos',
  'Reading',
  'Interactive practice',
  'Combination',
]

const optionClass =
  'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm font-medium text-ink transition hover:border-brand/40 hover:bg-brand/[0.02] has-[:checked]:border-brand has-[:checked]:bg-brand/[0.06] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand motion-reduce:transition-none'

function ChoiceList({ label, name, options, value, onChange, error }) {
  const errorId = `${name}-error`
  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      aria-invalid={Boolean(error)}
      className="min-w-0"
    >
      <legend className="sr-only">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label className={optionClass} key={option}>
            <input
              checked={value === option}
              className="size-4 accent-[var(--color-brand)]"
              name={name}
              onChange={() => onChange(option)}
              type="radio"
              value={option}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      {error && (
        <p className="mt-2 text-sm text-red-700" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  )
}

function MultiChoiceList({ options, values, onChange }) {
  function toggle(option) {
    onChange(
      values.includes(option)
        ? values.filter((value) => value !== option)
        : [...values, option],
    )
  }

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Existing skills</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label className={optionClass} key={option}>
            <input
              checked={values.includes(option)}
              className="size-4 accent-[var(--color-brand)]"
              onChange={() => toggle(option)}
              type="checkbox"
              value={option}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Summary({ answers, onEdit }) {
  const rows = [
    { title: 'Learning goal', value: answers.goal, step: 0 },
    { title: 'Experience', value: answers.experience, step: 1 },
    {
      title: 'Existing skills',
      value: [
        ...answers.skills.filter((skill) => skill !== 'Other'),
        ...(answers.skills.includes('Other') && answers.otherSkill
          ? [answers.otherSkill]
          : []),
      ].join(', '),
      step: 2,
    },
    { title: 'Weekly time', value: answers.hours, step: 3 },
    { title: 'Learning preference', value: answers.preference, step: 4 },
  ]

  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-white">
      {rows.map((row) => (
        <div
          className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          key={row.title}
        >
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">
              {row.title}
            </p>
            <p className="mt-1 text-sm font-medium text-ink">
              {row.value || 'Not provided'}
            </p>
          </div>
          <button
            className="self-start rounded-lg px-3 py-2 text-sm font-semibold text-brand hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:self-auto"
            onClick={() => onEdit(row.step)}
            type="button"
          >
            Edit
          </button>
        </div>
      ))}
    </div>
  )
}

function Onboarding({
  answers,
  step,
  returnToSummary,
  onAnswersChange,
  onStepChange,
  onReturnToSummaryChange,
  onComplete,
  onExit,
}) {
  const [errors, setErrors] = useState({})
  const reduceMotion = useReducedMotion()
  const isSummary = step === steps.length
  const current = steps[step] ?? { title: 'Review your profile', description: 'Check your answers before completing your profile.' }
  const progress = isSummary ? 100 : ((step + 1) / steps.length) * 100

  function update(field, value) {
    onAnswersChange({ ...answers, [field]: value })
    setErrors((currentErrors) => ({ ...currentErrors, [field]: '' }))
  }

  function validate() {
    const nextErrors = {}
    if (step === 0 && !answers.goal) nextErrors.goal = 'Choose a learning goal to continue.'
    if (step === 1 && !answers.experience) {
      nextErrors.experience = 'Choose your current experience level.'
    }
    if (step === 2 && answers.skills.length === 0) {
      nextErrors.skills = 'Select at least one skill, or choose Other.'
    }
    if (
      step === 2 &&
      answers.skills.includes('Other') &&
      !answers.otherSkill.trim()
    ) {
      nextErrors.otherSkill = 'Add a short description of your skill.'
    }
    if (step === 3 && !answers.hours) {
      nextErrors.hours = 'Choose how much time you can learn each week.'
    }
    if (step === 4 && !answers.preference) {
      nextErrors.preference = 'Choose a learning preference to continue.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function next(event) {
    event.preventDefault()
    if (!validate()) return
    if (returnToSummary) {
      onReturnToSummaryChange(false)
      onStepChange(steps.length)
      return
    }
    onStepChange(Math.min(step + 1, steps.length))
  }

  function back() {
    setErrors({})
    if (step === 0) {
      onExit()
      return
    }
    onStepChange(step - 1)
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <GraduationCap aria-hidden="true" size={22} />
            </div>
            <span className="text-sm font-semibold tracking-wide text-ink">
              EduPath AI
            </span>
          </div>
          <button
            className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            onClick={onExit}
            type="button"
          >
            Exit
          </button>
        </header>

        <section className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_20px_70px_-45px_rgba(32,32,52,0.28)]">
          <div className="px-6 pt-6 sm:px-10 sm:pt-9">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold tracking-wide text-muted">
              <span>{isSummary ? 'Profile review' : `STEP ${step + 1} OF ${steps.length}`}</span>
              <span>{Math.round(progress)}% complete</span>
            </div>
            <div
              aria-label="Onboarding progress"
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={progress}
              className="h-1.5 overflow-hidden rounded-full bg-[#eeeeF4]"
              role="progressbar"
            >
              <motion.div
                animate={{ width: `${progress}%` }}
                className="h-full rounded-full bg-brand"
                transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
              />
            </div>
          </div>

          <div className="px-6 py-8 sm:px-10 sm:py-10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduceMotion ? 0 : -12 }}
                initial={{ opacity: 0, x: reduceMotion ? 0 : 12 }}
                key={step}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
              >
                <p className="mb-2 text-sm font-semibold text-brand">
                  {current.title}
                </p>
                <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                  {current.description}
                </h1>

                {isSummary ? (
                  <div className="mt-7">
                    <Summary
                      answers={answers}
                      onEdit={(editStep) => {
                        onReturnToSummaryChange(true)
                        onStepChange(editStep)
                      }}
                    />
                    <p className="mt-4 text-sm leading-6 text-muted">
                      This profile captures your preferences only. It does not
                      generate an AI analysis or learning plan.
                    </p>
                  </div>
                ) : (
                  <form className="mt-7" onSubmit={next} noValidate>
                    {step === 0 && (
                      <ChoiceList
                        error={errors.goal}
                        label="Learning goal"
                        name="goal"
                        onChange={(value) => update('goal', value)}
                        options={goals}
                        value={answers.goal}
                      />
                    )}
                    {step === 1 && (
                      <ChoiceList
                        error={errors.experience}
                        label="Current experience"
                        name="experience"
                        onChange={(value) => update('experience', value)}
                        options={experiences}
                        value={answers.experience}
                      />
                    )}
                    {step === 2 && (
                      <>
                        <MultiChoiceList
                          onChange={(value) => update('skills', value)}
                          options={skillOptions}
                          values={answers.skills}
                        />
                        {errors.skills && (
                          <p className="mt-2 text-sm text-red-700" role="alert">
                            {errors.skills}
                          </p>
                        )}
                        {answers.skills.includes('Other') && (
                          <div className="mt-5">
                            <label
                              className="mb-2 block text-sm font-medium text-ink"
                              htmlFor="other-skill"
                            >
                              What else have you learned?
                            </label>
                            <input
                              aria-describedby={errors.otherSkill ? 'other-skill-error' : undefined}
                              aria-invalid={Boolean(errors.otherSkill)}
                              className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15"
                              id="other-skill"
                              onChange={(event) => update('otherSkill', event.target.value)}
                              placeholder="For example, SQL or Figma"
                              value={answers.otherSkill}
                            />
                            {errors.otherSkill && (
                              <p className="mt-2 text-sm text-red-700" id="other-skill-error">
                                {errors.otherSkill}
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}
                    {step === 3 && (
                      <ChoiceList
                        error={errors.hours}
                        label="Weekly learning availability"
                        name="hours"
                        onChange={(value) => update('hours', value)}
                        options={availability}
                        value={answers.hours}
                      />
                    )}
                    {step === 4 && (
                      <ChoiceList
                        error={errors.preference}
                        label="Learning preference"
                        name="preference"
                        onChange={(value) => update('preference', value)}
                        options={preferences}
                        value={answers.preference}
                      />
                    )}
                    <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
                      <button
                        className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-muted transition hover:bg-[#f8f8fb] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        onClick={back}
                        type="button"
                      >
                        <ArrowLeft aria-hidden="true" size={16} />
                        {step === 0 ? 'Welcome' : 'Back'}
                      </button>
                      <button
                        className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none"
                        type="submit"
                      >
                        {step === steps.length - 1 ? 'Review profile' : 'Next'}
                        <ArrowRight aria-hidden="true" size={16} />
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>

            {isSummary && (
              <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
                <button
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-muted transition hover:bg-[#f8f8fb] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  onClick={back}
                  type="button"
                >
                  <ArrowLeft aria-hidden="true" size={16} />
                  Back
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none"
                  onClick={onComplete}
                  type="button"
                >
                  <Check aria-hidden="true" size={17} />
                  Complete profile
                </button>
              </div>
            )}
          </div>
        </section>
        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-muted">
          <RotateCcw aria-hidden="true" size={13} />
          Your progress is saved in this browser.
        </p>
      </div>
    </main>
  )
}

export default Onboarding
