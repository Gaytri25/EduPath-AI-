// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App.jsx'

const draftKey = 'edupath-onboarding-v1'
const screenKey = 'edupath-screen-v1'
const completedKey = 'edupath-completed-profiles-v1'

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
    expect(screen.getByText('AI/ML Engineer')).toBeInTheDocument()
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
    })
    expect(localStorage.getItem(draftKey)).toBeNull()
    expect(screen.getByText('Profile complete')).toBeInTheDocument()

    firstRender.unmount()
    render(<App />)

    expect(screen.getByText('Profile complete')).toBeInTheDocument()
    expect(screen.getByText('AI/ML Engineer')).toBeInTheDocument()
    expect(screen.getByText('Intermediate')).toBeInTheDocument()
    expect(screen.getByText('5–7 hours')).toBeInTheDocument()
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
})
