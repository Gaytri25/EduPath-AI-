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
  Sparkles,
} from 'lucide-react'
import MvpShell from './MvpShell.jsx'
import LearningAssistant from './LearningAssistant.jsx'
import { analyzeSkillGaps } from './learning/analyzeSkillGaps.js'
import { generateWeeklyPlan } from './learning/generateWeeklyPlan.js'

function ProfileStat({ icon: Icon, label, value, index, reduceMotion }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="group rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 transition duration-200 hover:border-[#aaa8ff]/25 hover:bg-white/[0.055] motion-reduce:transition-none"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 7 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : index * 0.04 }}
      whileHover={reduceMotion ? undefined : { y: -2 }}
    >
      <div className="mb-3 flex size-9 items-center justify-center rounded-xl bg-[#8885f4]/10 text-[#aaa8ff] transition-colors group-hover:bg-[#8885f4]/20 motion-reduce:transition-none">
        <Icon aria-hidden="true" size={18} />
      </div>
      <p className="text-xs font-medium text-[#9799aa]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value || 'Not provided'}</p>
    </motion.div>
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
        className="relative mb-6 overflow-hidden rounded-[1.75rem] border border-[#aaa8ff]/15 bg-[linear-gradient(115deg,#1b1e2c_0%,#1a1c29_56%,#24213b_100%)] p-6 shadow-[0_24px_70px_-45px_rgba(137,133,244,0.42)] sm:mb-8 sm:p-9"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
        transition={{ duration: reduceMotion ? 0 : 0.3 }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-[#8d8af5]/[0.09] blur-3xl"
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#aaa8ff]/20 bg-[#aaa8ff]/[0.08] px-3 py-1.5 text-xs font-medium text-[#d0ceff]">
              <Sparkles aria-hidden="true" size={14} />
              Your learner dashboard
            </span>
            <h1 className="max-w-2xl text-3xl leading-tight font-semibold tracking-tight text-white sm:text-5xl">
              Make progress,
              {' '}
              <span className="block text-[#aaa8ff]">
                one week at a time.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[#b1b2c1] sm:text-base">
              A practical starting point shaped by your goals, experience, and
              available time.
            </p>
          </div>
          <motion.button
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.035] px-4 py-2.5 text-sm font-medium text-[#c5c6d2] transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff] sm:self-auto motion-reduce:transition-none"
            onClick={onStartOver}
            whileHover={reduceMotion ? undefined : { y: -1 }}
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={15} />
            Start a new profile
          </motion.button>
        </div>
      </motion.section>

      <motion.section
        animate={{ opacity: 1, y: 0 }}
        aria-label="Onboarding profile"
        className="mb-5 rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 shadow-[0_18px_48px_-42px_rgba(0,0,0,0.8)] sm:mb-6 sm:p-7"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
        transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : 0.04 }}
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.15em] text-[#9698aa] uppercase">
              Built around your goal
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {answers.goal || 'Career exploration'}
            </h2>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#69d6bb]/20 bg-[#69d6bb]/[0.07] px-3 py-1.5 text-xs font-medium text-[#a3e6d4]">
            <ShieldCheck aria-hidden="true" size={14} />
            Personalized to you
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ProfileStat
            icon={Target}
            index={0}
            label="Target career"
            reduceMotion={reduceMotion}
            value={answers.goal}
          />
          <ProfileStat
            icon={Layers3}
            index={1}
            label="Experience"
            reduceMotion={reduceMotion}
            value={answers.experience}
          />
          <ProfileStat
            icon={Clock3}
            index={2}
            label="Weekly availability"
            reduceMotion={reduceMotion}
            value={answers.hours}
          />
          <ProfileStat
            icon={BookOpenCheck}
            index={3}
            label="Learning style"
            reduceMotion={reduceMotion}
            value={answers.preference}
          />
        </div>
        <div className="mt-4 rounded-2xl border border-white/[0.06] bg-[#141620] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-[#9698aa] uppercase">
              Your starting skills
            </p>
            <p className="text-[11px] text-[#858799]">
              Familiarity is a starting point, not a mastery score.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {learnerSkills.length ? learnerSkills.map((skill) => (
              <span
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-[#d3d4df]"
                key={skill}
              >
                {skill}
              </span>
            )) : (
              <span className="text-sm text-[#9698aa]">
                No existing skills selected yet.
              </span>
            )}
          </div>
        </div>
      </motion.section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-[#aaa8ff]/15 bg-[linear-gradient(145deg,#1d2030_0%,#191c28_76%)] p-5 shadow-[0_20px_55px_-45px_rgba(137,133,244,0.45)] sm:p-7"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
          transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : 0.08 }}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.15em] text-[#aaa8ff] uppercase">
                <Target aria-hidden="true" size={14} />
                Learning momentum
              </span>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-white">
                Your plan progress
              </h2>
            </div>
            <span className="rounded-2xl border border-[#aaa8ff]/15 bg-[#8d8af5]/10 px-3.5 py-2 text-xl font-semibold tabular-nums text-[#c1bfff]">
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
            <motion.div
              animate={{ width: `${progress}%` }}
              className="h-full rounded-full bg-[linear-gradient(90deg,#8885f4,#71d4bb)]"
              transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeOut' }}
            />
          </div>
          <p className="mt-3 text-sm text-[#a9aabb]">
            {completedCount} of {taskCount} suggested tasks complete
          </p>
          <motion.button
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#8d8af5] px-4 py-3 text-sm font-semibold text-[#171727] transition hover:bg-[#aaa8ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c1bfff] active:scale-[0.98] motion-reduce:transition-none"
            onClick={() => onNavigate('learning-plan')}
            type="button"
            whileHover={reduceMotion ? undefined : { y: -1 }}
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
          >
            Open learning plan
            <ArrowRight aria-hidden="true" size={16} />
          </motion.button>
        </motion.div>

        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 transition duration-200 hover:border-[#69d6bb]/20 sm:p-7 motion-reduce:transition-none"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 14 }}
          transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : 0.12 }}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#69d6bb]/10 text-[#79dec4]">
            <Compass aria-hidden="true" size={19} />
          </div>
          <h2 className="mt-4 text-xl font-semibold tracking-tight text-white">
            Skill gap analysis
          </h2>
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
          <motion.button
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-white/20 hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#aaa8ff]"
            onClick={() => onNavigate('skill-gap')}
            type="button"
            whileHover={reduceMotion ? undefined : { y: -1 }}
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
          >
            Explore skill gaps
            <ArrowRight aria-hidden="true" size={16} />
          </motion.button>
        </motion.div>
      </section>
      <LearningAssistant
        completedTaskIds={completedTaskIds}
        profile={profile}
      />
    </MvpShell>
  )
}

export default Dashboard
