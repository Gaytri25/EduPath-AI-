import { useMemo } from 'react'
import { AlertCircle, ArrowDown, CheckCircle2, CircleDashed } from 'lucide-react'
import MvpShell from './MvpShell.jsx'
import { analyzeSkillGaps, skillStatuses } from './learning/analyzeSkillGaps.js'

const groups = [
  {
    key: 'strong',
    icon: CheckCircle2,
    title: 'Strong',
    subtitle: 'Already familiar',
    color: 'text-[#80ddc1]',
    border: 'border-[#80ddc1]/20',
    background: 'bg-[#80ddc1]/[0.07]',
  },
  {
    key: 'partial',
    icon: CircleDashed,
    title: 'Needs improvement',
    subtitle: 'Partially covered',
    color: 'text-[#e7c779]',
    border: 'border-[#e7c779]/20',
    background: 'bg-[#e7c779]/[0.07]',
  },
  {
    key: 'missing',
    icon: AlertCircle,
    title: 'Missing',
    subtitle: 'Not yet learned',
    color: 'text-[#f0929c]',
    border: 'border-[#f0929c]/20',
    background: 'bg-[#f0929c]/[0.07]',
  },
]

function SkillCard({ skill, onRatingChange }) {
  const group = groups.find((item) => item.key === skill.status)

  return (
    <article
      className={`rounded-2xl border ${group.border} ${group.background} p-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className={`flex items-center gap-2 text-sm font-semibold ${group.color}`}>
            <group.icon aria-hidden="true" size={16} />
            {skill.statusLabel}
            <span className="font-normal opacity-80">· {skill.statusDetail}</span>
          </div>
          <h3 className="mt-2 font-semibold text-white">{skill.name}</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-black/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#c3c4d1] uppercase">
          {skill.priority} priority
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#b7b8c5]">{skill.why}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label
          className="text-xs font-medium text-[#a8a9b8]"
          htmlFor={`rating-${skill.id}`}
        >
          Adjust your self-assessed level
        </label>
        <select
          aria-label={`Set your level for ${skill.name}`}
          className="min-h-10 rounded-xl border border-white/10 bg-[#171923] px-3 text-sm text-white outline-none focus:border-[#aaa8ff] focus:ring-2 focus:ring-[#aaa8ff]/20"
          id={`rating-${skill.id}`}
          onChange={(event) => onRatingChange(skill.id, event.target.value)}
          value={skill.status}
        >
          {Object.values(skillStatuses).map((status) => (
            <option key={status.id} value={status.id}>
              {status.label} — {status.detail}
            </option>
          ))}
        </select>
      </div>
      <a
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#b8b6ff] underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff]"
        href={skill.resource.url}
        rel="noreferrer"
        target="_blank"
      >
        Explore: {skill.resource.title}
        <ArrowDown aria-hidden="true" className="rotate-[-45deg]" size={14} />
      </a>
    </article>
  )
}

function SkillGapAnalysis({ profile, onNavigate, onRatingChange }) {
  const analysis = useMemo(() => analyzeSkillGaps(profile), [profile])

  return (
    <MvpShell activeView="skill-gap" onNavigate={onNavigate}>
      <section className="mb-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#aaa8ff] uppercase">
          Skill gap analysis · rule-based demo
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          {analysis.supported
            ? `Skills for ${analysis.career}`
            : 'Career exploration'}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#a9aabb] sm:text-base">
          This comparison uses a curated career checklist and your onboarding
          answers. It is not AI-generated career advice.
        </p>
      </section>

      <aside className="mb-6 rounded-2xl border border-[#e7c779]/20 bg-[#e7c779]/[0.06] p-4 text-sm leading-6 text-[#e4d7b0]">
        Skills selected during onboarding start as <strong>Needs improvement</strong>,
        not Strong. Mark a skill Strong only if you can use it independently.
      </aside>

      {!analysis.supported ? (
        <section className="rounded-3xl border border-white/[0.09] bg-[#191c28] p-6 sm:p-8">
          <h2 className="text-lg font-semibold">No curated track for this goal yet</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a9aabb]">
            This demo has detailed mappings for AI/ML Engineer, Web Developer,
            Data Scientist, UI/UX Designer, and Cybersecurity. Your selected
            goal is preserved, but this page will not invent required skills
            for other goals.
          </p>
          <button
            className="mt-5 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff]"
            onClick={() => onNavigate('dashboard')}
            type="button"
          >
            Back to dashboard
          </button>
        </section>
      ) : (
        <div className="space-y-7">
          <div className="grid gap-3 sm:grid-cols-3">
            {groups.map((group) => {
              const Icon = group.icon
              return (
                <div
                  className={`rounded-2xl border ${group.border} ${group.background} p-4`}
                  key={group.key}
                >
                  <div className={`flex items-center gap-2 text-sm font-semibold ${group.color}`}>
                    <Icon aria-hidden="true" size={16} />
                    {group.title}
                  </div>
                  <p className="mt-1 text-xs text-[#a9aabb]">{group.subtitle}</p>
                  <p className="mt-3 text-2xl font-semibold text-white">
                    {analysis[group.key].length}
                  </p>
                </div>
              )
            })}
          </div>

          {groups.map((group) => {
            const skills = analysis[group.key]
            return (
              <section key={group.key}>
                <div className="mb-3 flex items-end justify-between gap-3">
                  <div>
                    <h2 className={`text-lg font-semibold ${group.color}`}>
                      {group.title}
                    </h2>
                    <p className="text-sm text-[#989aab]">{group.subtitle}</p>
                  </div>
                  <span className="text-sm text-[#989aab]">{skills.length} skills</span>
                </div>
                {skills.length ? (
                  <div className="grid gap-3 lg:grid-cols-2">
                    {skills.map((skill) => (
                      <SkillCard
                        key={skill.id}
                        onRatingChange={onRatingChange}
                        skill={skill}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 text-sm text-[#989aab]">
                    No skills are currently marked {group.title.toLowerCase()}.
                  </p>
                )}
              </section>
            )
          })}
        </div>
      )}
    </MvpShell>
  )
}

export default SkillGapAnalysis
