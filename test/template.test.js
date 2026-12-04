import assert from 'node:assert/strict'
import { test } from 'node:test'
import { interpolate, setOutput } from '../src/template.js'

const values = { heading: 'Page details', summary: '<em>{{heading}}</em>' }

test('fills repeated placeholders without treating field values as templates', () => {
  assert.equal(
    interpolate('{{ heading }}: {{summary}}\n{{heading}}', values),
    'Page details: <em>{{heading}}</em>\nPage details'
  )
})

test('preserves unknown placeholders and accepts empty values', () => {
  assert.equal(interpolate('{{missing}} {{constructor}} {{summary}}', { summary: '' }), '{{missing}} {{constructor}} ')
})

test('signals when the template uses a defined field with no value or default', () => {
  const values = { heading: 'Page details', summary: undefined }
  assert.equal(interpolate('{{summary}}', values), null)
  assert.equal(interpolate('{{heading}}', values), 'Page details')
})

test('formats picker values without changing the chosen time', () => {
  const fields = [
    { name: 'date', type: 'datetime-local' },
    { name: 'day', type: 'date' },
    { name: 'time', type: 'time' }
  ]
  const values = { date: '2026-03-29T02:05', day: '2026-03-29', time: '21:03:09.250' }
  assert.equal(interpolate('{{date:%H:%M}} {{day:%d/%m/%Y}} {{time:%H:%M:%S %%}}', values, fields),
    '02:05 29/03/2026 21:03:09 %')
  assert.equal(interpolate('{{ date :%S }} {{date}}', values, fields), '00 2026-03-29T02:05')
})

test('keeps unsupported formats visible and renders empty picker values as empty', () => {
  const fields = [{ name: 'day', type: 'date' }, { name: 'time', type: 'time' }]
  const values = { day: '2026-12-04', time: '', heading: 'Text' }
  assert.equal(interpolate('{{day:%a %H}}|{{time:%H:%M}}|{{heading:%Y}}', values, fields),
    '%a %H||{{heading:%Y}}')
})

test('passes the expanded HTML to the browser sanitizer', () => {
  const received = []
  const element = { setHTML: markup => received.push(markup) }
  setOutput(element, interpolate('<p>{{summary}}</p>', values))
  assert.deepEqual(received, ['<p><em>{{heading}}</em></p>'])
})

test('uses text when the browser has no safe HTML renderer', () => {
  const element = { textContent: '' }
  setOutput(element, '<p>Example</p>')
  assert.deepEqual(element, { textContent: '<p>Example</p>' })
})
