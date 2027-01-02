import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { AlertCircle, Bot, RotateCcw, Send, Target, Trophy } from 'lucide-react'
import MvpShell from './MvpShell.jsx'
import { generateWeeklyPlan } from './learning/generateWeeklyPlan.js'

function splitTableRow(line) {
  if (!line.includes('|')) return null
  const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|')
  return cells.length > 1 ? cells.map((cell) => cell.trim()) : null
}

function isTableSeparator(cells) {
  return cells?.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

function cleanMentorContent(content) {
  const safeLines = String(content ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .split(/\r?\n/)
  const output = []
  let inCodeBlock = false

  for (let index = 0; index < safeLines.length; index += 1) {
    const line = safeLines[index]
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock
      output.push(line)
      continue
    }
    if (inCodeBlock) {
      output.push(line)
      continue
    }

    const headers = splitTableRow(line)
    const separator = splitTableRow(safeLines[index + 1] ?? '')
    if (headers && isTableSeparator(separator)) {
      index += 2
      while (index < safeLines.length) {
        const cells = splitTableRow(safeLines[index])
        if (!cells || isTableSeparator(cells)) break
        const details = cells
          .map((cell, cellIndex) => {
            const label = headers[cellIndex] || `Column ${cellIndex + 1}`
            return `${label}: ${cell}`
          })
          .join('; ')
        output.push(`- ${details}`)
        index += 1
      }
      index -= 1
      continue
    }

    output.push(line.replace(/\|/g, ' '))
  }

  return output.join('\n')
}

function inlineMarkdown(text, keyPrefix) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong className="font-semibold text-white" key={`${keyPrefix}-${index}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-xs text-[#c5c3ff]" key={`${keyPrefix}-${index}`}>{part.slice(1, -1)}</code>
    }
    return part
  })
}

function MentorAnswer({ content }) {
  const lines = cleanMentorContent(content).split(/\r?\n/)
  const blocks = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index].trim()
    if (!line) {
      index += 1
      continue
    }
    if (line.startsWith('```')) {
      const codeLines = []
      index += 1
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index])
        index += 1
      }
      index += 1
      blocks.push(
        <pre className="my-3 max-w-full overflow-x-auto rounded-xl border border-white/[0.08] bg-[#10121a] p-3 text-xs leading-5 text-[#d3d4e0]" key={`code-${index}`}>
          <code className="whitespace-pre">{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }
    if (/^#{1,3}\s+/.test(line)) {
      blocks.push(
        <h3 className="mb-1 mt-3 font-semibold text-white" key={`heading-${index}`}>
          {inlineMarkdown(line.replace(/^#{1,3}\s+/, ''), `heading-${index}`)}
        </h3>,
      )
      index += 1
      continue
    }
    if (/^\d+[.)]\s+/.test(line)) {
      const items = []
      while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d+[.)]\s+/, ''))
        index += 1
      }
      blocks.push(
        <ol className="my-2 list-inside list-decimal space-y-1.5 marker:font-semibold marker:text-[#aaa8ff]" key={`ordered-${index}`}>
          {items.map((item, itemIndex) => <li key={`${itemIndex}-${item}`}>{inlineMarkdown(item, `ordered-${index}-${itemIndex}`)}</li>)}
        </ol>,
      )
      continue
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = []
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*]\s+/, ''))
        index += 1
      }
      blocks.push(
        <ul className="my-2 list-inside list-disc space-y-1.5 marker:text-[#80ddc1]" key={`unordered-${index}`}>
          {items.map((item, itemIndex) => <li key={`${itemIndex}-${item}`}>{inlineMarkdown(item, `unordered-${index}-${itemIndex}`)}</li>)}
        </ul>,
      )
      continue
    }
    const paragraph = [line]
    index += 1
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{1,3}\s+|\d+[.)]\s+|[-*]\s+|```)/.test(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim())
      index += 1
    }
    blocks.push(
      <p className="my-1.5" key={`paragraph-${index}`}>
        {inlineMarkdown(paragraph.join(' '), `paragraph-${index}`)}
      </p>,
    )
  }

  return <div className="space-y-1">{blocks}</div>
}

function ProgressIntelligence({
  profile,
  completedTaskIds,
  quizProgress,
  resumeIntelligence,
  onNavigate,
}) {
  const reduceMotion = useReducedMotion()
  const plan = useMemo(() => generateWeeklyPlan(profile), [profile])
  const totalTasks = plan.weeks.reduce((sum, week) => sum + week.tasks.length, 0)
  const completedCount = plan.weeks.reduce(
    (sum, week) => sum + week.tasks.filter((task) => completedTaskIds.includes(task.id)).length,
    0,
  )
  const planProgress = totalTasks ? Math.round((completedCount / totalTasks) * 100) : 0
  const quizEntries = Object.entries(quizProgress ?? {})
  const quizAverage = quizEntries.length
    ? Math.round(
        quizEntries.reduce(
          (sum, [, result]) => sum + (result.total ? (result.score / result.total) * 100 : 0),
          0,
        ) / quizEntries.length,
      )
    : null
  const weakTopics = [...new Set(quizEntries.flatMap(([, result]) => result.weakTopics ?? []))]
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [mentorStatus, setMentorStatus] = useState('idle')
  const [mentorError, setMentorError] = useState('')

  async function askMentor(event) {
    event.preventDefault()
    const trimmed = question.trim()
    if (trimmed.length < 3) return
    setMessages((current) => [...current, { role: 'user', content: trimmed }])
    setQuestion('')
    setMentorError('')
    setMentorStatus('loading')
    try {
      const response = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          student_context: {
            career_goal: profile.answers.goal,
            experience_level: profile.answers.experience,
            existing_skills: profile.answers.skills,
            resume_skills: resumeIntelligence?.skills ?? [],
            weekly_availability: profile.answers.hours,
            learning_preference: profile.answers.preference,
            plan_completion: planProgress,
            quiz_average: quizAverage,
            weak_topics: weakTopics,
          },
          history: messages.slice(-12).map((message) => ({
            ...message,
            content: message.content.slice(0, 2000),
          })),
        }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(body?.detail || 'The mentor is temporarily unavailable.')
      }
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: body.answer },
      ])
      setMentorStatus('success')
    } catch (requestError) {
      setMentorError(
        requestError instanceof Error
          ? requestError.message
          : 'The mentor is temporarily unavailable. Continue with your learning plan and retry in a moment.',
      )
      setMentorStatus('error')
    }
  }

  return (
    <MvpShell activeView="progress" onNavigate={onNavigate}>
      <section className="mb-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#aaa8ff] uppercase">Progress intelligence</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">See what is moving—and what needs focus</h1>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <motion.article
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#aaa8ff]/20 bg-[#aaa8ff]/[0.07] p-5"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : 0.04 }}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <Target aria-hidden="true" className="text-[#b8b6ff]" size={18} />
          <p className="mt-3 text-xs text-[#a9aabb]">Learning plan</p>
          <p className="mt-1 text-3xl font-semibold text-white">{planProgress}%</p>
          <p className="mt-2 text-xs text-[#a9aabb]">{completedCount} of {totalTasks} tasks complete</p>
        </motion.article>
        <motion.article
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#e7c779]/20 bg-[#e7c779]/[0.07] p-5"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : 0.08 }}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <Trophy aria-hidden="true" className="text-[#e7c779]" size={18} />
          <p className="mt-3 text-xs text-[#a9aabb]">Average quiz score</p>
          <p className="mt-1 text-3xl font-semibold text-white">{quizAverage === null ? '—' : `${quizAverage}%`}</p>
          <p className="mt-2 text-xs text-[#a9aabb]">{quizEntries.length} topic quiz{quizEntries.length === 1 ? '' : 'zes'} complete</p>
        </motion.article>
        <motion.article
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#f0929c]/20 bg-[#f0929c]/[0.07] p-5"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : 0.12 }}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <AlertCircle aria-hidden="true" className="text-[#f0929c]" size={18} />
          <p className="mt-3 text-xs text-[#a9aabb]">Weak topics</p>
          <p className="mt-2 text-sm font-semibold text-white">{weakTopics.length ? weakTopics.join(', ') : 'No weak topic recorded yet'}</p>
        </motion.article>
      </section>

      <motion.section
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 overflow-hidden rounded-3xl border border-white/[0.09] bg-[#191c28]"
        initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
        transition={{ duration: reduceMotion ? 0 : 0.24, delay: reduceMotion ? 0 : 0.08 }}
      >
        <div className="flex items-center gap-3 border-b border-white/[0.08] p-5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#8d8af5]/15 text-[#b8b6ff]"><Bot aria-hidden="true" size={20} /></div>
          <div>
            <h2 className="font-semibold text-white">Groq learning mentor</h2>
            <p className="text-xs text-[#9698aa]">Short, practical explanations adapted to your profile and follow-up questions</p>
          </div>
          {messages.length > 0 && (
            <button
              aria-label="Clear mentor conversation"
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-2 text-xs font-medium text-[#b8b9c8] hover:bg-white/[0.05]"
              onClick={() => {
                setMessages([])
                setMentorError('')
                setMentorStatus('idle')
              }}
              type="button"
            >
              <RotateCcw aria-hidden="true" size={13} />
              Clear
            </button>
          )}
        </div>
        <div className="min-h-48 max-h-96 space-y-3 overflow-y-auto p-5" aria-live="polite">
          {messages.length === 0 ? (
            <p className="rounded-2xl border border-white/[0.07] bg-black/[0.08] p-4 text-sm leading-6 text-[#a9aabb]">
              Ask for help with a missing skill, quiz topic, or next learning task.
            </p>
          ) : messages.map((message, index) => (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className={`max-w-3xl rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'ml-auto bg-[#8d8af5]/15 text-[#dddafe]' : 'border border-white/[0.07] bg-black/[0.08] text-[#c7c8d4]'}`}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
              key={`${message.role}-${index}`}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
            >
              {message.role === 'assistant'
                ? <MentorAnswer content={message.content} />
                : message.content}
            </motion.div>
          ))}
          {mentorStatus === 'loading' && (
            <div aria-live="polite" className="flex items-center gap-2 text-xs text-[#aaa8ff]" role="status">
              <span>Your mentor is thinking through a concise, practical answer</span>
              <span aria-hidden="true" className="inline-flex gap-1">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    animate={reduceMotion ? undefined : { opacity: [0.35, 1, 0.35] }}
                    className="size-1 rounded-full bg-[#aaa8ff]"
                    key={dot}
                    transition={reduceMotion ? undefined : { duration: 1.1, repeat: Infinity, delay: dot * 0.16 }}
                  />
                ))}
              </span>
            </div>
          )}
          {mentorError && (
            <p className="inline-flex items-start gap-2 rounded-xl border border-[#f0929c]/15 bg-[#f0929c]/[0.05] px-3 py-2 text-xs leading-5 text-[#f2b4ba]" role="alert">
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
              {mentorError}
            </p>
          )}
        </div>
        <form className="flex gap-2 border-t border-white/[0.08] p-4" onSubmit={askMentor}>
          <label className="sr-only" htmlFor="mentor-question">Ask the learning mentor</label>
          <input
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-[#141620] px-3 text-sm text-white outline-none focus:border-[#aaa8ff] focus:ring-2 focus:ring-[#aaa8ff]/20"
            id="mentor-question"
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about your next step…"
            value={question}
          />
          <button aria-label="Send question" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#8d8af5] text-[#171727] disabled:opacity-50" disabled={mentorStatus === 'loading' || question.trim().length < 3} type="submit">
            <Send aria-hidden="true" size={17} />
          </button>
        </form>
      </motion.section>
    </MvpShell>
  )
}

export default ProgressIntelligence
