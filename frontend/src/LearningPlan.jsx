import { useMemo } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check, Circle, Clock3, ExternalLink, Target } from 'lucide-react'
import MvpShell from './MvpShell.jsx'
import { generateWeeklyPlan } from './learning/generateWeeklyPlan.js'

function LearningTask({ task, weekNumber, complete, onToggle }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.article
      className={`rounded-2xl border p-4 transition-colors motion-reduce:transition-none ${
        complete
          ? 'border-[#80ddc1]/20 bg-[#80ddc1]/[0.045]'
          : 'border-white/[0.08] bg-[#1a1d29]'
      }`}
      whileHover={reduceMotion ? undefined : { y: -1 }}
    >
      <div className="flex items-start gap-3">
        <motion.button
          aria-label={`${complete ? 'Mark incomplete' : 'Mark complete'}: ${task.title} (Week ${weekNumber})`}
          aria-pressed={complete}
          className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] ${
            complete
              ? 'border-[#80ddc1]/40 bg-[#80ddc1]/15 text-[#80ddc1]'
              : 'border-white/20 text-[#8e90a1] hover:border-[#aaa8ff]/50 hover:text-white'
          }`}
          onClick={onToggle}
          type="button"
          whileHover={reduceMotion ? undefined : { scale: 1.04 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
        >
          {complete ? (
            <Check aria-hidden="true" size={16} />
          ) : (
            <Circle aria-hidden="true" size={15} />
          )}
        </motion.button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3
              className={`font-semibold ${complete ? 'text-[#c0e9dd]' : 'text-white'}`}
            >
              {task.title}
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-xs text-[#b1b2c0]">
              <Clock3 aria-hidden="true" size={13} />
              {task.estimatedHours} h
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-[#a9aabb]">{task.description}</p>
          <div className="mt-4">
            <p className="mb-2 text-[10px] font-semibold tracking-[0.16em] text-[#858799] uppercase">
              Study resources
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {task.resources.map((resource) => (
                <a
                  className="group/resource rounded-xl border border-white/[0.07] bg-black/[0.12] p-3 transition hover:border-[#aaa8ff]/25 hover:bg-[#aaa8ff]/[0.045] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] motion-reduce:transition-none"
                  href={resource.url}
                  key={`${resource.type}-${resource.url}`}
                  rel="noreferrer"
                  target="_blank"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2 py-1 text-[10px] font-semibold tracking-wide text-[#bfc0ce] uppercase">
                    {resource.type}
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-2 text-sm font-semibold text-[#d3d1ff] group-hover/resource:text-white">
                    {resource.title}
                    <ExternalLink
                      aria-hidden="true"
                      className="shrink-0"
                      size={13}
                    />
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-[#999baa]">
                    {resource.description}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  )
}

function LearningPlan({
  profile,
  completedTaskIds,
  onNavigate,
  onToggleTask,
}) {
  const reduceMotion = useReducedMotion()
  const plan = useMemo(() => generateWeeklyPlan(profile), [profile])
  const totalTasks = plan.weeks.reduce((sum, week) => sum + week.tasks.length, 0)
  const completedCount = plan.weeks.reduce(
    (sum, week) =>
      sum + week.tasks.filter((task) => completedTaskIds.includes(task.id)).length,
    0,
  )
  const progress = totalTasks
    ? Math.round((completedCount / totalTasks) * 100)
    : 0

  return (
    <MvpShell activeView="learning-plan" onNavigate={onNavigate}>
      <section className="mb-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#aaa8ff] uppercase">
          Personalized weekly learning plan
        </p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              A steady path into {plan.career}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a9aabb] sm:text-base">
              Four weeks of locally generated objectives shaped by your gaps,
              {` ${plan.experience.toLowerCase()} `}experience, {plan.preference.toLowerCase()}-first style,
              and weekly time budget.
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-white/10 bg-[#191c28] px-4 py-3">
            <p className="text-xs text-[#9b9cad]">Available each week</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {plan.weeklyHours} planned hours
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label="Learning plan progress"
        className="mb-6 rounded-2xl border border-white/[0.09] bg-[#191c28] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">Your progress</p>
            <p className="mt-1 text-xs text-[#a9aabb]">
              {completedCount} of {totalTasks} tasks complete
            </p>
          </div>
          <span className="text-2xl font-semibold text-[#b8b6ff]">{progress}%</span>
        </div>
        <div
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={progress}
          aria-label="Learning plan progress"
          className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
        >
          <motion.div
            className="h-full rounded-full bg-[#9693ff] transition-[width] duration-300 motion-reduce:transition-none"
            animate={{ width: `${progress}%` }}
            initial={{ width: reduceMotion ? `${progress}%` : '0%' }}
            transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeOut' }}
          />
        </div>
      </section>

      <div className="space-y-5">
        {plan.weeks.map((week) => (
          <motion.section
            aria-labelledby={`week-${week.week}-title`}
            className="rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 sm:p-6"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            key={week.week}
            transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : (week.week - 1) * 0.04 }}
          >
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#8d8af5]/10 text-[#b8b6ff]">
                  <Target aria-hidden="true" size={18} />
                </div>
                <div>
                  <h2
                    className="text-lg font-semibold text-white"
                    id={`week-${week.week}-title`}
                  >
                    Week {week.week}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-[#a9aabb]">
                    {week.objective}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs font-medium text-[#c0c1ce]">
                {week.plannedHours} / {plan.weeklyHours} h
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {week.tasks.map((task) => (
                <LearningTask
                  complete={completedTaskIds.includes(task.id)}
                  key={task.id}
                  onToggle={() => onToggleTask(task.id)}
                  task={task}
                  weekNumber={week.week}
                />
              ))}
            </div>
          </motion.section>
        ))}
      </div>

      <aside className="mt-6 rounded-2xl border border-[#e7c779]/20 bg-[#e7c779]/[0.06] p-4 text-sm leading-6 text-[#e4d7b0]">
        This is a rule-based demo plan, not an AI-generated curriculum. Weekly
        task estimates are capped by the availability you selected.
        <button
          className="ml-2 inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4"
          onClick={() => onNavigate('skill-gap')}
          type="button"
        >
          Review your skill gaps
        </button>
      </aside>
    </MvpShell>
  )
}

export default LearningPlan
