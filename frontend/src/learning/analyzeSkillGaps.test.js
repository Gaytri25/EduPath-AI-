import { describe, expect, it } from 'vitest'
import { careerSkills } from '../data/careerSkills.js'
import { analyzeSkillGaps } from './analyzeSkillGaps.js'

describe('analyzeSkillGaps', () => {
  it('treats onboarding selections as partially covered, never mastered', () => {
    const analysis = analyzeSkillGaps({
      answers: {
        goal: 'Web Developer',
        skills: ['HTML & CSS', 'JavaScript'],
      },
    })

    expect(analysis.strong).toEqual([])
    expect(
      analysis.partial.map((skill) => skill.id),
    ).toContain('html-css')
    expect(
      analysis.partial.map((skill) => skill.id),
    ).toContain('javascript')
    expect(analysis.missing.map((skill) => skill.id)).toContain('git')
  })

  it('uses only explicit learner ratings to mark a skill strong', () => {
    const analysis = analyzeSkillGaps({
      answers: {
        goal: 'AI/ML Engineer',
        skills: ['Python'],
      },
      skillRatings: {
        python: 'strong',
        'math-statistics': 'partial',
      },
    })

    expect(analysis.strong.map((skill) => skill.id)).toEqual(['python'])
    expect(analysis.partial.map((skill) => skill.id)).toContain(
      'math-statistics',
    )
  })

  it('provides distinct curated skills for the five prioritized careers', () => {
    expect(careerSkills.map((career) => career.goal)).toEqual([
      'AI/ML Engineer',
      'Web Developer',
      'Data Scientist',
      'UI/UX Designer',
      'Cybersecurity',
    ])
    for (const career of careerSkills) {
      expect(career.skills.length).toBeGreaterThanOrEqual(6)
      expect(new Set(career.skills.map((skill) => skill.name)).size).toBe(
        career.skills.length,
      )
      expect(career.skills.every((skill) => skill.why && skill.resource.url)).toBe(
        true,
      )
    }
  })

  it('does not fabricate a track for unsupported career goals', () => {
    const analysis = analyzeSkillGaps({
      answers: { goal: 'Other', skills: ['Python'] },
    })

    expect(analysis.supported).toBe(false)
    expect(analysis.skills).toEqual([])
  })
})
