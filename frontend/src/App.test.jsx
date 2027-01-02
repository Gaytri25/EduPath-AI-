// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'

const draftKey = 'edupath-onboarding-v1'
const screenKey = 'edupath-screen-v1'
const completedKey = 'edupath-completed-profiles-v1'
const taskProgressKey = 'edupath-task-progress-v1'

const completeAnswers = {
  goal: 'AI/ML Engineer',
  experience: 'Intermediate',
  skills: ['Python', 'Other'],
  otherSkill: 'SQL',
  hours: '5–7 hours',
  preference: 'Projects',
}

function saveDraft({ answers = completeAnswers, step = 0, returnToSummary = false } = {}) {
  localStorage.setItem(
    draftKey,
    JSON.stringify({ version: 1, answers, step, returnToSummary }),
  )
}

function saveScreen(screenName, profileId) {
  localStorage.setItem(
    screenKey,
    JSON.stringify({
      version: 1,
      screen: screenName,
      ...(profileId ? { profileId } : {}),
    }),
  )
}

function saveCompletedProfile({
  id = 'profile-test',
  answers = completeAnswers,
  skillRatings = {},
} = {}) {
  const profile = { id, answers, skillRatings }
  localStorage.setItem(
    completedKey,
    JSON.stringify({ version: 1, profiles: [profile] }),
  )
  saveScreen('dashboard', id)
  return profile
}

async function startOnboarding(user) {
  await user.click(
    screen.getByRole('button', { name: 'Your learning journey starts here' }),
  )
}

async function completeOnboarding(user) {
  await startOnboarding(user)
  await user.click(screen.getByLabelText('AI/ML Engineer'))
  await user.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByRole('radio', { name: 'Intermediate' })
  await user.click(screen.getByLabelText('Intermediate'))
  await user.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByRole('checkbox', { name: 'Python' })
  await user.click(screen.getByLabelText('Python'))
  await user.click(screen.getByLabelText('Other', { exact: true }))
  await user.type(screen.getByLabelText('What else have you learned?'), 'SQL')
  await user.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByRole('radio', { name: '5–7 hours' })
  await user.click(screen.getByLabelText('5–7 hours'))
  await user.click(screen.getByRole('button', { name: 'Next' }))
  await screen.findByRole('radio', { name: 'Projects' })
  await user.click(screen.getByLabelText('Projects'))
  await user.click(screen.getByRole('button', { name: 'Review profile' }))
  await screen.findByRole('heading', {
    name: 'Check your answers before completing your profile.',
  })
  await user.click(screen.getByRole('button', { name: 'Complete profile' }))
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('onboarding persistence', () => {
  it('shows the Welcome page to a new visitor', () => {
    render(<App />)

    expect(
      screen.getByRole('button', {
        name: 'Your learning journey starts here',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText('STEP 1 OF 5')).not.toBeInTheDocument()
  })

  it('saves draft answers and restores them at the saved stage', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)
    await startOnboarding(user)
    await user.click(screen.getByLabelText('Web Developer'))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByRole('radio', { name: 'Advanced' })
    await user.click(screen.getByLabelText('Advanced'))

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(draftKey))
      expect(saved.answers.goal).toBe('Web Developer')
      expect(saved.answers.experience).toBe('Advanced')
      expect(saved.step).toBe(1)
    })

    firstRender.unmount()
    render(<App />)

    expect(screen.getByText('STEP 2 OF 5')).toBeInTheDocument()
    expect(screen.getByLabelText('Advanced')).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await screen.findByRole('radio', { name: 'Web Developer' })
    expect(screen.getByLabelText('Web Developer')).toBeChecked()
  })

  it('restores a saved welcome screen while keeping its unfinished draft', async () => {
    saveDraft({ step: 2 })
    saveScreen('welcome')
    render(<App />)

    expect(
      screen.getByRole('button', {
        name: 'Your learning journey starts here',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByText('STEP 3 OF 5')).not.toBeInTheDocument()

    await userEvent.setup().click(
      screen.getByRole('button', {
        name: 'Your learning journey starts here',
      }),
    )
    expect(screen.getByText('STEP 3 OF 5')).toBeInTheDocument()
    expect(screen.getByLabelText('Python')).toBeChecked()
  })

  it('restores the profile summary after refresh', () => {
    saveDraft({ step: 5 })
    saveScreen('onboarding')
    const firstRender = render(<App />)
    expect(
      screen.getByRole('heading', {
        name: 'Check your answers before completing your profile.',
      }),
    ).toBeInTheDocument()

    firstRender.unmount()
    render(<App />)

    expect(screen.getByText('Profile review')).toBeInTheDocument()
    expect(screen.getAllByText('AI/ML Engineer').length).toBeGreaterThan(0)
  })

  it('saves completed profiles separately and restores them after refresh', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)
    await completeOnboarding(user)

    await waitFor(() => {
      const completed = JSON.parse(localStorage.getItem(completedKey))
      expect(completed.version).toBe(1)
      expect(completed.profiles).toHaveLength(1)
      expect(completed.profiles[0].answers).toMatchObject(completeAnswers)
      const savedScreen = JSON.parse(localStorage.getItem(screenKey))
      expect(savedScreen.screen).toBe('dashboard')
      expect(savedScreen.profileId).toBe(completed.profiles[0].id)
    })
    expect(localStorage.getItem(draftKey)).toBeNull()
    expect(
      await screen.findByRole('heading', {
        name: 'Make progress, one week at a time.',
      }),
    ).toBeInTheDocument()

    firstRender.unmount()
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: 'Make progress, one week at a time.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('AI/ML Engineer').length).toBeGreaterThan(0)
    expect(screen.getByText('Intermediate')).toBeInTheDocument()
    expect(screen.getByText('5–7 hours')).toBeInTheDocument()
  })

  it('renders the dashboard from a completed onboarding profile', async () => {
    saveCompletedProfile()
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: 'Make progress, one week at a time.',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('AI/ML Engineer').length).toBeGreaterThan(0)
    expect(screen.getByText('Intermediate')).toBeInTheDocument()
    expect(screen.getByText('5–7 hours')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Explore skill gaps' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Open learning plan' }),
    ).toBeInTheDocument()

    await userEvent.setup().click(
      screen.getByRole('button', { name: 'Skill Gap Analysis' }),
    )
    expect(
      await screen.findByText(/rule-based demo/),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Needs improvement').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Missing').length).toBeGreaterThan(0)
  })

  it('persists task completion and progress after a refresh', async () => {
    const user = userEvent.setup()
    saveCompletedProfile()
    const firstRender = render(<App />)
    await user.click(
      screen.getByRole('button', { name: 'Learning Plan' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Week 1' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Study resources').length).toBeGreaterThan(0)
    expect(screen.getAllByText('YouTube search').length).toBeGreaterThan(0)
    const videoSearchLink = screen.getAllByRole('link', {
      name: /Search videos about/,
    })[0]
    expect(videoSearchLink).toHaveAttribute('target', '_blank')
    expect(videoSearchLink).toHaveAttribute('rel', 'noreferrer')

    const taskButton = screen.getAllByRole('button', {
      name: /^Mark complete:/,
    })[0]
    const taskLabel = taskButton.getAttribute('aria-label')
    await user.click(taskButton)

    await waitFor(() => {
      const progress = JSON.parse(localStorage.getItem(taskProgressKey))
      expect(progress.version).toBe(1)
      expect(progress.profiles['profile-test']).toHaveLength(1)
    })
    expect(
      screen.getByRole('progressbar', { name: 'Learning plan progress' }),
    ).toHaveAttribute('aria-valuenow', '8')

    firstRender.unmount()
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Week 1' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: taskLabel.replace('Mark complete:', 'Mark incomplete:'),
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('progressbar', { name: 'Learning plan progress' }),
    ).toHaveAttribute('aria-valuenow', '8')
  })

  it('returns to the summary after editing one section and preserves other answers', async () => {
    const user = userEvent.setup()
    saveDraft({ step: 5 })
    saveScreen('onboarding')
    render(<App />)

    await user.click(screen.getAllByRole('button', { name: 'Edit' })[0])
    await screen.findByRole('radio', { name: 'AI/ML Engineer' })
    await user.click(screen.getByLabelText('Web Developer'))
    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(
      await screen.findByRole('heading', {
        name: 'Check your answers before completing your profile.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Web Developer')).toBeInTheDocument()
    expect(screen.getByText('Intermediate')).toBeInTheDocument()
    expect(screen.getByText('Python, SQL')).toBeInTheDocument()
    expect(screen.getByText('5–7 hours')).toBeInTheDocument()
    expect(screen.getByText('Projects')).toBeInTheDocument()

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(draftKey))
      expect(saved.step).toBe(5)
      expect(saved.returnToSummary).toBe(false)
      expect(saved.answers.goal).toBe('Web Developer')
      expect(saved.answers.experience).toBe('Intermediate')
      expect(saved.answers.skills).toEqual(['Python', 'Other'])
      expect(saved.answers.otherSkill).toBe('SQL')
      expect(saved.answers.hours).toBe('5–7 hours')
      expect(saved.answers.preference).toBe('Projects')
    })
  })

  it('opens the practice center and records an interactive quiz score', async () => {
    const user = userEvent.setup()
    saveCompletedProfile()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Practice Center' }))
    expect(await screen.findByRole('heading', { name: 'Check what you understand' })).toBeInTheDocument()

    await user.click(screen.getByLabelText('let'))
    await user.click(screen.getByLabelText('A new array'))
    await user.click(screen.getByLabelText('0'))
    await user.click(screen.getByRole('button', { name: 'Submit quiz' }))

    expect(screen.getByText('Score: 3 / 3')).toBeInTheDocument()
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('edupath-quiz-progress-v1'))
      expect(saved.profileId).toBe('profile-test')
      expect(saved.scores.JavaScript.score).toBe(3)
    })

    await user.click(screen.getByRole('button', { name: 'Progress & Mentor' }))
    expect(await screen.findByRole('heading', { name: 'See what is moving—and what needs focus' })).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('sends follow-up questions to the backend mentor and shows actionable errors', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ detail: 'Groq rate limit reached. Please retry shortly.' }),
    })
    vi.stubGlobal('fetch', fetchMock)
    saveCompletedProfile()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Progress & Mentor' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Ask the learning mentor' }),
      'What should I practice next?',
    )
    await user.click(screen.getByRole('button', { name: 'Send question' }))

    expect(await screen.findByText('Groq rate limit reached. Please retry shortly.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/mentor',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      question: 'What should I practice next?',
      student_context: {
        career_goal: completeAnswers.goal,
        experience_level: completeAnswers.experience,
      },
    })
  })

  it('renders an actionable resume review and preserves existing profile progress', async () => {
    const user = userEvent.setup()
    const answers = {
      ...completeAnswers,
      goal: 'Web Developer',
      skills: ['HTML & CSS'],
      otherSkill: '',
    }
    saveCompletedProfile({
      answers,
      skillRatings: { 'html-css': 'strong' },
    })
    localStorage.setItem(
      taskProgressKey,
      JSON.stringify({
        version: 1,
        profiles: { 'profile-test': ['existing-task'] },
      }),
    )
    const review = {
      skills: ['JavaScript'],
      education: ['Bachelor of Technology'],
      experience: ['Software Engineering Intern'],
      projects: ['Built a React dashboard'],
      certifications: [],
      links: ['https://github.com/student'],
      analysis_source: 'local_fallback',
      assessment: {
        quality_score: 72,
        score_explanation: 'Your resume includes relevant project evidence.',
        readability_assessment: 'Extracted text contains clear section labels.',
        limitations: ['Visual formatting was not assessed.'],
        strengths: [{ title: 'Relevant project', detail: 'Keep the React project.', priority: 'high' }],
        improvements: [{ title: 'Add outcomes', detail: 'Include a verified result.', priority: 'high' }],
        bullet_rewrites: [{
          original: 'Built a React dashboard',
          suggested: 'Built [feature], resulting in [verified outcome].',
          note: 'Replace placeholders with accurate details.',
        }],
        learning_recommendations: [{
          skill: 'JavaScript',
          priority: 'high',
          why_it_matters: 'It powers interactive web behavior.',
          suggested_action: 'Build one small interactive page.',
        }],
        next_steps: ['Add a verified outcome to the project bullet.'],
      },
      opportunities: [{
        category: 'internship',
        title: 'Web Developer internship search',
        relevance: 'Search for supervised web roles.',
        eligibility_and_preparation: 'Check the employer requirements.',
        verification_note: 'No live openings or eligibility were verified.',
        url: 'https://www.linkedin.com/jobs/',
      }],
    }
    let finishSecondRequest
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => review,
      })
      .mockImplementationOnce(() => new Promise((resolve) => {
        finishSecondRequest = resolve
      }))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Resume Intelligence' }))
    await user.upload(
      screen.getByLabelText('Resume file'),
      new File(['resume project evidence'], 'resume.txt', { type: 'text/plain' }),
    )
    await user.click(screen.getByRole('button', { name: 'Review resume' }))

    expect(await screen.findByText('Indicative content score')).toBeInTheDocument()
    expect(screen.getByText('Visual formatting was not assessed.')).toBeInTheDocument()
    expect(screen.getByText('Editable draft')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /github.com\/student/ })).toHaveAttribute('target', '_blank')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/resume/intelligence',
      expect.objectContaining({ method: 'POST' }),
    )
    const formData = fetchMock.mock.calls[0][1].body
    const sentContext = JSON.parse(formData.get('student_context'))
    expect(sentContext).toMatchObject({
      career_goal: 'Web Developer',
      experience_level: 'Intermediate',
    })

    await waitFor(() => {
      const savedProfiles = JSON.parse(localStorage.getItem(completedKey))
      expect(savedProfiles.profiles[0].answers.skills).toEqual(['HTML & CSS', 'JavaScript'])
      expect(savedProfiles.profiles[0].skillRatings).toEqual({ 'html-css': 'strong' })
      const savedProgress = JSON.parse(localStorage.getItem(taskProgressKey))
      expect(savedProgress.profiles['profile-test']).toEqual(['existing-task'])
      const savedResume = JSON.parse(localStorage.getItem('edupath-resume-intelligence-v1'))
      expect(savedResume.assessment.quality_score).toBe(72)
    })

    await user.click(screen.getByRole('button', { name: 'Skill Gap Analysis' }))
    await user.selectOptions(
      screen.getByLabelText('Set your level for JavaScript'),
      'strong',
    )
    await user.click(screen.getByRole('button', { name: 'Resume Intelligence' }))
    expect(screen.getByText('Indicative content score')).toBeInTheDocument()
    expect(screen.getByText('Your resume includes relevant project evidence.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Analyze another resume' }))
    await user.upload(
      screen.getByLabelText('Resume file'),
      new File(['another resume'], 'another-resume.txt', { type: 'text/plain' }),
    )
    await user.click(screen.getByRole('button', { name: 'Review resume' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Extracting text and preparing your career-specific review')
    expect(screen.getByText('Indicative content score')).toBeInTheDocument()
    finishSecondRequest({
      ok: false,
      status: 502,
      json: async () => ({ detail: 'Resume review failed. Please retry.' }),
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Resume review failed. Please retry.')
    expect(screen.getByText('Indicative content score')).toBeInTheDocument()
    expect(screen.getByText('Your resume includes relevant project evidence.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear report' }))
    expect(screen.queryByText('Indicative content score')).not.toBeInTheDocument()
    expect(localStorage.getItem('edupath-resume-intelligence-v1')).toBeNull()
    expect(JSON.parse(localStorage.getItem(completedKey)).profiles[0].answers.skills).toContain('JavaScript')
  })

  it('renders structured mentor Markdown, sanitizes tables and HTML, and keeps follow-up context', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          answer: "## Let's simplify\n1. A callback is a function that runs later.\n\n| Concept | Meaning |\n| --- | --- |\n| callback | runs later |\n\n<br><b>Use a simple example.</b>\n\n```js\nsetTimeout(() => console.log('Hi'), 0)\n```\n\n**Practice question:** What does the callback do?",
          suggested_topics: [],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          answer: '## Smaller example\n1. `runLater` calls your function later.',
          suggested_topics: [],
        }),
      })
    vi.stubGlobal('fetch', fetchMock)
    saveCompletedProfile()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Progress & Mentor' }))
    const input = screen.getByRole('textbox', { name: 'Ask the learning mentor' })
    await user.type(input, 'Explain callbacks simply')
    await user.click(screen.getByRole('button', { name: 'Send question' }))

    expect(await screen.findByRole('heading', { name: "Let's simplify" })).toBeInTheDocument()
    expect(screen.getAllByRole('list')).toHaveLength(2)
    expect(screen.getByText(/setTimeout/)).toBeInTheDocument()
    expect(screen.getByText(/Practice question:/)).toBeInTheDocument()
    expect(screen.getByText('Concept: callback; Meaning: runs later')).toBeInTheDocument()
    expect(screen.getByText('Use a simple example.')).toBeInTheDocument()
    expect(screen.queryByText(/\|/)).not.toBeInTheDocument()
    expect(screen.queryByText(/<\/?br>|<\/?b>/i)).not.toBeInTheDocument()

    await user.type(input, 'Can you make that callback example smaller?')
    await user.click(screen.getByRole('button', { name: 'Send question' }))
    expect(await screen.findByRole('heading', { name: 'Smaller example' })).toBeInTheDocument()
    const followUp = JSON.parse(fetchMock.mock.calls[1][1].body)
    expect(followUp.question).toBe('Can you make that callback example smaller?')
    expect(followUp.history).toEqual([
      { role: 'user', content: 'Explain callbacks simply' },
      { role: 'assistant', content: expect.stringContaining('A callback is a function') },
    ])
    expect(followUp.student_context).toMatchObject({
      career_goal: completeAnswers.goal,
      experience_level: completeAnswers.experience,
    })
  })

  it('shows a clear error for an incomplete resume response instead of dropping the report view', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ skills: ['Python'] }),
    }))
    saveCompletedProfile()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Resume Intelligence' }))
    await user.upload(
      screen.getByLabelText('Resume file'),
      new File(['resume text'], 'resume.txt', { type: 'text/plain' }),
    )
    await user.click(screen.getByRole('button', { name: 'Review resume' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The resume review is missing required field: assessment. Please retry.',
    )
    expect(screen.queryByText('Indicative content score')).not.toBeInTheDocument()
  })

  it('displays a normalized resume response with optional sections omitted', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        analysis_source: 'groq',
        assessment: { quality_score: 58 },
      }),
    }))
    saveCompletedProfile()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Resume Intelligence' }))
    await user.upload(
      screen.getByLabelText('Resume file'),
      new File(['resume text'], 'resume.txt', { type: 'text/plain' }),
    )
    await user.click(screen.getByRole('button', { name: 'Review resume' }))

    expect(await screen.findByText('Indicative content score')).toBeInTheDocument()
    expect(screen.getByText('58')).toBeInTheDocument()
    expect(screen.getByText('Some report sections were unavailable. The sections returned by the service are shown below.')).toBeInTheDocument()
    expect(screen.getByText('The analysis did not provide score details; treat this as an indicative content signal only.')).toBeInTheDocument()
  })
})
