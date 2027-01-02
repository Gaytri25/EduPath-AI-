import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight,
  BookOpenCheck,
  Clock3,
  Compass,
  Layers3,
  RotateCcw,
  ShieldCheck,
  Target,
} from 'lucide-react'
import MvpShell from './MvpShell.jsx'
import { analyzeSkillGaps } from './learning/analyzeSkillGaps.js'
import { generateWeeklyPlan } from './learning/generateWeeklyPlan.js'

function ProfileStat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
      <div className="mb-3 flex size-9 items-center justify-center rounded-xl bg-[#8885f4]/10 text-[#aaa8ff]">
        <Icon aria-hidden="true" size={18} />
      </div>
      <p className="text-xs font-medium text-[#9799aa]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value || 'Not provided'}</p>
    </div>
  )
}

function Dashboard({
  profile,
  completedTaskIds,
  onNavigate,
  onStartOver,
}) {
  const reduceMotion = useReducedMotion()
  const answers = profile.answers
  const analysis = analyzeSkillGaps(profile)
  const plan = generateWeeklyPlan(profile)
  const taskCount = plan.weeks.reduce((sum, week) => sum + week.tasks.length, 0)
  const completedCount = plan.weeks.reduce(
    (sum, week) =>
      sum + week.tasks.filter((task) => completedTaskIds.includes(task.id)).length,
    0,
  )
  const progress = taskCount
    ? Math.round((completedCount / taskCount) * 100)
    : 0
  const learnerSkills = [
    ...(answers.skills ?? []).filter((skill) => skill !== 'Other'),
    ...(answers.skills?.includes('Other') && answers.otherSkill
      ? [answers.otherSkill]
      : []),
  ]

  return (
    <MvpShell activeView="dashboard" onNavigate={onNavigate}>
      <motion.section
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
        transition={{ duration: reduceMotion ? 0 : 0.3 }}
      >
        <div>
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-[#aaa8ff] uppercase">
            Your learner dashboard
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Make progress, one week at a time.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a9aabb] sm:text-base">
            A practical starting point shaped by your goals, experience, and
            available time.
          </p>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-[#b8b9c8] transition hover:border-white/20 hover:bg-white/[0.05] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] sm:self-auto motion-reduce:transition-none"
          onClick={onStartOver}
          type="button"
        >
          <RotateCcw aria-hidden="true" size={15} />
          Start a new profile
        </button>
      </motion.section>

      <section
        aria-label="Onboarding profile"
        className="mb-6 rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 sm:p-7"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.15em] text-[#9698aa] uppercase">
              Your profile
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              {answers.goal || 'Career exploration'}
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#8d8af5]/20 bg-[#8d8af5]/10 px-3 py-1.5 text-xs font-medium text-[#c1bfff]">
            <ShieldCheck aria-hidden="true" size={14} />
            Profile-based suggestions
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ProfileStat
            icon={Target}
            label="Target career"
            value={answers.goal}
          />
          <ProfileStat
            icon={Layers3}
            label="Experience"
            value={answers.experience}
          />
          <ProfileStat
            icon={Clock3}
            label="Weekly availability"
            value={answers.hours}
          />
          <ProfileStat
            icon={BookOpenCheck}
            label="Learning style"
            value={answers.preference}
          />
        </div>
        <div className="mt-4 rounded-2xl border border-white/[0.06] bg-[#141620] p-4">
          <p className="mb-2 text-xs font-semibold tracking-wide text-[#9698aa] uppercase">
            Skills you selected
          </p>
          <div className="flex flex-wrap gap-2">
            {learnerSkills.length ? (
              learnerSkills.map((skill) => (
                <span
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-[#d3d4df]"
                  key={skill}
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="text-sm text-[#9698aa]">
                No existing skills selected yet.
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-[#9698aa] uppercase">
                Learning momentum
              </p>
              <h2 className="mt-2 text-xl font-semibold">Your plan progress</h2>
            </div>
            <span className="rounded-xl bg-[#8d8af5]/10 px-3 py-2 text-lg font-semibold text-[#c1bfff]">
              {progress}%
            </span>
          </div>
          <div
            aria-label="Learning plan progress"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progress}
            className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-[#9693ff] transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-[#a9aabb]">
            {completedCount} of {taskCount} suggested tasks complete
          </p>
          <button
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#8d8af5] px-4 py-3 text-sm font-semibold text-[#171727] transition hover:bg-[#aaa8ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c1bfff] active:scale-[0.98] motion-reduce:transition-none"
            onClick={() => onNavigate('learning-plan')}
            type="button"
          >
            Open learning plan
            <ArrowRight aria-hidden="true" size={16} />
          </button>
        </div>

        <div className="rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 sm:p-7">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#69d6bb]/10 text-[#79dec4]">
            <Compass aria-hidden="true" size={19} />
          </div>
          <h2 className="mt-4 text-xl font-semibold">Skill gap analysis</h2>
          {analysis.supported ? (
            <p className="mt-2 text-sm leading-6 text-[#a9aabb]">
              {analysis.missing.length} not-yet-learned and{' '}
              {analysis.partial.length} partially covered skills across this
              career track.
            </p>
          ) : (
            <p className="mt-2 text-sm leading-6 text-[#a9aabb]">
              This career goal does not have a curated skill map yet. Review
              career exploration suggestions.
            </p>
          )}
          <button
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-white/20 hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#aaa8ff]"
            onClick={() => onNavigate('skill-gap')}
            type="button"
          >
            Explore skill gaps
            <ArrowRight aria-hidden="true" size={16} />
          </button>
        </div>
      </section>
    </MvpShell>
  )
}

export default Dashboard
