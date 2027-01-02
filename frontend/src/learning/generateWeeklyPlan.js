import { analyzeSkillGaps } from './analyzeSkillGaps.js'

const weeklyHourBudget = {
  '2–4 hours': 3,
  '5–7 hours': 6,
  '8–12 hours': 10,
  '12+ hours': 12,
}

const priorityOrder = {
  Core: 0,
  Important: 1,
  Supporting: 2,
}

function tasksPerWeek(experience, budget) {
  if (budget <= 3) return 2
  if (experience === 'Beginner') return 3
  if (budget <= 6) return 3
  if (budget <= 10 || experience !== 'Advanced') return 4
  return 5
}

function taskApproach(preference, experience) {
  const level =
    experience === 'Advanced'
      ? 'Extend the exercise with realistic constraints and explain your decisions.'
      : experience === 'Intermediate'
        ? 'Apply the concept in a small, practical exercise.'
        : 'Follow one guided example, then try a small variation.'

  const style = {
    Projects: 'Build a small project around the topic.',
    Videos: 'Study a short lesson on the topic, then reproduce one example.',
    Reading: 'Read the suggested resource and write down the key idea.',
    'Interactive practice':
      'Work through a hands-on exercise and note what you learned.',
    Combination: 'Study the suggested resource, then apply the idea in practice.',
  }[preference]

  return `${style} ${level}`
}

function makeExplorationSkill() {
  return {
    id: 'career-exploration',
    name: 'Career exploration',
    status: 'missing',
    why: 'Compare a few roles and identify the skills you would most like to build next.',
    resource: {
      title: 'O*NET career exploration',
      url: 'https://www.mynextmove.org/',
    },
  }
}

function resourceType(resource) {
  const title = resource.title.toLowerCase()
  if (/interactive|sqlbolt|seeing theory|linux journey/.test(title)) {
    return 'Interactive practice'
  }
  if (/figma|nielsen norman|material design|owasp|cisa|cloudflare|w3c/.test(title)) {
    return 'Trusted guide'
  }
  return 'Documentation'
}

function makeStudyResources(skill, career, experience) {
  const query = `${skill.name} ${career} ${experience} tutorial`
  return [
    {
      ...skill.resource,
      type: resourceType(skill.resource),
      description: `Study ${skill.name}. ${skill.why}`,
    },
    {
      type: 'YouTube search',
      title: `Search videos about ${skill.name}`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      description: `Browse ${experience.toLowerCase()}-level lessons and walkthroughs for ${skill.name}. This is a search page, not a preselected video.`,
    },
  ]
}

export function generateWeeklyPlan(profile) {
  const answers = profile?.answers ?? profile ?? {}
  const analysis = analyzeSkillGaps(profile)
  const experience = answers.experience || 'Beginner'
  const hoursAvailable = weeklyHourBudget[answers.hours] ?? 3
  const preference = answers.preference || 'Combination'
  const skillsToBuild = [...analysis.partial, ...analysis.missing].sort(
    (left, right) =>
      (priorityOrder[left.priority] ?? Number.MAX_SAFE_INTEGER) -
      (priorityOrder[right.priority] ?? Number.MAX_SAFE_INTEGER),
  )
  const focusSkills = skillsToBuild.length
    ? skillsToBuild
    : analysis.strong.length
      ? analysis.strong
      : [makeExplorationSkill()]
  const count = tasksPerWeek(experience, hoursAvailable)
  const hoursPerTask =
    Math.floor((hoursAvailable / count) * 10) / 10
  const approach = taskApproach(preference, experience)

  return {
    career: analysis.career,
    supported: analysis.supported,
    experience,
    preference,
    weeklyHours: hoursAvailable,
    weeks: Array.from({ length: 4 }, (_, weekIndex) => {
      const tasks = Array.from({ length: count }, (_, taskIndex) => {
        const skill = focusSkills[(weekIndex * count + taskIndex) % focusSkills.length]
        const statusAction =
          skill.status === 'partial'
            ? 'Strengthen'
            : skill.status === 'strong'
              ? 'Reinforce'
              : 'Learn'

        return {
          id: `${analysis.careerId ?? 'explore'}-week-${weekIndex + 1}-task-${taskIndex + 1}-${skill.id}`,
          skillId: skill.id,
          skillName: skill.name,
          title: `${statusAction} ${skill.name}`,
          description: `${approach} Focus on: ${skill.why}`,
          estimatedHours: hoursPerTask,
          resources: makeStudyResources(skill, analysis.career, experience),
        }
      })
      const focus = [...new Set(tasks.map((task) => task.skillName))]

      return {
        week: weekIndex + 1,
        objective: `Build progress in ${focus.join(' and ')}.`,
        plannedHours: Number(
          (hoursPerTask * tasks.length).toFixed(1),
        ),
        tasks,
      }
    }),
  }
}
