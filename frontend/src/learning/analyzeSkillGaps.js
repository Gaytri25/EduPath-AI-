import { getCareerTrack } from '../data/careerSkills.js'

const skillStatuses = {
  strong: {
    id: 'strong',
    label: 'Strong',
    detail: 'Already familiar',
  },
  partial: {
    id: 'partial',
    label: 'Needs improvement',
    detail: 'Partially covered',
  },
  missing: {
    id: 'missing',
    label: 'Missing',
    detail: 'Not yet learned',
  },
}

export function analyzeSkillGaps(profile) {
  const answers = profile?.answers ?? profile ?? {}
  const track = getCareerTrack(answers.goal)
  if (!track) {
    return {
      supported: false,
      career: answers.goal || 'Career exploration',
      skills: [],
      ...Object.fromEntries(
        Object.keys(skillStatuses).map((key) => [key, []]),
      ),
    }
  }

  const selectedSkills = Array.isArray(answers.skills)
    ? answers.skills.map((skill) => skill.trim().toLowerCase())
    : []
  const ratings = profile?.skillRatings ?? {}
  const skills = track.skills.map((skill) => {
    const explicitRating = ratings[skill.id]
    const selectedMatch = skill.coveredBy.some((coveredBy) =>
      selectedSkills.includes(coveredBy.toLowerCase()),
    )
    const status =
      explicitRating === 'strong' ||
      explicitRating === 'partial' ||
      explicitRating === 'missing'
        ? explicitRating
        : selectedMatch
          ? 'partial'
          : 'missing'

    return {
      ...skill,
      status,
      statusLabel: skillStatuses[status].label,
      statusDetail: skillStatuses[status].detail,
      explicitlyRated: Boolean(explicitRating),
    }
  })

  return {
    supported: true,
    career: track.goal,
    careerId: track.id,
    skills,
    strong: skills.filter((skill) => skill.status === 'strong'),
    partial: skills.filter((skill) => skill.status === 'partial'),
    missing: skills.filter((skill) => skill.status === 'missing'),
  }
}

export { skillStatuses }
