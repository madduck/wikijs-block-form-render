import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeSetting, encodeSetting, formBody, parseFields, parseFormData } from '../src/form-data.js'

test('round-trips empty fields, quotes and multiline text in a single JSON fence', () => {
  const values = { heading: '', summary: '"Quoted"\n```\n<em>Text</em>' }
  const body = formBody(values)
  const lines = body.split('\n')
  assert.equal(lines.shift(), '```json')
  assert.equal(lines.pop(), '```')
  assert.equal(lines.includes('```'), false)
  assert.deepEqual(parseFormData(lines.join('\n')), values)
})

test('encodes properties without quotes, spaces or line breaks and preserves their text', () => {
  const values = ['[{\n  "name": "title", "label": "Échéance"\n}]', '<p class="lead">{{title}}\nIt\'s ready</p>', '', '\ud800']
  for (const value of values) {
    const encoded = encodeSetting(value)
    assert.doesNotMatch(encoded, /[\s"'{}<>]/)
    assert.equal(decodeSetting(encoded), value)
  }
  assert.equal(decodeSetting('<p>{{title}}</p>'), '<p>{{title}}</p>')
  assert.equal(decodeSetting(undefined), undefined)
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
