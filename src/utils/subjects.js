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

// GATE EC, ME and CE, following their official syllabi (topic lists in
// src/data/topics_<branch>.json, built by scripts/build-topics-branches.mjs)
export const EC_SUBJECTS = [
  'General Aptitude',
  'Engineering Mathematics',
  'Networks, Signals and Systems',
  'Electronic Devices',
  'Analog Circuits',
  'Digital Circuits',
  'Control Systems',
  'Communications',
  'Electromagnetics'
]

export const ME_SUBJECTS = [
  'General Aptitude',
  'Engineering Mathematics',
  'Engineering Mechanics',
  'Strength of Materials',
  'Theory of Machines',
  'Machine Design',
  'Fluid Mechanics',
  'Heat Transfer',
  'Thermodynamics',
  'Manufacturing Engineering',
  'Industrial Engineering'
]

export const CE_SUBJECTS = [
  'General Aptitude',
  'Engineering Mathematics',
  'Solid Mechanics',
  'Structural Analysis',
  'Concrete Structures',
  'Steel Structures',
  'Construction Materials and Management',
  'Geotechnical Engineering',
  'Fluid Mechanics and Hydraulics',
  'Hydrology and Irrigation',
  'Environmental Engineering',
  'Transportation Engineering',
  'Geomatics Engineering'
]

// GATE Data Science & Artificial Intelligence (DA): its maths is split across
// three subjects of its own, so it has no 'Engineering Mathematics'
export const DA_SUBJECTS = [
  'General Aptitude',
  'Probability and Statistics',
  'Linear Algebra',
  'Calculus and Optimization',
  'Programming, Data Structures and Algorithms',
  'Database Management and Warehousing',
  'Machine Learning',
  'Artificial Intelligence'
]

export const SUBJECTS_BY_BRANCH = { CS: SUBJECTS, EE: EE_SUBJECTS, EC: EC_SUBJECTS, ME: ME_SUBJECTS, CE: CE_SUBJECTS, DA: DA_SUBJECTS }

// One ordering for every branch: branches share General Aptitude and Engineering
// Mathematics (first in each list) and EE/EC share Control Systems
const ORDER = [...new Set([SUBJECTS, EE_SUBJECTS, EC_SUBJECTS, ME_SUBJECTS, CE_SUBJECTS, DA_SUBJECTS].flat())]

// The branch being studied (set by the store when the selection changes), so a
// subject shared by two branches (Control Systems) sits where its own branch lists it
let currentOrder = ORDER
export const setSubjectOrderBranch = (branch) => {
  const own = SUBJECTS_BY_BRANCH[branch]
  currentOrder = own ? [...own, ...ORDER.filter(s => !own.includes(s))] : ORDER
}

// Sort comparator that follows the subject lists; unknown names go last, alphabetically
export const compareSubjects = (a, b) => {
  const ia = currentOrder.indexOf(a)
  const ib = currentOrder.indexOf(b)
  if (ia === -1 && ib === -1) return a.localeCompare(b)
  if (ia === -1) return 1
  if (ib === -1) return -1
  return ia - ib
}
