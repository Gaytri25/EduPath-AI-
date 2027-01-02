export const careerSkills = [
  {
    goal: 'AI/ML Engineer',
    id: 'ai-ml-engineer',
    skills: [
      {
        id: 'python',
        name: 'Python programming',
        priority: 'Core',
        coveredBy: ['Python', 'Programming basics'],
        why: 'Python is the most common way to prepare data, train models, and build ML services.',
        resource: {
          title: 'The Python tutorial',
          url: 'https://docs.python.org/3/tutorial/',
        },
      },
      {
        id: 'math-statistics',
        name: 'Math and statistics',
        priority: 'Core',
        coveredBy: ['Math & statistics'],
        why: 'Statistics and linear algebra help explain model behavior and evaluate results.',
        resource: {
          title: 'Seeing Theory: visual statistics',
          url: 'https://seeing-theory.brown.edu/',
        },
      },
      {
        id: 'data-analysis',
        name: 'Data analysis',
        priority: 'Core',
        coveredBy: ['Data analysis'],
        why: 'Understanding and inspecting data comes before choosing or training a model.',
        resource: {
          title: 'Pandas getting started',
          url: 'https://pandas.pydata.org/docs/getting_started/',
        },
      },
      {
        id: 'ml-fundamentals',
        name: 'Machine-learning fundamentals',
        priority: 'Core',
        coveredBy: [],
        why: 'Core concepts such as training, features, and overfitting guide model selection.',
        resource: {
          title: 'Scikit-learn: a first model',
          url: 'https://scikit-learn.org/stable/tutorial/basic/tutorial.html',
        },
      },
      {
        id: 'data-preparation',
        name: 'Data preparation',
        priority: 'Important',
        coveredBy: ['Python', 'Data analysis'],
        why: 'Clean, well-prepared inputs make experiments more reliable and reproducible.',
        resource: {
          title: 'Scikit-learn preprocessing guide',
          url: 'https://scikit-learn.org/stable/modules/preprocessing.html',
        },
      },
      {
        id: 'model-evaluation',
        name: 'Model evaluation',
        priority: 'Important',
        coveredBy: ['Math & statistics', 'Data analysis'],
        why: 'Evaluation helps distinguish a useful model from one that only fits its training examples.',
        resource: {
          title: 'Scikit-learn model evaluation',
          url: 'https://scikit-learn.org/stable/modules/model_evaluation.html',
        },
      },
      {
        id: 'version-control',
        name: 'Version control',
        priority: 'Supporting',
        coveredBy: ['Git & GitHub'],
        why: 'Version control makes experiments and code changes easier to track and share.',
        resource: {
          title: 'GitHub: about Git',
          url: 'https://docs.github.com/en/get-started/using-git/about-git',
        },
      },
    ],
  },
  {
    goal: 'Web Developer',
    id: 'web-developer',
    skills: [
      {
        id: 'html-css',
        name: 'HTML and CSS',
        priority: 'Core',
        coveredBy: ['HTML & CSS'],
        why: 'HTML and CSS provide the structure and presentation for accessible web pages.',
        resource: {
          title: 'MDN: structuring content with HTML',
          url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content',
        },
      },
      {
        id: 'javascript',
        name: 'JavaScript',
        priority: 'Core',
        coveredBy: ['JavaScript', 'Programming basics'],
        why: 'JavaScript adds behavior and powers most modern interactive web experiences.',
        resource: {
          title: 'MDN: JavaScript first steps',
          url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting',
        },
      },
      {
        id: 'responsive-design',
        name: 'Responsive design',
        priority: 'Core',
        coveredBy: ['HTML & CSS'],
        why: 'Responsive layouts keep pages usable across phones, tablets, and desktops.',
        resource: {
          title: 'web.dev: Learn responsive design',
          url: 'https://web.dev/learn/design/',
        },
      },
      {
        id: 'git',
        name: 'Git and collaboration',
        priority: 'Important',
        coveredBy: ['Git & GitHub'],
        why: 'Git supports safe iteration, collaboration, and release history.',
        resource: {
          title: 'GitHub: about Git',
          url: 'https://docs.github.com/en/get-started/using-git/about-git',
        },
      },
      {
        id: 'react-components',
        name: 'Component-based UI',
        priority: 'Important',
        coveredBy: ['JavaScript', 'HTML & CSS'],
        why: 'Component thinking helps organize larger interfaces into reusable pieces.',
        resource: {
          title: 'React: Quick Start',
          url: 'https://react.dev/learn',
        },
      },
      {
        id: 'web-accessibility',
        name: 'Web accessibility',
        priority: 'Important',
        coveredBy: ['HTML & CSS', 'Design tools'],
        why: 'Accessible patterns make websites work for more people and input methods.',
        resource: {
          title: 'W3C: accessibility fundamentals',
          url: 'https://www.w3.org/WAI/fundamentals/accessibility-intro/',
        },
      },
      {
        id: 'web-apis',
        name: 'Working with APIs',
        priority: 'Supporting',
        coveredBy: ['JavaScript', 'Programming basics'],
        why: 'APIs let a web interface exchange data with other services.',
        resource: {
          title: 'MDN: server-side website programming',
          url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps',
        },
      },
    ],
  },
  {
    goal: 'Data Scientist',
    id: 'data-scientist',
    skills: [
      {
        id: 'ds-python',
        name: 'Python for data work',
        priority: 'Core',
        coveredBy: ['Python', 'Programming basics'],
        why: 'Python supports common data-cleaning, analysis, and modeling workflows.',
        resource: {
          title: 'The Python tutorial',
          url: 'https://docs.python.org/3/tutorial/',
        },
      },
      {
        id: 'ds-statistics',
        name: 'Statistics and probability',
        priority: 'Core',
        coveredBy: ['Math & statistics'],
        why: 'Statistical reasoning helps interpret data and communicate uncertainty.',
        resource: {
          title: 'Seeing Theory: visual statistics',
          url: 'https://seeing-theory.brown.edu/',
        },
      },
      {
        id: 'ds-analysis',
        name: 'Exploratory data analysis',
        priority: 'Core',
        coveredBy: ['Data analysis'],
        why: 'Exploratory analysis helps find patterns, anomalies, and useful questions.',
        resource: {
          title: 'Pandas getting started',
          url: 'https://pandas.pydata.org/docs/getting_started/',
        },
      },
      {
        id: 'sql',
        name: 'SQL',
        priority: 'Core',
        coveredBy: [],
        why: 'SQL is a practical foundation for retrieving and combining structured data.',
        resource: {
          title: 'SQLBolt interactive lessons',
          url: 'https://sqlbolt.com/',
        },
      },
      {
        id: 'data-cleaning',
        name: 'Data cleaning',
        priority: 'Important',
        coveredBy: ['Python', 'Data analysis'],
        why: 'Consistent data reduces errors and improves the quality of conclusions.',
        resource: {
          title: 'Pandas: missing data',
          url: 'https://pandas.pydata.org/docs/user_guide/missing_data.html',
        },
      },
      {
        id: 'data-visualization',
        name: 'Data visualization',
        priority: 'Important',
        coveredBy: ['Data analysis', 'Design tools'],
        why: 'Clear visualizations make findings easier to inspect and explain.',
        resource: {
          title: 'Seaborn tutorial',
          url: 'https://seaborn.pydata.org/tutorial.html',
        },
      },
      {
        id: 'ds-ml',
        name: 'Machine-learning basics',
        priority: 'Supporting',
        coveredBy: [],
        why: 'Basic modeling techniques can help answer prediction-focused questions.',
        resource: {
          title: 'Scikit-learn: a first model',
          url: 'https://scikit-learn.org/stable/tutorial/basic/tutorial.html',
        },
      },
    ],
  },
  {
    goal: 'UI/UX Designer',
    id: 'ui-ux-designer',
    skills: [
      {
        id: 'design-principles',
        name: 'Visual design principles',
        priority: 'Core',
        coveredBy: ['Design tools'],
        why: 'Hierarchy, spacing, and contrast help interfaces communicate clearly.',
        resource: {
          title: 'Material Design foundations',
          url: 'https://m3.material.io/foundations',
        },
      },
      {
        id: 'user-research',
        name: 'User research',
        priority: 'Core',
        coveredBy: [],
        why: 'Research grounds design choices in user needs rather than assumptions.',
        resource: {
          title: 'Nielsen Norman Group: UX research methods',
          url: 'https://www.nngroup.com/articles/which-ux-research-methods/',
        },
      },
      {
        id: 'wireframing',
        name: 'User flows and wireframing',
        priority: 'Core',
        coveredBy: ['Design tools'],
        why: 'Flows and wireframes clarify structure before detailed visual design.',
        resource: {
          title: 'Figma: what is wireframing?',
          url: 'https://www.figma.com/resource-library/what-is-wireframing/',
        },
      },
      {
        id: 'prototyping',
        name: 'Interactive prototyping',
        priority: 'Important',
        coveredBy: ['Design tools'],
        why: 'Prototypes let teams explore interactions and gather feedback early.',
        resource: {
          title: 'Figma: prototyping guide',
          url: 'https://help.figma.com/hc/en-us/categories/360002051613-Design',
        },
      },
      {
        id: 'usability-testing',
        name: 'Usability testing',
        priority: 'Important',
        coveredBy: [],
        why: 'Testing with people reveals friction that designers may otherwise miss.',
        resource: {
          title: 'Nielsen Norman Group: usability testing 101',
          url: 'https://www.nngroup.com/articles/usability-testing-101/',
        },
      },
      {
        id: 'ux-accessibility',
        name: 'Accessible interaction design',
        priority: 'Important',
        coveredBy: ['Design tools'],
        why: 'Inclusive design considers different abilities, devices, and input methods.',
        resource: {
          title: 'W3C: accessibility fundamentals',
          url: 'https://www.w3.org/WAI/fundamentals/accessibility-intro/',
        },
      },
    ],
  },
  {
    goal: 'Cybersecurity',
    id: 'cybersecurity',
    skills: [
      {
        id: 'networking',
        name: 'Networking fundamentals',
        priority: 'Core',
        coveredBy: [],
        why: 'Networking concepts help explain how systems communicate and where safeguards apply.',
        resource: {
          title: 'Cloudflare: what is a computer network?',
          url: 'https://www.cloudflare.com/learning/network-layer/what-is-a-computer-network/',
        },
      },
      {
        id: 'linux',
        name: 'Linux and command-line basics',
        priority: 'Core',
        coveredBy: [],
        why: 'Command-line familiarity is useful for inspecting and administering systems.',
        resource: {
          title: 'Linux Journey',
          url: 'https://linuxjourney.com/',
        },
      },
      {
        id: 'security-fundamentals',
        name: 'Security fundamentals',
        priority: 'Core',
        coveredBy: [],
        why: 'Core security practices help protect accounts, devices, and information.',
        resource: {
          title: 'CISA: cybersecurity best practices',
          url: 'https://www.cisa.gov/resources-tools/resources/cybersecurity-best-practices',
        },
      },
      {
        id: 'scripting',
        name: 'Scripting and automation',
        priority: 'Important',
        coveredBy: ['Python', 'Programming basics'],
        why: 'Small scripts can automate routine defensive checks and data handling.',
        resource: {
          title: 'The Python tutorial',
          url: 'https://docs.python.org/3/tutorial/',
        },
      },
      {
        id: 'web-security',
        name: 'Web application security concepts',
        priority: 'Important',
        coveredBy: ['JavaScript', 'HTML & CSS'],
        why: 'Understanding common web risks helps teams design and maintain safer applications.',
        resource: {
          title: 'OWASP Top 10',
          url: 'https://owasp.org/www-project-top-ten/',
        },
      },
      {
        id: 'threat-modeling',
        name: 'Threat modeling',
        priority: 'Important',
        coveredBy: [],
        why: 'Threat modeling helps teams identify risks and plan proportionate defenses.',
        resource: {
          title: 'OWASP threat modeling',
          url: 'https://owasp.org/www-community/Threat_Modeling',
        },
      },
      {
        id: 'incident-response',
        name: 'Defensive incident response',
        priority: 'Supporting',
        coveredBy: [],
        why: 'A response process helps teams communicate and recover when a security event occurs.',
        resource: {
          title: 'CISA: incident response resources',
          url: 'https://www.cisa.gov/topics/cyber-threats-and-advisories/incident-response',
        },
      },
    ],
  },
]

export function getCareerTrack(goal) {
  return careerSkills.find((career) => career.goal === goal) ?? null
}
