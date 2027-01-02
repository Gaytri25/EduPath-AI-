import { analyzeSkillGaps } from './analyzeSkillGaps.js'
import { generateWeeklyPlan } from './generateWeeklyPlan.js'

function profilePayload(profile, completedTaskIds) {
  const answers = profile.answers ?? {}
  const analysis = analyzeSkillGaps(profile)
  const plan = generateWeeklyPlan(profile)
  const completed = new Set(completedTaskIds)
  const completedTasks = plan.weeks
    .flatMap((week) => week.tasks)
    .filter((task) => completed.has(task.id))
    .map((task) => `${task.skillName}: ${task.title}`)

  return {
    career_goal: answers.goal || 'Career exploration',
    experience_level: answers.experience || 'Beginner',
    existing_skills: [
      ...(answers.skills ?? []).filter((skill) => skill !== 'Other'),
      ...(answers.skills?.includes('Other') && answers.otherSkill
        ? [answers.otherSkill]
        : []),
    ],
    skill_ratings: Object.fromEntries(
      analysis.skills.map((skill) => [skill.name, skill.status]),
    ),
    missing_skills: analysis.missing.map((skill) => skill.name),
    weekly_availability: answers.hours || '2–4 hours',
    learning_preference: answers.preference || 'Combination',
    completed_learning_tasks: completedTasks,
  }
}

export async function requestLearningAssistant({
  profile,
  completedTaskIds,
  fetchImpl = fetch,
}) {
  const response = await fetchImpl('/api/learning-assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profilePayload(profile, completedTaskIds)),
  })

  let responseBody
  try {
    responseBody = await response.text()
  } catch {
    if (response.ok) {
      throw new Error('The learning assistant returned an unreadable response.')
    }
    responseBody = ''
  }

  let result = null
  if (responseBody) {
    try {
      result = JSON.parse(responseBody)
    } catch {
      if (response.ok) {
        throw new Error('The learning assistant returned an unreadable response.')
      }
    }
  }

  if (!response.ok) {
    throw new Error(
      typeof result?.detail === 'string'
        ? result.detail
        : `The learning assistant request failed (${response.status || 'unknown status'}). Please retry.`,
    )
  }

  if (
    !result ||
    typeof result.analysis_summary !== 'string' ||
    !Array.isArray(result.skill_gaps) ||
    !Array.isArray(result.recommended_next_skills) ||
    !Array.isArray(result.weekly_schedule) ||
    !Array.isArray(result.guidance)
  ) {
    throw new Error('The learning assistant returned an invalid response.')
  }

  return result
}
