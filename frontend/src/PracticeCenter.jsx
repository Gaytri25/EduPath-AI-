import { useState } from 'react'
import { Check, RotateCcw, Trophy, X } from 'lucide-react'
import MvpShell from './MvpShell.jsx'

const questionBank = {
  'JavaScript': [
    { question: 'Which keyword declares a block-scoped variable in JavaScript?', options: ['var', 'let', 'static', 'define'], answer: 1 },
    { question: 'What does Array.map() primarily return?', options: ['A new array', 'Only a boolean', 'Nothing', 'The original array'], answer: 0 },
    { question: 'Which value is falsy in JavaScript?', options: ['[]', '{}', '0', '“hello”'], answer: 2 },
  ],
  'Python': [
    { question: 'Which structure stores key-value pairs?', options: ['List', 'Tuple', 'Dictionary', 'Set'], answer: 2 },
    { question: 'Which syntax defines a function?', options: ['function add()', 'def add():', 'fun add()', 'method add()'], answer: 1 },
    { question: 'Which library is common for tabular data?', options: ['Pandas', 'React', 'Figma', 'Docker'], answer: 0 },
  ],
  'SQL': [
    { question: 'Which statement retrieves rows?', options: ['INSERT', 'UPDATE', 'SELECT', 'DELETE'], answer: 2 },
    { question: 'Which clause filters grouped data?', options: ['WHERE', 'HAVING', 'ORDER BY', 'FROM'], answer: 1 },
    { question: 'Which join returns matching rows from both tables?', options: ['LEFT JOIN', 'FULL JOIN', 'INNER JOIN', 'CROSS JOIN'], answer: 2 },
  ],
}

function PracticeCenter({ profile, onNavigate, onQuizComplete }) {
  const topics = [...new Set([
    'JavaScript',
    'Python',
    'SQL',
  ])]
  const [topic, setTopic] = useState(topics[0])
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const questions = questionBank[topic]
  const score = submitted
    ? questions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0)
    : null

  function chooseTopic(nextTopic) {
    setTopic(nextTopic)
    setAnswers({})
    setSubmitted(false)
  }

  function submitQuiz() {
    setSubmitted(true)
    const finalScore = questions.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0)
    const weakTopics = finalScore < questions.length
      ? [topic]
      : []
    onQuizComplete({ topic, score: finalScore, total: questions.length, weakTopics })
  }

  return (
    <MvpShell activeView="practice" onNavigate={onNavigate}>
      <section className="mb-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#aaa8ff] uppercase">Practice center</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Check what you understand</h1>
        <p className="mt-3 text-sm leading-6 text-[#a9aabb]">Short topic quizzes provide immediate feedback and feed weak topics into progress.</p>
      </section>

      <div className="mb-5 flex flex-wrap gap-2">
        {topics.map((item) => (
          <button
            aria-pressed={topic === item}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold ${topic === item ? 'border-[#aaa8ff]/30 bg-[#aaa8ff]/15 text-white' : 'border-white/10 text-[#b2b4c3] hover:bg-white/[0.05]'}`}
            key={item}
            onClick={() => chooseTopic(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      <section className="rounded-3xl border border-white/[0.09] bg-[#191c28] p-5 sm:p-7">
        {questions.map((question, index) => {
          const selected = answers[index]
          const correct = submitted && question.answer === selected
          const incorrect = submitted && selected !== undefined && question.answer !== selected
          return (
            <fieldset className="border-b border-white/[0.07] py-5 first:pt-0 last:border-0" key={question.question}>
              <legend className="font-semibold text-white">{index + 1}. {question.question}</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {question.options.map((option, optionIndex) => (
                  <label
                    className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm transition ${
                      submitted && question.answer === optionIndex
                        ? 'border-[#80ddc1]/30 bg-[#80ddc1]/[0.08] text-[#bceadf]'
                        : incorrect && selected === optionIndex
                          ? 'border-[#f0929c]/30 bg-[#f0929c]/[0.08] text-[#efbcc2]'
                          : 'border-white/[0.08] bg-black/[0.08] text-[#c1c2cf]'
                    }`}
                    key={option}
                  >
                    <input
                      checked={selected === optionIndex}
                      className="accent-[#aaa8ff]"
                      disabled={submitted}
                      name={`question-${index}`}
                      onChange={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))}
                      type="radio"
                    />
                    {option}
                    {submitted && question.answer === optionIndex ? <Check aria-hidden="true" className="ml-auto" size={15} /> : null}
                    {incorrect && selected === optionIndex ? <X aria-hidden="true" className="ml-auto" size={15} /> : null}
                  </label>
                ))}
              </div>
            </fieldset>
          )
        })}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!submitted ? (
            <button
              className="rounded-xl bg-[#8d8af5] px-4 py-3 text-sm font-semibold text-[#171727] disabled:opacity-50"
              disabled={Object.keys(answers).length !== questions.length}
              onClick={submitQuiz}
              type="button"
            >
              Submit quiz
            </button>
          ) : (
            <button className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white" onClick={() => chooseTopic(topic)} type="button">
              <RotateCcw aria-hidden="true" size={15} />
              Retry
            </button>
          )}
          {submitted ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#e7c779]/20 bg-[#e7c779]/[0.07] px-4 py-3 text-sm text-[#eadba7]">
              <Trophy aria-hidden="true" size={16} />
              Score: {score} / {questions.length}
            </div>
          ) : null}
        </div>
      </section>
    </MvpShell>
  )
}

export default PracticeCenter
