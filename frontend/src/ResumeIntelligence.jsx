import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  AlertCircle,
  ArrowRight,
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Lightbulb,
  LoaderCircle,
  Upload,
} from 'lucide-react'
import MvpShell from './MvpShell.jsx'
import { analyzeSkillGaps } from './learning/analyzeSkillGaps.js'

const priorityStyle = {
  high: 'border-[#f0929c]/20 bg-[#f0929c]/[0.07] text-[#f2aab2]',
  medium: 'border-[#e7c779]/20 bg-[#e7c779]/[0.07] text-[#e7c779]',
  low: 'border-white/10 bg-white/[0.04] text-[#b8b9c8]',
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function stringsOrEmpty(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === 'string' && item.trim())
    : []
}

function getResumeResponseError(body) {
  if (!isRecord(body)) {
    return 'The resume review service did not return a JSON report. Please retry.'
  }
  if (!isRecord(body.assessment)) {
    return 'The resume review is missing required field: assessment. Please retry.'
  }
  if (!Number.isFinite(body.assessment.quality_score)) {
    return 'The resume review is missing required numeric field: assessment.quality_score. Please retry.'
  }
  if (body.assessment.quality_score < 0 || body.assessment.quality_score > 100) {
    return 'The resume review returned an invalid assessment.quality_score. Please retry.'
  }
  return ''
}

function normalizeResumeResponse(body) {
  if (getResumeResponseError(body)) return null

  let incomplete =
    body.incomplete === true ||
    (body.analysis_source !== 'groq' && body.analysis_source !== 'local_fallback')
  if (
    typeof body.assessment.score_explanation !== 'string' ||
    !body.assessment.score_explanation.trim() ||
    typeof body.assessment.readability_assessment !== 'string' ||
    !body.assessment.readability_assessment.trim()
  ) {
    incomplete = true
  }
  const normalizeStrings = (value) => {
    if (!Array.isArray(value)) {
      incomplete = true
      return []
    }
    const normalized = stringsOrEmpty(value)
    if (normalized.length !== value.length) incomplete = true
    return normalized
  }
  const normalizeItems = (value, requiredKeys, transform) => {
    if (!Array.isArray(value)) {
      incomplete = true
      return []
    }
    const normalized = value
      .filter((item) => isRecord(item) && requiredKeys.every((key) => typeof item[key] === 'string'))
      .map(transform)
    if (normalized.length !== value.length) incomplete = true
    return normalized
  }
  const assessment = body.assessment
  const normalizedAssessment = {
    ...assessment,
    score_explanation:
      typeof assessment.score_explanation === 'string' && assessment.score_explanation.trim()
        ? assessment.score_explanation
        : 'The analysis did not provide score details; treat this as an indicative content signal only.',
    readability_assessment:
      typeof assessment.readability_assessment === 'string' && assessment.readability_assessment.trim()
        ? assessment.readability_assessment
        : 'Readability details were not returned. Extracted text cannot show visual layout.',
    limitations: normalizeStrings(assessment.limitations),
    strengths: normalizeItems(assessment.strengths, ['title', 'detail'], (item) => ({
      ...item,
      priority: priorityStyle[item.priority] ? item.priority : 'low',
    })),
    improvements: normalizeItems(assessment.improvements, ['title', 'detail'], (item) => ({
      ...item,
      priority: priorityStyle[item.priority] ? item.priority : 'low',
    })),
    bullet_rewrites: normalizeItems(
      assessment.bullet_rewrites,
      ['original', 'suggested', 'note'],
      (item) => item,
    ),
    learning_recommendations: normalizeItems(
      assessment.learning_recommendations,
      ['skill', 'why_it_matters', 'suggested_action'],
      (item) => ({
        ...item,
        priority: priorityStyle[item.priority] ? item.priority : 'low',
      }),
    ),
    next_steps: normalizeStrings(assessment.next_steps),
  }
  const opportunities = normalizeItems(
    body.opportunities,
    ['title', 'relevance', 'eligibility_and_preparation', 'verification_note', 'url'],
    (item) => item,
  )

  return {
    ...body,
    analysis_source: ['groq', 'local_fallback'].includes(body.analysis_source)
      ? body.analysis_source
      : 'unknown',
    skills: normalizeStrings(body.skills),
    education: normalizeStrings(body.education),
    experience: normalizeStrings(body.experience),
    projects: normalizeStrings(body.projects),
    certifications: normalizeStrings(body.certifications),
    links: normalizeStrings(body.links),
    opportunities,
    assessment: normalizedAssessment,
    incomplete,
  }
}

function InsightList({ title, items, emptyText }) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#191c28] p-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {items?.length ? (
        <ul className="mt-3 space-y-3">
          {items.map((item, index) => (
            <li className="flex items-start gap-2 text-sm leading-6 text-[#b6b7c5]" key={`${item}-${index}`}>
              <CheckCircle2 aria-hidden="true" className="mt-1 shrink-0 text-[#80ddc1]" size={14} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-[#9194a5]">{emptyText}</p>}
    </section>
  )
}

function ResumeIntelligence({
  onNavigate,
  onResumeSaved,
  onResumeCleared,
  profile,
  resumeIntelligence,
}) {
  const reduceMotion = useReducedMotion()
  const fileInputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const storedReportMatchesProfile =
    !resumeIntelligence?.profileId || resumeIntelligence.profileId === profile.id
  const result = storedReportMatchesProfile
    ? normalizeResumeResponse(resumeIntelligence)
    : null

  async function uploadResume(event) {
    event.preventDefault()
    if (!file) {
      setError('Choose a PDF or TXT resume first.')
      setStatus('error')
      return
    }

    setStatus('loading')
    setError('')
    const form = new FormData()
    const gapAnalysis = analyzeSkillGaps(profile)
    form.append('resume', file)
    form.append('student_context', JSON.stringify({
      career_goal: profile.answers.goal || 'Career exploration',
      experience_level: profile.answers.experience || 'Beginner',
      existing_skills: profile.answers.skills ?? [],
      skill_gaps: (gapAnalysis.skills ?? []).map((skill) => ({
        skill: skill.name,
        status: skill.status,
        priority: ({ Core: 'high', Important: 'medium', Supporting: 'low' })[skill.priority] ?? 'medium',
        why: skill.why,
      })),
    }))

    try {
      const response = await fetch('/api/resume/intelligence', {
        method: 'POST',
        body: form,
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(body?.detail || `Resume review failed (${response.status}).`)
      }
      const report = normalizeResumeResponse(body)
      if (!report) {
        throw new Error(getResumeResponseError(body))
      }
      onResumeSaved(report)
      setStatus('success')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Resume review failed.')
      setStatus('error')
    }
  }

  function prepareAnotherResume() {
    setFile(null)
    setError('')
    setStatus('idle')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.focus()
    }
  }

  function clearReport() {
    onResumeCleared()
    prepareAnotherResume()
  }

  const assessment = result?.assessment

  return (
    <MvpShell activeView="resume" onNavigate={onNavigate}>
      <section className="mb-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#aaa8ff] uppercase">Resume intelligence</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Turn resume evidence into a next-step plan</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#a9aabb] sm:text-base">
          Get a text-based review aligned with your {profile.answers.goal || 'career'} goal. Resume content is sent to Groq only when configured; a useful local review is shown if Groq is unavailable.
        </p>
      </section>

      <form className="mb-6 rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 sm:p-7" onSubmit={uploadResume}>
        <label className="block text-sm font-semibold text-white" htmlFor="resume-file">Resume file</label>
        <p className="mt-1 text-xs text-[#9698aa]">PDF or TXT · maximum 5 MB · scanned image-only PDFs may not contain readable text</p>
        <input
          accept=".pdf,.txt,application/pdf,text/plain"
          className="mt-4 block w-full rounded-xl border border-white/10 bg-[#141620] px-3 py-3 text-sm text-[#d7d8e2] file:mr-4 file:rounded-lg file:border-0 file:bg-[#aaa8ff] file:px-3 file:py-2 file:font-semibold file:text-[#171727]"
          id="resume-file"
          ref={fileInputRef}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          type="file"
        />
        <button
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#8d8af5] px-4 py-3 text-sm font-semibold text-[#171727] transition hover:bg-[#aaa8ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c1bfff] disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
          disabled={status === 'loading'}
          type="submit"
        >
          {status === 'loading' ? <LoaderCircle aria-hidden="true" className="animate-spin" size={17} /> : <Upload aria-hidden="true" size={17} />}
          {status === 'loading' ? 'Reviewing resume…' : 'Review resume'}
        </button>
        {status === 'loading' && (
          <p aria-live="polite" className="mt-3 text-sm text-[#aaa8ff]" role="status">
            Extracting text and preparing your career-specific review…
          </p>
        )}
        {status === 'error' && (
          <p className="mt-4 inline-flex items-start gap-2 text-sm text-[#f2b4ba]" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5" size={16} />
            {error}
          </p>
        )}
      </form>

      {result && (
        <div className="mb-5 flex flex-wrap gap-2">
          <button
            className="rounded-xl border border-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff]"
            onClick={prepareAnotherResume}
            type="button"
          >
            Analyze another resume
          </button>
          <button
            className="rounded-xl border border-white/10 px-3 py-2 text-sm font-medium text-[#c5c3ff] hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aaa8ff]"
            onClick={clearReport}
            type="button"
          >
            Clear report
          </button>
        </div>
      )}

      {assessment && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
        >
          {result.incomplete && (
            <p className="rounded-xl border border-[#e7c779]/20 bg-[#e7c779]/[0.06] p-3 text-sm text-[#e7d59b]" role="status">
              Some report sections were unavailable. The sections returned by the service are shown below.
            </p>
          )}
          <section className="rounded-3xl border border-[#aaa8ff]/15 bg-[#1b1e2c] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.15em] text-[#aaa8ff] uppercase">
                  Resume signal · {{
                    groq: 'Groq-assisted',
                    local_fallback: 'local fallback',
                    unknown: 'source unavailable',
                  }[result.analysis_source]}
                </p>
                <h2 className="mt-2 text-xl font-semibold text-white">Indicative content score</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#b3b4c1]">{assessment.score_explanation}</p>
              </div>
              <div className="min-w-24 rounded-2xl border border-[#aaa8ff]/20 bg-[#aaa8ff]/[0.07] px-4 py-3 text-center">
                <span className="block text-3xl font-semibold tabular-nums text-[#c5c3ff]">{assessment.quality_score}</span>
                <span className="text-xs text-[#a9aabb]">out of 100</span>
              </div>
            </div>
            <div aria-label="Indicative resume quality score" aria-valuemax={100} aria-valuemin={0} aria-valuenow={assessment.quality_score} className="mt-4 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar">
              <motion.div
                animate={{ width: `${assessment.quality_score}%` }}
                className="h-full rounded-full bg-[#9693ff]"
                initial={{ width: reduceMotion ? `${assessment.quality_score}%` : '0%' }}
                transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeOut' }}
              />
            </div>
            <p className="mt-3 text-sm leading-6 text-[#bfc0cc]">{assessment.readability_assessment}</p>
            <details className="mt-4 rounded-xl border border-[#e7c779]/15 bg-[#e7c779]/[0.045] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[#e7d59b]">Score limitations</summary>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-5 text-[#bdb69e]">
                {assessment.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
              </ul>
            </details>
          </section>

          <section className="rounded-2xl border border-[#80ddc1]/15 bg-[#80ddc1]/[0.04] p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <BriefcaseBusiness aria-hidden="true" className="text-[#80ddc1]" size={16} />
              Extracted resume evidence
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {result.skills?.length ? result.skills.map((skill) => (
                <span className="rounded-full border border-[#80ddc1]/20 bg-[#80ddc1]/10 px-3 py-1.5 text-xs text-[#b8eadc]" key={skill}>{skill}</span>
              )) : <span className="text-sm text-[#a9aabb]">No recognized skills found.</span>}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <InsightList emptyText="No clear education entry found." items={result.education} title="Education" />
              <InsightList emptyText="No clear experience entry found." items={result.experience} title="Experience" />
              <InsightList emptyText="No clear project entry found." items={result.projects} title="Projects" />
              <InsightList emptyText="No certification detected." items={result.certifications} title="Certifications" />
            </div>
            <p className="mt-3 text-xs leading-5 text-[#9799aa]">
              Skills found in a resume are evidence to review—not mastery ratings. They are added to your profile as familiar starting points without resetting progress.
            </p>
            {result.links?.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3">
                {result.links.map((link) => <li key={link}><a className="break-all text-xs text-[#b8b6ff] underline underline-offset-2" href={link} rel="noreferrer" target="_blank">{link}<ExternalLink aria-hidden="true" className="ml-1 inline" size={12} /></a></li>)}
              </ul>
            )}
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#80ddc1]/15 bg-[#191c28] p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <CheckCircle2 aria-hidden="true" className="text-[#80ddc1]" size={17} />
                Keep and build on
              </h2>
              <div className="mt-3 space-y-3">
                {assessment.strengths.length ? assessment.strengths.map((item, index) => (
                  <article className="rounded-xl border border-white/[0.07] bg-black/[0.08] p-3" key={`${item.title}-${index}`}>
                    <h3 className="text-sm font-semibold text-[#c6e8df]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-[#aeb0bd]">{item.detail}</p>
                  </article>
                )) : <p className="text-sm text-[#a9aabb]">Add clearer evidence to identify strong sections.</p>}
              </div>
            </section>
            <section className="rounded-2xl border border-[#e7c779]/15 bg-[#191c28] p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <Lightbulb aria-hidden="true" className="text-[#e7c779]" size={17} />
                Prioritized improvements
              </h2>
              <div className="mt-3 space-y-3">
                {assessment.improvements.map((item, index) => (
                  <details className="rounded-xl border border-white/[0.07] bg-black/[0.08] p-3" key={`${item.title}-${index}`}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{item.title}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${priorityStyle[item.priority] ?? priorityStyle.low}`}>{item.priority}</span>
                    </summary>
                    <p className="mt-2 text-xs leading-5 text-[#b6b7c5]">{item.detail}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>

          {assessment.bullet_rewrites.length > 0 && (
            <section className="rounded-2xl border border-white/[0.08] bg-[#191c28] p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <FileText aria-hidden="true" className="text-[#aaa8ff]" size={17} />
                Suggested bullet improvements
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#9799aa]">Draft structure only—replace placeholders with facts you can verify.</p>
              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {assessment.bullet_rewrites.map((rewrite, index) => (
                  <article className="rounded-xl border border-white/[0.07] bg-black/[0.08] p-4" key={`${rewrite.original}-${index}`}>
                    <p className="text-[10px] font-semibold tracking-wide text-[#9698aa] uppercase">Original</p>
                    <p className="mt-1 text-sm leading-5 text-[#b2b4c1]">{rewrite.original}</p>
                    <p className="mt-3 text-[10px] font-semibold tracking-wide text-[#aaa8ff] uppercase">Editable draft</p>
                    <p className="mt-1 text-sm leading-5 text-white">{rewrite.suggested}</p>
                    <p className="mt-2 text-xs leading-5 text-[#e1cf9d]">{rewrite.note}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-[#aaa8ff]/15 bg-[#191c28] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                  <GraduationCap aria-hidden="true" className="text-[#b8b6ff]" size={18} />
                  Career skill recommendations
                </h2>
                <p className="mt-1 text-xs text-[#9799aa]">Linked to your existing career skill map and roadmap.</p>
              </div>
              <div className="flex gap-2">
                <button className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.05]" onClick={() => onNavigate('skill-gap')} type="button">Skill gaps <ArrowRight aria-hidden="true" size={13} /></button>
                <button className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.05]" onClick={() => onNavigate('learning-plan')} type="button">Roadmap <ArrowRight aria-hidden="true" size={13} /></button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {assessment.learning_recommendations.length ? assessment.learning_recommendations.map((item) => (
                <article className="rounded-xl border border-white/[0.07] bg-black/[0.08] p-4" key={item.skill}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-white">{item.skill}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${priorityStyle[item.priority] ?? priorityStyle.low}`}>{item.priority}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#b6b7c5]">{item.why_it_matters}</p>
                  <p className="mt-2 text-xs leading-5 text-[#d0ceff]">{item.suggested_action}</p>
                </article>
              )) : <p className="text-sm text-[#a9aabb]">No additional gap recommendations were supplied by the selected career track.</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#191c28] p-5">
            <h2 className="text-base font-semibold text-white">Internship and examination ideas</h2>
            <p className="mt-1 text-xs leading-5 text-[#9799aa]">General suggestions and search links only. Live openings, dates, eligibility, and prices have not been verified.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {result.opportunities.map((opportunity) => (
                <article className="rounded-xl border border-white/[0.07] bg-black/[0.08] p-4" key={opportunity.title}>
                  <span className="rounded-full border border-[#aaa8ff]/15 bg-[#aaa8ff]/[0.07] px-2 py-1 text-[10px] font-semibold tracking-wide text-[#c5c3ff] uppercase">{opportunity.category}</span>
                  <h3 className="mt-3 font-semibold text-white">{opportunity.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-[#b6b7c5]">{opportunity.relevance}</p>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-[#d5d3ff]">Eligibility and preparation notes</summary>
                    <p className="mt-2 text-xs leading-5 text-[#a9aabb]">{opportunity.eligibility_and_preparation}</p>
                  </details>
                  <p className="mt-2 text-[11px] leading-5 text-[#e1cf9d]">{opportunity.verification_note}</p>
                  <a className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#b8b6ff] underline underline-offset-2" href={opportunity.url} rel="noreferrer" target="_blank">Open official/search resource <ExternalLink aria-hidden="true" size={12} /></a>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#80ddc1]/15 bg-[#80ddc1]/[0.04] p-5">
            <h2 className="text-base font-semibold text-white">Your next actions</h2>
            <ol className="mt-3 space-y-2">
              {assessment.next_steps.map((step, index) => (
                <li className="flex gap-3 text-sm leading-6 text-[#c3c5d0]" key={`${step}-${index}`}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#80ddc1]/10 text-xs font-semibold text-[#9ce4d0]">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
        </motion.div>
      )}
    </MvpShell>
  )
}

export default ResumeIntelligence
