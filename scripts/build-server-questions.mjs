// Rebuilds server/data/questions.json, the server's copy of the past-paper bank.
// The server needs every branch's questions to validate attempts, score PYQ
// papers, accept discussion posts and pick the Problem of the Day, so this file
// must match src/data after any question change. Run:
//   node scripts/build-server-questions.mjs          (rewrite the file)
//   node scripts/build-server-questions.mjs --check  (exit 1 if it is out of date)
import fs from 'node:fs'

export const SOURCE_FILES = ['questions', 'questions_ee', 'questions_ec', 'questions_me', 'questions_ce', 'questions_da']
  .map(name => `src/data/${name}.json`)
export const SERVER_FILE = 'server/data/questions.json'

export function serverQuestionsJson () {
  const all = SOURCE_FILES.flatMap(file => JSON.parse(fs.readFileSync(file, 'utf8')))
  const ids = new Set()
  for (const q of all) {
    if (ids.has(q.id)) throw new Error(`Duplicate question id ${q.id}`)
    ids.add(q.id)
  }
  return JSON.stringify(all, null, 2)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const json = serverQuestionsJson()
  if (process.argv.includes('--check')) {
    const current = fs.existsSync(SERVER_FILE) ? fs.readFileSync(SERVER_FILE, 'utf8') : ''
    if (current !== json) {
      console.error(`${SERVER_FILE} is out of date. Run: node scripts/build-server-questions.mjs`)
      process.exit(1)
    }
    console.log(`${SERVER_FILE} is up to date.`)
  } else {
    fs.writeFileSync(SERVER_FILE, json)
    console.log(`Wrote ${JSON.parse(json).length} questions to ${SERVER_FILE}`)
  }
}
