// The fixed subject list of each branch, in the order the UI shows it.
// Every question in questions.json uses one of its branch's names exactly
// (run scripts/normalize-subjects.mjs after adding CS questions).
export const SUBJECTS = [
  'General Aptitude',
  'Engineering Mathematics',
  'Discrete Mathematics',
  'Digital Logic',
  'Computer Organization & Architecture',
  'Programming & Data Structures',
  'Algorithms',
  'Theory of Computation',
  'Compiler Design',
  'Operating Systems',
  'Databases',
  'Computer Networks',
  // Dropped from the current syllabus; only older papers have these
  'Software Engineering & Web Technologies'
]

// GATE Electrical Engineering, following the official EE syllabus
export const EE_SUBJECTS = [
  'General Aptitude',
  'Engineering Mathematics',
  'Electric Circuits',
  'Electromagnetic Fields',
  'Signals and Systems',
  'Electrical Machines',
  'Power Systems',
  'Control Systems',
  'Electrical and Electronic Measurements',
  'Analog and Digital Electronics',
  'Power Electronics'
]

export const SUBJECTS_BY_BRANCH = { CS: SUBJECTS, EE: EE_SUBJECTS }

// One ordering for every branch: branches only share General Aptitude and
// Engineering Mathematics, which come first in each list
const ORDER = [...new Set([...SUBJECTS, ...EE_SUBJECTS])]

// Sort comparator that follows the subject lists; unknown names go last, alphabetically
export const compareSubjects = (a, b) => {
  const ia = ORDER.indexOf(a)
  const ib = ORDER.indexOf(b)
  if (ia === -1 && ib === -1) return a.localeCompare(b)
  if (ia === -1) return 1
  if (ib === -1) return -1
  return ia - ib
}
