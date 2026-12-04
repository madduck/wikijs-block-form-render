import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formBody, parseFields, parseFormData } from '../src/form-data.js'

test('round-trips empty fields, quotes and multiline text in a single JSON fence', () => {
  const values = { heading: '', summary: '"Quoted"\n```\n<em>Text</em>', format: '{{summary}}' }
  const body = formBody(values)
  const lines = body.split('\n')
  assert.equal(lines.shift(), '```json')
  assert.equal(lines.pop(), '```')
  assert.equal(lines.includes('```'), false)
  assert.deepEqual(parseFormData(lines.join('\n')), values)
})

test('keeps the form definition and its quotes in the saved body', () => {
  const fields = [{ name: 'title', type: 'text', label: 'A "quoted" heading', default: '' }]
  const schema = JSON.stringify(fields, null, 2)
  const body = formBody({ schema, title: 'Title' })
  const data = parseFormData(body.split('\n').slice(1, -1).join('\n'))
  assert.deepEqual(parseFields(data.schema), fields)
})

test('accepts native date and time field types', () => {
  const fields = [
    { name: 'day', type: 'date', default: '2026-12-04' },
    { name: 'time', type: 'time', default: '09:30' },
    { name: 'date', type: 'datetime-local', default: '2026-12-04T09:30' }
  ]
  assert.deepEqual(parseFields(JSON.stringify(fields)), fields)
})

test('rejects invalid field definitions', () => {
  assert.equal(parseFields('['), null)
  for (const fields of [
    {}, [null], [{ name: 'bad-name' }], [{ name: 'title' }, { name: 'title' }],
    [{ name: 'format' }], [{ name: 'schema' }], [{ name: 'title', type: 'unknown' }],
    [{ name: 'title', default: 4 }]
  ]) {
    assert.equal(parseFields(JSON.stringify(fields)), null)
  }
  assert.deepEqual(parseFields('[{"name":"title"}]'), [{ name: 'title' }])
})

test('rejects malformed or non-text form data', () => {
  for (const source of ['{', 'null', '[]', '{"summary":9}']) {
    assert.equal(parseFormData(source), null)
  }
})
