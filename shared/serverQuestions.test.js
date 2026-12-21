// The server keeps its own copy of the past-paper bank; it must match src/data.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { serverQuestionsJson, SERVER_FILE } from '../scripts/build-server-questions.mjs'

test('server question bank matches src/data (run scripts/build-server-questions.mjs)', () => {
  assert.ok(fs.readFileSync(SERVER_FILE, 'utf8') === serverQuestionsJson(), `${SERVER_FILE} is out of date`)
})
