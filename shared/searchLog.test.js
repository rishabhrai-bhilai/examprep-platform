import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeSearchTerm, summarizeSearches } from './searchLog.js'

test('normalizeSearchTerm cleans and rejects short input', () => {
  assert.equal(normalizeSearchTerm('  Dijkstra   Algorithm '), 'dijkstra algorithm')
  assert.equal(normalizeSearchTerm('a'), null)
  assert.equal(normalizeSearchTerm('   '), null)
  assert.equal(normalizeSearchTerm(42), null)
  assert.equal(normalizeSearchTerm('x'.repeat(200)).length, 80)
})

test('summarizeSearches totals, ranks and filters by branch and day', () => {
  const records = [
    { day: '2026-12-25', branch: 'CS', term: 'tcp', count: 3, noResults: 0, opened: 2 },
    { day: '2026-12-26', branch: 'CS', term: 'tcp', count: 2, noResults: 0, opened: 1 },
    { day: '2026-12-26', branch: 'CE', term: 'tcp', count: 1, noResults: 1, opened: 0 },
    { day: '2026-12-26', branch: 'CE', term: 'slope deflection', count: 4, noResults: 4, opened: 0 },
    { day: '2026-11-01', branch: 'CS', term: 'old', count: 9, noResults: 0, opened: 9 }
  ]
  const days = ['2026-12-25', '2026-12-26']
  const all = summarizeSearches(records, { days })
  assert.deepEqual(all.totals, { searches: 10, distinctTerms: 2, noResultsPct: 50, openedPct: 30 })
  assert.equal(all.topTerms[0].term, 'tcp')
  assert.equal(all.topTerms[0].count, 6)
  assert.deepEqual(all.topTerms[0].branches, ['CS', 'CE'])
  assert.equal(all.zeroResultTerms[0].term, 'slope deflection')
  assert.deepEqual(all.daily.map(d => d.searches), [3, 7])

  const ce = summarizeSearches(records, { days, branch: 'CE' })
  assert.equal(ce.totals.searches, 5)
  assert.equal(ce.topTerms[0].term, 'slope deflection')
})
