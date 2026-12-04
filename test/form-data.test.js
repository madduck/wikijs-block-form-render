import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formBody, parseFormData } from '../src/form-data.js'

test('round-trips empty fields, quotes and multiline text in a single JSON fence', () => {
  const values = { heading: '', summary: '"Quoted"\n```\n<em>Text</em>', format: '{{summary}}' }
  const body = formBody(values)
  const lines = body.split('\n')
  assert.equal(lines.shift(), '```json')
  assert.equal(lines.pop(), '```')
  assert.equal(lines.includes('```'), false)
  assert.deepEqual(parseFormData(lines.join('\n')), values)
})

test('rejects malformed or non-text form data', () => {
  for (const source of ['{', 'null', '[]', '{"summary":9}']) {
    assert.equal(parseFormData(source), null)
  }
})
