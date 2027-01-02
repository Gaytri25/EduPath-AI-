import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  LoaderCircle,
  Sparkles,
} from 'lucide-react'
import { requestLearningAssistant } from './learning/learningAssistantApi.js'

const priorityClasses = {
  high: 'border-[#f0929c]/20 bg-[#f0929c]/[0.07] text-[#f4a8af]',
  medium: 'border-[#e7c779]/20 bg-[#e7c779]/[0.07] text-[#e7c779]',
  low: 'border-white/10 bg-white/[0.04] text-[#b8b9c8]',
}

function ResourceLink({ resource }) {
  const resourceTypeLabels = {
    youtube_search: 'YouTube search',
    official_documentation: 'Official documentation',
    practice_platform: 'Practice platform',
  }

  return (
    <a
      className="group rounded-xl border border-white/[0.08] bg-[#141620] p-3 transition hover:border-[#aaa8ff]/25 hover:bg-[#aaa8ff]/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] motion-reduce:transition-none"
      href={resource.url}
      rel="noreferrer"
      target="_blank"
    >
      <span className="inline-flex rounded-full bg-white/[0.06] px-2 py-1 text-[10px] font-semibold tracking-wide text-[#bfc0ce] uppercase">
        {resourceTypeLabels[resource.resource_type] ?? 'Study resource'}
      </span>
      <span className="mt-2 flex items-center justify-between gap-2 text-sm font-semibold text-[#d3d1ff] group-hover:text-white">
        {resource.title}
        <ArrowUpRight aria-hidden="true" className="shrink-0" size={14} />
      </span>
      <span className="mt-1 block text-xs leading-5 text-[#999baa]">
        {resource.description}
      </span>
    </a>
  )
}

function LearningAssistant({
  profile,
  completedTaskIds,
}) {
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const reduceMotion = useReducedMotion()

  async function generateGuidance() {
    setStatus('loading')
    setError('')
    try {
      const response = await requestLearningAssistant({
        profile,
        completedTaskIds,
      })
      setResult(response)
      setStatus('success')
    } catch (requestError) {
      setResult(null)
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The learning assistant request failed. Please retry.',
      )
      setStatus('error')
    }
  }

  return (
    <section
      aria-labelledby="learning-assistant-title"
      className="mt-5 overflow-hidden rounded-3xl border border-[#aaa8ff]/15 bg-[linear-gradient(145deg,#1d2030_0%,#191c28_76%)] shadow-[0_24px_70px_-52px_rgba(137,133,244,0.5)] sm:mt-6"
    >
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7">
        <div className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#8d8af5]/15 text-[#c1bfff]">
            <Bot aria-hidden="true" size={22} />
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.15em] text-[#aaa8ff] uppercase">
              <Sparkles aria-hidden="true" size={13} />
              AI learning assistant
            </p>
            <h2
              className="mt-1 text-xl font-semibold tracking-tight text-white"
              id="learning-assistant-title"
            >
              Guidance shaped around your profile
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a9aabb]">
              Ask for an AI-generated analysis and weekly recommendations using
              your goals, skill ratings, availability, and completed tasks.
            </p>
          </div>
        </div>
        {status !== 'loading' && status !== 'error' && (
          <button
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#8d8af5] px-4 py-3 text-sm font-semibold text-[#171727] transition hover:bg-[#aaa8ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c1bfff] active:scale-[0.98] motion-reduce:transition-none sm:self-auto"
            onClick={generateGuidance}
            type="button"
          >
            {status === 'success' ? 'Refresh guidance' : status === 'error' ? 'Try again' : 'Generate guidance'}
            <ArrowUpRight aria-hidden="true" size={16} />
          </button>
        )}
      </div>

      {status === 'loading' && (
        <div
          aria-live="polite"
          aria-busy="true"
          className="border-t border-white/[0.08] px-5 py-5 text-sm text-[#c4c2ff] sm:px-7"
          role="status"
        >
          <span className="inline-flex items-center gap-2">
            <LoaderCircle
              aria-hidden="true"
              className={reduceMotion ? '' : 'animate-spin'}
              size={17}
            />
            Building recommendations from your learner profile…
          </span>
        </div>
      )}

      {status === 'error' && (
        <div
          className="flex flex-col gap-4 border-t border-[#f0929c]/15 bg-[#f0929c]/[0.04] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7"
          role="alert"
        >
          <p className="inline-flex items-start gap-2 text-sm leading-6 text-[#f2b4ba]">
            <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={17} />
            {error}
          </p>
          <button
            className="self-start rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] sm:self-auto"
            onClick={generateGuidance}
            type="button"
          >
            Retry
          </button>
        </div>
      )}

      {status === 'success' && result && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 border-t border-white/[0.08] px-5 py-6 sm:px-7"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.25 }}
        >
          <div className="rounded-2xl border border-[#69d6bb]/15 bg-[#69d6bb]/[0.045] p-4">
            <p className="mb-1 inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#91e0ca] uppercase">
              <CheckCircle2 aria-hidden="true" size={14} />
              Personalized analysis
            </p>
            <p className="text-sm leading-6 text-[#d1d2dd]">
              {result.analysis_summary}
            </p>
          </div>

          <section aria-labelledby="assistant-gaps-title">
            <h3
              className="mb-3 text-base font-semibold text-white"
              id="assistant-gaps-title"
            >
              Skill gaps and next actions
            </h3>
            <div className="grid gap-3 lg:grid-cols-2">
              {result.skill_gaps.map((gap) => (
                <article
                  className="rounded-2xl border border-white/[0.08] bg-[#151722] p-4"
                  key={`${gap.skill}-${gap.status}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-white">{gap.skill}</h4>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase ${
                        priorityClasses[gap.priority] ?? priorityClasses.low
                      }`}
                    >
                      {gap.priority} priority · {gap.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[#b3b4c1]">
                    {gap.why_it_matters}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#d1d2dd]">
                    <strong className="text-[#aaa8ff]">Next action:</strong>{' '}
                    {gap.recommended_action}
                  </p>
                  <div className="mt-3 grid gap-2">
                    {gap.resources.map((resource) => (
                      <ResourceLink
                        key={`${resource.resource_type}-${resource.url}`}
                        resource={resource}
                      />
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="assistant-skills-title">
            <h3
              className="mb-3 text-base font-semibold text-white"
              id="assistant-skills-title"
            >
              Recommended next skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.recommended_next_skills.map((skill) => (
                <span
                  className="rounded-full border border-[#aaa8ff]/20 bg-[#aaa8ff]/[0.08] px-3 py-1.5 text-sm text-[#d1d0ff]"
                  key={skill}
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>

          <section aria-labelledby="assistant-plan-title">
            <h3
              className="mb-3 text-base font-semibold text-white"
              id="assistant-plan-title"
            >
              Suggested weekly schedule
            </h3>
            <div className="space-y-3">
              {result.weekly_schedule.map((week) => (
                <article
                  className="rounded-2xl border border-white/[0.08] bg-[#151722] p-4"
                  key={week.week}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-white">
                        Week {week.week}
                      </h4>
                      <p className="mt-1 text-sm leading-6 text-[#a9aabb]">
                        {week.objective}
                      </p>
                    </div>
                    <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-[#c4c5d0]">
                      {week.planned_hours} planned hours
                    </span>
                  </div>
                  <ul className="mt-3 space-y-3">
                    {week.tasks.map((task, index) => (
                      <li
                        className="border-t border-white/[0.06] pt-3"
                        key={`${task.skill}-${index}`}
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <p className="text-sm font-semibold text-[#e0e0e9]">
                            {task.title}
                          </p>
                          <span className="text-xs text-[#a9aabb]">
                            {task.estimated_hours} hours
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-6 text-[#a9aabb]">
                          {task.objective}
                        </p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {task.resources.map((resource) => (
                            <ResourceLink
                              key={`${resource.resource_type}-${resource.url}`}
                              resource={resource}
                            />
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="assistant-guidance-title">
            <h3
              className="mb-3 text-base font-semibold text-white"
              id="assistant-guidance-title"
            >
              Keep your momentum
            </h3>
            <ul className="list-inside list-disc space-y-2 text-sm leading-6 text-[#c5c6d1] marker:text-[#aaa8ff]">
              {result.guidance.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
          <p className="text-xs leading-5 text-[#858799]">
            AI-generated suggestions are educational guidance, not a guarantee
            of career outcomes. Review links and adapt the schedule to your needs.
          </p>
        </motion.div>
      )}
    </section>
  )
}

export default LearningAssistant
