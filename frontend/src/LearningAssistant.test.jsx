// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LearningAssistant from './LearningAssistant.jsx'
import { generateWeeklyPlan } from './learning/generateWeeklyPlan.js'

const profile = {
  id: 'ai-test-profile',
  answers: {
    goal: 'Web Developer',
    experience: 'Beginner',
    skills: ['HTML & CSS'],
    otherSkill: '',
    hours: '2–4 hours',
    preference: 'Projects',
  },
  skillRatings: { 'html-css': 'partial' },
}

const assistantResponse = {
  analysis_summary: 'Strengthen JavaScript foundations next.',
  skill_gaps: [
    {
      skill: 'JavaScript',
      status: 'missing',
      priority: 'high',
      why_it_matters: 'It powers interactive web behavior.',
      recommended_action: 'Build a small interactive page.',
      resources: [
        {
          resource_type: 'youtube_search',
          title: 'JavaScript tutorials',
          url: 'https://www.youtube.com/results?search_query=JavaScript',
          description: 'Search for JavaScript learning videos.',
        },
      ],
    },
  ],
  recommended_next_skills: ['JavaScript'],
  weekly_schedule: [
    {
      week: 1,
      objective: 'Practice JavaScript.',
      planned_hours: 2,
      tasks: [
        {
          skill: 'JavaScript',
          title: 'Build one interaction',
          objective: 'Add a click interaction to a small page.',
          estimated_hours: 2,
          resources: [
            {
              resource_type: 'official_documentation',
              title: 'MDN JavaScript guide',
              url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting',
              description: 'Study browser scripting fundamentals.',
            },
          ],
        },
      ],
    },
  ],
  guidance: ['Keep your practice sessions focused.'],
}

function response(data = assistantResponse, ok = true) {
  const body = JSON.stringify(data)
  return {
    ok,
    json: async () => data,
    text: async () => body,
  }
}

function renderAssistant(fetchMock) {
  vi.stubGlobal('fetch', fetchMock)
  const completedTaskId = generateWeeklyPlan(profile).weeks[0].tasks[0].id
  render(
    <LearningAssistant
      completedTaskIds={[completedTaskId]}
      profile={profile}
    />,
  )
  return generateWeeklyPlan(profile).weeks[0].tasks[0]
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('LearningAssistant', () => {
  it('sends profile, ratings, gaps, and completed tasks and renders structured results', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue(response())
    const completedTask = renderAssistant(fetchMock)

    await user.click(
      screen.getByRole('button', { name: 'Generate guidance' }),
    )

    expect(await screen.findByText(assistantResponse.analysis_summary)).toBeInTheDocument()
    expect(screen.getAllByText('JavaScript').length).toBeGreaterThan(0)
    expect(screen.getByText('Week 1')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /JavaScript tutorials/ }),
    ).toHaveAttribute('target', '_blank')

    const [url, options] = fetchMock.mock.calls[0]
    const payload = JSON.parse(options.body)
    expect(url).toBe('/api/learning-assistant')
    expect(payload).toMatchObject({
      career_goal: 'Web Developer',
      experience_level: 'Beginner',
      existing_skills: ['HTML & CSS'],
      weekly_availability: '2–4 hours',
      learning_preference: 'Projects',
    })
    expect(payload.missing_skills).toContain('JavaScript')
    expect(payload.skill_ratings).toMatchObject({
      JavaScript: 'missing',
    })
    expect(payload.completed_learning_tasks).toHaveLength(1)
    expect(payload.completed_learning_tasks[0]).toContain(completedTask.title)
  })

  it('shows a loading state while the API request is pending', async () => {
    const user = userEvent.setup()
    let resolveResponse
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveResponse = resolve
        }),
    )
    renderAssistant(fetchMock)

    await user.click(
      screen.getByRole('button', { name: 'Generate guidance' }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Building recommendations',
    )

    resolveResponse(response())
    expect(
      await screen.findByText(assistantResponse.analysis_summary),
    ).toBeInTheDocument()
  })

  it('shows API errors and retries without displaying a fake result', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce(response())
    renderAssistant(fetchMock)

    await user.click(
      screen.getByRole('button', { name: 'Generate guidance' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Network unavailable',
    )
    expect(
      screen.queryByText(assistantResponse.analysis_summary),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() =>
      expect(
        screen.getByText(assistantResponse.analysis_summary),
      ).toBeInTheDocument(),
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows the HTTP status when an error response is not JSON', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      text: async () => '<html>Bad Gateway</html>',
    })
    renderAssistant(fetchMock)

    await user.click(
      screen.getByRole('button', { name: 'Generate guidance' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'request failed (502)',
    )
    expect(screen.queryByText(/unreadable response/i)).not.toBeInTheDocument()
  })
})
