// Free downloadable resources shown on the Resources page (/resources).
// Files live in public/resources/. To add one, drop the file there and add an
// entry here; the newest or most useful first. `branch` is the GATE paper it is
// for: the page lists the student's own branch first.
export const RESOURCES = [
  {
    id: 'pyq-playbook-2027',
    branch: 'CS',
    title: 'GATE CSE 2027 PYQ Playbook',
    description:
      'Every official GATE CS paper from 2010 to 2026, broken down by subject and chapter: where the marks have been, how steady each subject is, and what to study first.',
    file: '/resources/GATE-CSE-2027-PYQ-Playbook.pdf',
    cover: '/resources/GATE-CSE-2027-PYQ-Playbook-cover.jpg',
    pages: 33,
    sizeMb: 3.4,
    updated: 'Nov 2026',
    category: 'Strategy guide',
    tags: ['27 papers analysed', 'Subject priority', 'Chapter reliability', 'Exam-day checklist'],
    highlights: [
      'Subjects ranked by their 2024-26 average, with priority tiers',
      'Marks per subject in every paper since 2010',
      'Two-page sheet per subject: summary, traps and a chapter-by-year grid',
      'How reliably each of 65 chapters has been asked since 2018'
    ]
  },
  {
    id: 'pyq-playbook-ee-2027',
    branch: 'EE',
    title: 'GATE EE 2027 PYQ Playbook',
    description:
      'Every official GATE EE paper from 2010 to 2026, broken down by subject and chapter: where the marks have been, how steady each subject is, and what to study first.',
    file: '/resources/GATE-EE-2027-PYQ-Playbook.pdf',
    cover: '/resources/GATE-EE-2027-PYQ-Playbook-cover.jpg',
    pages: 31,
    sizeMb: 3.0,
    updated: 'Dec 2026',
    category: 'Strategy guide',
    tags: ['22 papers analysed', 'Subject priority', 'Chapter reliability', 'Exam-day checklist'],
    highlights: [
      'Subjects ranked by their 2024-26 average, with priority tiers',
      'Marks per subject in every paper since 2010',
      'Two-page sheet per subject: summary, traps and a chapter-by-year grid',
      'How reliably each of 58 chapters has been asked since 2018'
    ]
  }
]

// The playbook for a GATE branch, if there is one
export const playbookFor = (branch) => RESOURCES.find(r => r.branch === branch && r.id.startsWith('pyq-playbook'))
