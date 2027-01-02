import { describe, expect, it } from 'vitest'
import { generateWeeklyPlan } from './generateWeeklyPlan.js'

const profile = {
  answers: {
    goal: 'AI/ML Engineer',
    experience: 'Beginner',
    skills: ['Python'],
    hours: '2–4 hours',
    preference: 'Projects',
  },
}

describe('generateWeeklyPlan', () => {
  it('generates profile-specific goals and respects a beginner time budget', () => {
    const plan = generateWeeklyPlan(profile)

    expect(plan.career).toBe('AI/ML Engineer')
    expect(plan.experience).toBe('Beginner')
    expect(plan.preference).toBe('Projects')
    expect(plan.weeklyHours).toBe(3)
    expect(plan.weeks).toHaveLength(4)
    for (const week of plan.weeks) {
      expect(week.tasks.length).toBeLessThanOrEqual(3)
      expect(week.plannedHours).toBeLessThanOrEqual(plan.weeklyHours)
      expect(week.objective).toMatch(/Python|Math|Data|Machine/)
    }
  })

  it.each([
    ['2–4 hours', 3],
    ['5–7 hours', 6],
    ['8–12 hours', 10],
    ['12+ hours', 12],
  ])('caps weekly work for %s availability', (hours, budget) => {
    const plan = generateWeeklyPlan({
      ...profile,
      answers: { ...profile.answers, hours },
    })

    expect(plan.weeklyHours).toBe(budget)
    expect(
      plan.weeks.every(
        (week) =>
          week.plannedHours <= budget &&
          week.tasks.reduce((sum, task) => sum + task.estimatedHours, 0) <=
            budget,
      ),
    ).toBe(true)
  })

  it('uses the learner experience and selected learning preference in task guidance', () => {
    const plan = generateWeeklyPlan({
      answers: {
        ...profile.answers,
        experience: 'Advanced',
        hours: '8–12 hours',
        preference: 'Reading',
      },
    })
    const allTasks = plan.weeks.flatMap((week) => week.tasks)

    expect(allTasks.length).toBeGreaterThan(0)
    expect(allTasks[0].description).toContain('Read the suggested resource')
    expect(allTasks[0].description).toContain(
      'realistic constraints and explain your decisions',
    )
  })

  it('includes curated learning resources and search-only YouTube links per task', () => {
    const task = generateWeeklyPlan(profile).weeks[0].tasks[0]
    const videoSearch = task.resources.find(
      (resource) => resource.type === 'YouTube search',
    )
    const curatedResource = task.resources.find(
      (resource) => resource.type !== 'YouTube search',
    )

    expect(task.resources).toHaveLength(2)
    expect(videoSearch.url).toMatch(
      /^https:\/\/www\.youtube\.com\/results\?search_query=/,
    )
    expect(videoSearch.description).toContain('not a preselected video')
    expect(curatedResource.url).toMatch(/^https:\/\//)
    expect(curatedResource.description).toContain(task.skillName)
  })
})
